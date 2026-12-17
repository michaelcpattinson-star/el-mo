import { z } from "zod";
import { cleanCitations, cleanQueries, type EngineAdapter, EngineError, engineFetch } from "./types";

/**
 * Perplexity Agent API (the successor to Sonar chat completions, which ended in September 2026).
 * effort "fast" maps to the old Sonar model.
 */
const ResponseSchema = z.object({
  model: z.string().optional(),
  usage: z
    .object({
      input_tokens: z.number().optional(),
      output_tokens: z.number().optional(),
      cost: z.object({ total_cost: z.number().optional() }).optional(),
    })
    .optional(),
  output: z.array(
    z.object({
      type: z.string(),
      results: z.array(z.object({ url: z.string(), title: z.string().optional() })).optional(),
      queries: z.array(z.string()).optional(),
      content: z.array(z.object({ type: z.string(), text: z.string().optional() })).optional(),
    }),
  ),
});

export function createPerplexityAdapter(opts: { apiKey: string; costPence: number }): EngineAdapter {
  return {
    id: "perplexity",
    async ask(prompt) {
      const json = await engineFetch("perplexity", "https://api.perplexity.ai/v1/agent", {
        method: "POST",
        headers: { Authorization: `Bearer ${opts.apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ effort: "fast", input: prompt }),
      });
      return parsePerplexityResponse(json, opts);
    },
  };
}

export function parsePerplexityResponse(json: unknown, opts: { costPence: number }) {
  const parsed = ResponseSchema.safeParse(json);
  if (!parsed.success) throw new EngineError("perplexity", "bad_response", "unexpected response shape");
  const text = parsed.data.output
    .filter((o) => o.type === "message")
    .flatMap((o) => o.content ?? [])
    .filter((c) => c.type === "output_text")
    .map((c) => c.text ?? "")
    .join("\n")
    .trim();
  if (!text) throw new EngineError("perplexity", "bad_response", "empty answer");
  const citations = cleanCitations(
    parsed.data.output
      .filter((o) => o.type === "search_results")
      .flatMap((o) => o.results ?? [])
      .map((r) => ({ url: r.url, title: r.title })),
  );
  const searchQueries = cleanQueries(parsed.data.output.flatMap((o) => o.queries ?? []));
  return {
    text,
    citations,
    searchQueries,
    model: parsed.data.model ?? "perplexity-agent-fast",
    costPence: opts.costPence,
    // Perplexity reports its own cost estimate (US dollars); that is what we price from.
    usage:
      parsed.data.usage?.cost?.total_cost !== undefined
        ? {
            inputTokens: parsed.data.usage.input_tokens ?? 0,
            outputTokens: parsed.data.usage.output_tokens ?? 0,
            searches: parsed.data.output.filter((o) => o.type === "search_results").length,
            reportedUsd: parsed.data.usage.cost.total_cost,
          }
        : undefined,
  };
}
