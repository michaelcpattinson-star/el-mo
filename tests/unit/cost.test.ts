import { afterEach, describe, expect, it, vi } from "vitest";
import { parseBrandConfig } from "@/lib/brand/config";
import { brandTasks, runBrandStudy } from "@/lib/brand/run";
import { createHeuristicExtractor } from "@/lib/analysis/extract";
import { addClaudeUsage } from "@/lib/engines/claude";
import { parseGeminiResponse } from "@/lib/engines/gemini";
import { withMeasuredCost } from "@/lib/engines";
import { createOpenAIAdapter, parseOpenAIResponse } from "@/lib/engines/openai";
import { parsePerplexityResponse } from "@/lib/engines/perplexity";
import { type Usage, usageCostPence } from "@/lib/engines/pricing";
import type { EngineAdapter } from "@/lib/engines/types";

afterEach(() => vi.unstubAllGlobals());

const answer = (extra: object = {}) => ({
  output: [
    { type: "web_search_call", action: { query: "booking software uk" } },
    { type: "web_search_call", action: { query: "retail booking" } },
    { type: "message", content: [{ type: "output_text", text: "1. **JRNI**", annotations: [] }] },
  ],
  ...extra,
});

describe("usageCostPence", () => {
  const u: Usage = { inputTokens: 20_000, outputTokens: 1_000, searches: 2 };

  it("prices tokens and searches from the price list, in pence", () => {
    // gpt-6.1-terra: 20k x $1/M + 1k x $5/M + 2 x $0.01 = $0.045; at 0.8 = 3.6p
    expect(usageCostPence("openai", "gpt-6.1-terra-2026-11-01", u, 0.8)).toBeCloseTo(3.6, 3);
  });

  it("uses long-prompt rates past the threshold", () => {
    const big: Usage = { inputTokens: 250_000, outputTokens: 0, searches: 0 };
    // grok-4.7 over 200k: $4/M -> $1.00 -> 100p at 1.0
    expect(usageCostPence("grok", "grok-4.7", big, 1)).toBeCloseTo(100, 3);
  });

  it("applies dated price changes", () => {
    const one: Usage = { inputTokens: 1_000_000, outputTokens: 0, searches: 0 };
    expect(usageCostPence("gemini", "gemini-3.8-flash", one, 1, new Date("2026-12-17"))).toBeCloseTo(75, 3);
    expect(usageCostPence("gemini", "gemini-3.8-flash", one, 1, new Date("2027-01-02"))).toBeCloseTo(150, 3);
  });

  it("prefers a cost the provider reported, and returns null for unknown models", () => {
    expect(usageCostPence("perplexity", "x", { ...u, reportedUsd: 0.02 }, 0.75)).toBeCloseTo(1.5, 3);
    expect(usageCostPence("openai", "gpt-unknown", u, 0.75)).toBeNull();
  });
});

describe("usage parsing", () => {
  it("reads OpenAI usage, splitting cached input and counting searches", () => {
    const r = parseOpenAIResponse(
      answer({ usage: { input_tokens: 18_000, output_tokens: 700, input_tokens_details: { cached_tokens: 3_000 } } }),
      { model: "m", costPence: 2 },
    );
    expect(r.usage).toEqual({ inputTokens: 15_000, cachedInputTokens: 3_000, outputTokens: 700, searches: 2 });
  });

  it("leaves usage out when the response has none", () => {
    expect(parseOpenAIResponse(answer(), { model: "m", costPence: 2 }).usage).toBeUndefined();
  });

  it("reads Gemini usage including search results and thinking", () => {
    const r = parseGeminiResponse(
      {
        candidates: [
          {
            content: { parts: [{ text: "JRNI" }] },
            groundingMetadata: { webSearchQueries: ["a", "b", "c"] },
          },
        ],
        usageMetadata: { promptTokenCount: 50, toolUsePromptTokenCount: 4_000, candidatesTokenCount: 900, thoughtsTokenCount: 300 },
      },
      { model: "m", costPence: 1 },
    );
    expect(r.usage).toEqual({ inputTokens: 4_050, cachedInputTokens: 0, outputTokens: 1_200, searches: 3 });
  });

  it("takes Perplexity's own cost figure", () => {
    const r = parsePerplexityResponse(
      {
        output: [{ type: "message", content: [{ type: "output_text", text: "JRNI" }] }],
        usage: { input_tokens: 10, output_tokens: 20, cost: { total_cost: 0.004 } },
      },
      { costPence: 1 },
    );
    expect(r.usage?.reportedUsd).toBe(0.004);
  });

  it("adds up Claude usage across paused turns", () => {
    const total: Usage = { inputTokens: 0, cachedInputTokens: 0, outputTokens: 0, searches: 0 };
    addClaudeUsage(total, { input_tokens: 100, output_tokens: 10, server_tool_use: { web_search_requests: 1 } });
    addClaudeUsage(total, { input_tokens: 200, output_tokens: 20, cache_read_input_tokens: 50, server_tool_use: { web_search_requests: 1 } });
    expect(total).toEqual({ inputTokens: 300, cachedInputTokens: 50, outputTokens: 30, searches: 2 });
  });
});

describe("cheaper search settings", () => {
  it("asks OpenAI for low search context and at most 2 searches by default", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(answer()), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await createOpenAIAdapter({ apiKey: "k", model: "m", costPence: 2 }).ask("q", { country: "GB" });
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.tools[0].search_context_size).toBe("low");
    expect(body.max_tool_calls).toBe(2);
  });
});

describe("withMeasuredCost", () => {
  const fake = (usage?: Usage): EngineAdapter => ({
    id: "openai",
    async ask() {
      return { text: "x", citations: [], model: "gpt-6.1-terra", costPence: 9, usage };
    },
  });

  it("replaces the estimate with the measured cost", async () => {
    const a = await withMeasuredCost(fake({ inputTokens: 10_000, outputTokens: 0, searches: 0 }), 1).ask("q", { country: "GB" });
    expect(a.costPence).toBeCloseTo(1, 3);
    expect(a.costMeasured).toBe(true);
  });

  it("keeps the estimate when there is no usage", async () => {
    const a = await withMeasuredCost(fake(), 1).ask("q", { country: "GB" });
    expect(a.costPence).toBe(9);
    expect(a.costMeasured).toBe(false);
  });
});

describe("fewer asks where they matter less", () => {
  const config = parseBrandConfig({
    brand: { name: "Appointedd" },
    category: "Booking software",
    samples: 2,
    engineSamples: { grok: 1 },
    questionSets: [
      { id: "core", label: "Core", questions: ["Best retail booking software?", "Best enterprise scheduling?"] },
      { id: "facts", label: "Facts", scored: false, kind: "brand_facts", samples: 1, questions: ["What is Appointedd?"] },
    ],
  });

  it("asks each engine its own number of times, capped per set", () => {
    const tasks = brandTasks(config, ["openai", "grok"]);
    const count = (engine: string, setId: string) => tasks.filter((t) => t.engine === engine && t.setId === setId).length;
    expect(count("openai", "core")).toBe(4);
    expect(count("grok", "core")).toBe(2);
    expect(count("openai", "facts")).toBe(1);
    expect(count("grok", "facts")).toBe(1);
  });

  it("charges the budget with measured costs", async () => {
    const engine: EngineAdapter = {
      id: "openai",
      async ask() {
        return { text: "1. **JRNI**", citations: [], model: "m", costPence: 50, costMeasured: true };
      },
    };
    // Estimate 1p a call would allow all 5 calls; at a real 50p only 2 fit under £1.
    const study = await runBrandStudy(config, ["openai"], {
      engines: { openai: engine },
      extractor: createHeuristicExtractor(),
      costOf: () => 1,
      budgetPence: 100,
      concurrency: 1,
      sleep: async () => {},
    });
    expect(study.answers).toHaveLength(2);
    expect(study.skipped).toBe(3);
    expect(study.answers.every((a) => a.costMeasured)).toBe(true);
  });
});
