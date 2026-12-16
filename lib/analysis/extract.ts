import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";

/** A business named in an AI answer, in the order it appears. */
export interface NamedBusiness {
  name: string;
  position: number;
  url: string | null;
}

export interface Extractor {
  extract(answerText: string, citations: { url: string; title?: string }[]): Promise<NamedBusiness[]>;
}

export const ExtractionSchema = z.object({
  businesses: z.array(
    z.object({
      name: z.string().describe("The business name exactly as written in the answer"),
      url: z.string().nullable().describe("A website URL given for this business in the answer or sources, else null"),
    }),
  ),
});

const SYSTEM = `You read an answer an AI assistant gave to someone looking for a local business, and list every specific business it names (clinics, practices, shops, firms).

Rules:
- List them in the order they first appear in the answer.
- Use the name as written in the answer. Do not invent or correct names.
- Do not list directories, review sites, publishers or platforms (e.g. NHS website, Google, Yell, Treatwell, Doctify, Tripadvisor) unless the answer recommends them as the provider.
- Do not list people's names on their own unless the answer presents them as the business (e.g. "Dr Jane Smith Aesthetics").
- If a source URL clearly belongs to a listed business, give it as url. Otherwise url is null.
- If no business is named, return an empty list.`;

const BRAND_SYSTEM = `You read an answer an AI assistant gave to someone choosing a product, software or service provider, and list every specific company, product or brand it names as an option.

Rules:
- List them in the order they first appear in the answer.
- Use the name as written in the answer. Do not invent or correct names.
- List a product and its company once (e.g. "Microsoft Bookings", not also "Microsoft") unless the answer recommends them separately.
- Do not list review sites, directories, app stores, publishers or general platforms (e.g. G2, Capterra, Trustpilot, Google, Reddit) unless the answer recommends them as the provider.
- Do not list people's names on their own.
- If a source URL clearly belongs to a listed company, give it as url. Otherwise url is null.
- If no company or product is named, return an empty list.`;

/**
 * Claude-based extractor with structured output. `kind: "brand"` reads answers about national
 * products and software (brand mode) rather than local businesses.
 */
export function createClaudeExtractor(opts: {
  model: string;
  client?: Anthropic;
  kind?: "local" | "brand";
}): Extractor {
  const client = opts.client ?? new Anthropic();
  const system = opts.kind === "brand" ? BRAND_SYSTEM : SYSTEM;
  return {
    async extract(answerText, citations) {
      const sources = citations.length
        ? `\n\n<sources>\n${citations.map((c) => `- ${c.title ?? ""} ${c.url}`).join("\n")}\n</sources>`
        : "";
      const response = await client.messages.parse({
        model: opts.model,
        max_tokens: 4000,
        output_config: { effort: "low", format: zodOutputFormat(ExtractionSchema) },
        system,
        messages: [{ role: "user", content: `<answer>\n${answerText}\n</answer>${sources}` }],
      });
      if (response.stop_reason === "refusal") throw new Error("extraction refused");
      if (!response.parsed_output)
        throw new Error(`extraction returned no parsable output (stop: ${response.stop_reason})`);
      return toNamed(response.parsed_output.businesses);
    },
  };
}

/**
 * OpenAI-based extractor (Responses API, strict JSON schema). A cheaper alternative to Claude for
 * brand studies, or when no Anthropic key is set.
 */
export function createOpenAIExtractor(opts: {
  apiKey: string;
  model: string;
  kind?: "local" | "brand";
  fetchFn?: typeof fetch;
}): Extractor {
  const system = opts.kind === "brand" ? BRAND_SYSTEM : SYSTEM;
  const doFetch = opts.fetchFn ?? fetch;
  const schema = {
    type: "object",
    additionalProperties: false,
    required: ["businesses"],
    properties: {
      businesses: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["name", "url"],
          properties: { name: { type: "string" }, url: { type: ["string", "null"] } },
        },
      },
    },
  };
  return {
    async extract(answerText, citations) {
      const sources = citations.length
        ? `\n\n<sources>\n${citations.map((c) => `- ${c.title ?? ""} ${c.url}`).join("\n")}\n</sources>`
        : "";
      const res = await doFetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: { Authorization: `Bearer ${opts.apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: opts.model,
          instructions: system,
          input: `<answer>\n${answerText}\n</answer>${sources}`,
          text: { format: { type: "json_schema", name: "extraction", strict: true, schema } },
        }),
      });
      if (!res.ok) throw new Error(`extraction HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
      const json = (await res.json()) as {
        output?: { type: string; content?: { type: string; text?: string; refusal?: string }[] }[];
      };
      const parts = (json.output ?? []).filter((o) => o.type === "message").flatMap((o) => o.content ?? []);
      if (parts.some((p) => p.type === "refusal")) throw new Error("extraction refused");
      const text = parts.find((p) => p.type === "output_text")?.text;
      if (!text) throw new Error("extraction returned no output");
      const parsed = ExtractionSchema.safeParse(JSON.parse(text));
      if (!parsed.success) throw new Error("extraction returned an unexpected shape");
      return toNamed(parsed.data.businesses);
    },
  };
}

/** Gemini-based extractor (generateContent with a JSON response schema). Cheapest option. */
export function createGeminiExtractor(opts: {
  apiKey: string;
  model: string;
  kind?: "local" | "brand";
  fetchFn?: typeof fetch;
}): Extractor {
  const system = opts.kind === "brand" ? BRAND_SYSTEM : SYSTEM;
  const doFetch = opts.fetchFn ?? fetch;
  const schema = {
    type: "OBJECT",
    required: ["businesses"],
    properties: {
      businesses: {
        type: "ARRAY",
        items: {
          type: "OBJECT",
          required: ["name", "url"],
          properties: { name: { type: "STRING" }, url: { type: "STRING", nullable: true } },
        },
      },
    },
  };
  return {
    async extract(answerText, citations) {
      const sources = citations.length
        ? `\n\n<sources>\n${citations.map((c) => `- ${c.title ?? ""} ${c.url}`).join("\n")}\n</sources>`
        : "";
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(opts.model)}:generateContent`;
      const res = await doFetch(url, {
        method: "POST",
        headers: { "x-goog-api-key": opts.apiKey, "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: "user", parts: [{ text: `<answer>\n${answerText}\n</answer>${sources}` }] }],
          generationConfig: { responseMimeType: "application/json", responseSchema: schema },
        }),
      });
      if (!res.ok) throw new Error(`extraction HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
      const json = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
      const text = json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("");
      if (!text) throw new Error("extraction returned no output");
      const parsed = ExtractionSchema.safeParse(JSON.parse(text));
      if (!parsed.success) throw new Error("extraction returned an unexpected shape");
      return toNamed(parsed.data.businesses);
    },
  };
}

function toNamed(items: { name: string; url: string | null }[]): NamedBusiness[] {
  const seen = new Set<string>();
  const out: NamedBusiness[] = [];
  for (const item of items) {
    const name = item.name.trim();
    const key = name.toLowerCase();
    if (!name || seen.has(key)) continue;
    seen.add(key);
    out.push({ name, position: out.length + 1, url: item.url });
  }
  return out;
}

/**
 * Heuristic extractor for mock mode and tests: picks up bold names and numbered list items.
 * Not used against real engines (too brittle for free text).
 */
export function createHeuristicExtractor(): Extractor {
  return {
    async extract(answerText) {
      const names: string[] = [];
      for (const m of answerText.matchAll(/\*\*([^*]{2,80})\*\*/g)) names.push(m[1]);
      if (names.length === 0) {
        for (const m of answerText.matchAll(/^\s*\d+[.)]\s+([^:\n–-]{2,80})/gm)) names.push(m[1]);
      }
      return toNamed(names.map((name) => ({ name: name.trim(), url: null })));
    },
  };
}
