import { z } from "zod";
import { cleanCitations, cleanQueries, type EngineAdapter, type EngineAnswer, EngineError, engineFetch } from "./types";

/** Gemini generateContent with Grounding with Google Search. The town is named in the prompt itself. */
const Count = z.number().int().nonnegative().optional();

const ResponseSchema = z.object({
  modelVersion: z.string().optional(),
  usageMetadata: z
    .object({
      promptTokenCount: Count,
      cachedContentTokenCount: Count,
      candidatesTokenCount: Count,
      thoughtsTokenCount: Count,
      toolUsePromptTokenCount: Count,
    })
    .optional(),
  promptFeedback: z.object({ blockReason: z.string().optional() }).optional(),
  candidates: z
    .array(
      z.object({
        finishReason: z.string().optional(),
        content: z.object({ parts: z.array(z.object({ text: z.string().optional() })).optional() }).optional(),
        groundingMetadata: z
          .object({
            groundingChunks: z
              .array(z.object({ web: z.object({ uri: z.string(), title: z.string().optional() }).optional() }))
              .optional(),
            webSearchQueries: z.array(z.string()).optional(),
          })
          .optional(),
      }),
    )
    .optional(),
});

const BLOCKED = new Set(["SAFETY", "RECITATION", "BLOCKLIST", "PROHIBITED_CONTENT", "SPII"]);

export function createGeminiAdapter(opts: { apiKey: string; model: string; costPence: number }): EngineAdapter {
  return {
    id: "gemini",
    async ask(prompt) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(opts.model)}:generateContent`;
      const json = await engineFetch("gemini", url, {
        method: "POST",
        headers: { "x-goog-api-key": opts.apiKey, "Content-Type": "application/json" },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], tools: [{ google_search: {} }] }),
      });
      return parseGeminiResponse(json, opts);
    },
  };
}

export function parseGeminiResponse(json: unknown, opts: { model: string; costPence: number }) {
  const parsed = ResponseSchema.safeParse(json);
  if (!parsed.success) throw new EngineError("gemini", "bad_response", "unexpected response shape");
  if (parsed.data.promptFeedback?.blockReason) throw new EngineError("gemini", "refused", "prompt blocked", false);
  const candidate = parsed.data.candidates?.[0];
  if (!candidate) throw new EngineError("gemini", "bad_response", "no candidates");
  if (candidate.finishReason && BLOCKED.has(candidate.finishReason)) {
    throw new EngineError("gemini", "refused", `finishReason ${candidate.finishReason}`, false);
  }
  const text = (candidate.content?.parts ?? [])
    .map((p) => p.text ?? "")
    .join("")
    .trim();
  if (!text) throw new EngineError("gemini", "bad_response", "empty answer");
  const citations = cleanCitations(
    (candidate.groundingMetadata?.groundingChunks ?? []).flatMap((c) =>
      c.web ? [{ url: c.web.uri, title: c.web.title }] : [],
    ),
  );
  return {
    text,
    citations,
    searchQueries: cleanQueries(candidate.groundingMetadata?.webSearchQueries ?? []),
    model: parsed.data.modelVersion ?? opts.model,
    costPence: opts.costPence,
    usage: geminiUsage(parsed.data.usageMetadata, candidate.groundingMetadata?.webSearchQueries?.length ?? 0),
  };
}

/**
 * Gemini bills the prompt, the search results it read (toolUsePromptTokenCount) and output plus
 * thinking. Grounding is billed per search query it ran.
 */
function geminiUsage(
  u: z.infer<typeof ResponseSchema>["usageMetadata"],
  searches: number,
): EngineAnswer["usage"] {
  if (!u || u.promptTokenCount === undefined) return undefined;
  const cached = u.cachedContentTokenCount ?? 0;
  return {
    inputTokens: u.promptTokenCount - cached + (u.toolUsePromptTokenCount ?? 0),
    cachedInputTokens: cached,
    outputTokens: (u.candidatesTokenCount ?? 0) + (u.thoughtsTokenCount ?? 0),
    searches,
  };
}
