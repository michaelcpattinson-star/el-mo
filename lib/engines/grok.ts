import { z } from "zod";
import { cleanCitations, type EngineAdapter, EngineError, engineFetch, responsesApiQueries, responsesApiUsage } from "./types";

/** xAI's Responses API with its web_search tool. Same response shape as OpenAI's, plus a top-level citations list. */
const ResponseSchema = z.object({
  model: z.string().optional(),
  citations: z.array(z.union([z.string(), z.object({ url: z.string(), title: z.string().optional() })])).optional(),
  output: z.array(
    z.object({
      type: z.string(),
      action: z.unknown().optional(),
      content: z
        .array(
          z.object({
            type: z.string(),
            text: z.string().optional(),
            annotations: z
              .array(z.object({ type: z.string(), url: z.string().optional(), title: z.string().optional() }))
              .optional(),
            refusal: z.string().optional(),
          }),
        )
        .optional(),
    }),
  ),
});

export function createGrokAdapter(opts: { apiKey: string; model: string; costPence: number }): EngineAdapter {
  return {
    id: "grok",
    async ask(prompt) {
      // The question already names the town. xAI's web search has no location setting.
      const json = await engineFetch("grok", "https://api.x.ai/v1/responses", {
        method: "POST",
        headers: { Authorization: `Bearer ${opts.apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model: opts.model, tools: [{ type: "web_search" }], input: prompt }),
      });
      return parseGrokResponse(json, opts);
    },
  };
}

export function parseGrokResponse(json: unknown, opts: { model: string; costPence: number }) {
  const parsed = ResponseSchema.safeParse(json);
  if (!parsed.success) throw new EngineError("grok", "bad_response", "unexpected response shape");
  const parts = parsed.data.output.filter((o) => o.type === "message").flatMap((o) => o.content ?? []);
  if (parts.some((p) => p.type === "refusal")) throw new EngineError("grok", "refused", "model refused", false);
  const textParts = parts.filter((p) => p.type === "output_text");
  const text = textParts
    .map((p) => p.text ?? "")
    .join("\n")
    .trim();
  if (!text) throw new EngineError("grok", "bad_response", "empty answer");
  const fromAnnotations = textParts.flatMap((p) =>
    (p.annotations ?? [])
      .filter((a) => a.type === "url_citation" && a.url)
      .map((a) => ({ url: a.url!, title: a.title })),
  );
  const fromList = (parsed.data.citations ?? []).map((c) => (typeof c === "string" ? { url: c } : c));
  return {
    text,
    citations: cleanCitations([...fromAnnotations, ...fromList]),
    searchQueries: responsesApiQueries(parsed.data.output),
    model: parsed.data.model ?? opts.model,
    costPence: opts.costPence,
    usage: responsesApiUsage(json, parsed.data.output),
  };
}
