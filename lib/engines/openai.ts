import { z } from "zod";
import { type EngineAdapter, EngineError, engineFetch } from "./types";

/** OpenAI Responses API with the web_search tool, located in the business's town. */
const ResponseSchema = z.object({
  model: z.string().optional(),
  output: z.array(
    z.object({
      type: z.string(),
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

export function createOpenAIAdapter(opts: { apiKey: string; model: string; costPence: number }): EngineAdapter {
  return {
    id: "openai",
    async ask(prompt, loc) {
      const json = await engineFetch("openai", "https://api.openai.com/v1/responses", {
        method: "POST",
        headers: { Authorization: `Bearer ${opts.apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: opts.model,
          tools: [
            {
              type: "web_search",
              user_location: { type: "approximate", country: loc.country, city: loc.town, timezone: "Europe/London" },
            },
          ],
          input: prompt,
        }),
      });
      return parseOpenAIResponse(json, opts);
    },
  };
}

export function parseOpenAIResponse(json: unknown, opts: { model: string; costPence: number }) {
  const parsed = ResponseSchema.safeParse(json);
  if (!parsed.success) throw new EngineError("openai", "bad_response", "unexpected response shape");
  const parts = parsed.data.output.filter((o) => o.type === "message").flatMap((o) => o.content ?? []);
  if (parts.some((p) => p.type === "refusal")) throw new EngineError("openai", "refused", "model refused", false);
  const textParts = parts.filter((p) => p.type === "output_text");
  const text = textParts.map((p) => p.text ?? "").join("\n").trim();
  if (!text) throw new EngineError("openai", "bad_response", "empty answer");
  const citations = dedupe(
    textParts.flatMap((p) =>
      (p.annotations ?? [])
        .filter((a) => a.type === "url_citation" && a.url)
        .map((a) => ({ url: a.url!, title: a.title })),
    ),
  );
  return { text, citations, model: parsed.data.model ?? opts.model, costPence: opts.costPence };
}

function dedupe<T extends { url: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  return items.filter((i) => (seen.has(i.url) ? false : (seen.add(i.url), true)));
}
