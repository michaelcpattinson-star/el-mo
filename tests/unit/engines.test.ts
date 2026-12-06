import { afterEach, describe, expect, it, vi } from "vitest";
import { createGeminiAdapter, parseGeminiResponse } from "@/lib/engines/gemini";
import { createMockAdapter } from "@/lib/engines/mock";
import { createOpenAIAdapter, parseOpenAIResponse } from "@/lib/engines/openai";
import { parsePerplexityResponse } from "@/lib/engines/perplexity";
import { EngineError, kindFromStatus } from "@/lib/engines/types";
import gemini from "../fixtures/gemini-response.json";
import openai from "../fixtures/openai-response.json";
import perplexity from "../fixtures/perplexity-response.json";

const loc = { town: "Harrogate", country: "GB" as const };

afterEach(() => vi.unstubAllGlobals());

describe("OpenAI adapter", () => {
  it("parses text and de-duplicated url citations", () => {
    const r = parseOpenAIResponse(openai, { model: "m", costPence: 2 });
    expect(r.text).toContain("Parkside Dental Care");
    expect(r.citations).toEqual([
      { url: "https://parksidedental.co.uk/", title: "Parkside Dental Care" },
      { url: "https://www.harbourdental.co.uk/", title: "Harbour Dental" },
    ]);
    expect(r.costPence).toBe(2);
  });
  it("treats a refusal as a refused error", () => {
    const refusal = { output: [{ type: "message", content: [{ type: "refusal", refusal: "no" }] }] };
    expect(() => parseOpenAIResponse(refusal, { model: "m", costPence: 0 })).toThrowError(/refused/);
  });
  it("sends the GB location and maps HTTP 429 to a retryable error", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("slow down", { status: 429 }));
    vi.stubGlobal("fetch", fetchMock);
    const adapter = createOpenAIAdapter({ apiKey: "k", model: "m", costPence: 1 });
    const err = await adapter.ask("best dentist", loc).catch((e) => e);
    expect(err).toBeInstanceOf(EngineError);
    expect(err.kind).toBe("rate_limited");
    expect(err.retryable).toBe(true);
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.tools[0].user_location).toMatchObject({ country: "GB", city: "Harrogate" });
  });
});

describe("Gemini adapter", () => {
  it("parses text and grounding chunks", () => {
    const r = parseGeminiResponse(gemini, { model: "m", costPence: 2 });
    expect(r.text).toMatch(/^Popular private dentists/);
    expect(r.citations).toHaveLength(2);
    expect(r.model).toBe("gemini-3.8-flash-001");
  });
  it("treats safety blocks as refused", () => {
    expect(() => parseGeminiResponse({ candidates: [{ finishReason: "SAFETY" }] }, { model: "m", costPence: 0 })).toThrowError(
      /refused/,
    );
  });
  it("posts google_search grounding", async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json(gemini));
    vi.stubGlobal("fetch", fetchMock);
    await createGeminiAdapter({ apiKey: "k", model: "gemini-3.8-flash", costPence: 1 }).ask("q", loc);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain("gemini-3.8-flash:generateContent");
    expect(JSON.parse(init.body).tools).toEqual([{ google_search: {} }]);
  });
});

describe("Perplexity adapter", () => {
  it("parses the agent output", () => {
    const r = parsePerplexityResponse(perplexity, { costPence: 1 });
    expect(r.text).toContain("Oakwood");
    expect(r.citations.map((c) => c.url)).toEqual(["https://oakwoodsmile.co.uk", "https://www.nhs.uk/service-search"]);
  });
  it("rejects an empty answer", () => {
    expect(() => parsePerplexityResponse({ output: [] }, { costPence: 1 })).toThrowError(EngineError);
  });
});

describe("mock adapter", () => {
  it("is deterministic and sometimes names the business", async () => {
    const m = createMockAdapter("openai");
    const first = await m.ask("Best dentist in {town}?", loc, { businessName: "Test Clinic" });
    const again = await m.ask("Best dentist in {town}?", loc, { businessName: "Test Clinic" });
    expect(first.text).toBe(again.text);
    let mentioned = 0;
    for (let i = 0; i < 30; i++) {
      const r = await m.ask(`question ${i}`, loc, { businessName: "Test Clinic" });
      if (r.text.includes("Test Clinic")) mentioned++;
    }
    expect(mentioned).toBeGreaterThan(3);
    expect(mentioned).toBeLessThan(27);
  });
  it("fails on demand", async () => {
    await expect(createMockAdapter("gemini").ask("[fail]", loc)).rejects.toBeInstanceOf(EngineError);
  });
});

describe("kindFromStatus", () => {
  it("maps statuses", () => {
    expect([401, 429, 504, 500, 400].map(kindFromStatus)).toEqual(["auth", "rate_limited", "timeout", "unavailable", "bad_response"]);
  });
});

describe("cleanCitations", async () => {
  const { cleanCitations } = await import("@/lib/engines/types");
  it("drops non-web links and duplicates", () => {
    expect(
      cleanCitations([
        { url: "javascript:alert(1)", title: "x" },
        { url: "data:text/html,hi" },
        { url: "not a url" },
        { url: "https://clinic.co.uk/a", title: "A" },
        { url: "https://clinic.co.uk/a", title: "A again" },
        { url: "http://old.example/b", title: null },
      ]),
    ).toEqual([{ url: "https://clinic.co.uk/a", title: "A" }, { url: "http://old.example/b" }]);
  });
});
