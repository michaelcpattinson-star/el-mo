import { afterEach, describe, expect, it, vi } from "vitest";
import { createClaudeAdapter, parseClaudeMessage } from "@/lib/engines/claude";
import { createGeminiAdapter, parseGeminiResponse } from "@/lib/engines/gemini";
import { createGrokAdapter, parseGrokResponse } from "@/lib/engines/grok";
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

describe("Claude adapter", () => {
  const msg = (content: unknown[], stop_reason = "end_turn") => ({ model: "claude-x", stop_reason, content });
  const answer = msg([
    { type: "server_tool_use", id: "s1", name: "web_search", input: { query: "dentist Harrogate" } },
    { type: "web_search_tool_result", tool_use_id: "s1", content: [] },
    { type: "text", text: "Try Harbour Dental", citations: [{ type: "web_search_result_location", url: "https://harbour.example/", title: "Harbour" }] },
    { type: "text", text: " or Oakwood.", citations: [{ type: "web_search_result_location", url: "https://harbour.example/" }, { type: "web_search_result_location", url: "javascript:alert(1)" }] },
  ]);

  it("joins text blocks and keeps de-duplicated web citations", () => {
    const r = parseClaudeMessage(answer, { model: "m", costPence: 3 });
    expect(r.text).toBe("Try Harbour Dental or Oakwood.");
    expect(r.citations).toEqual([{ url: "https://harbour.example/", title: "Harbour" }]);
    expect(r.model).toBe("claude-x");
  });

  it("sends web search located in the town, and resumes a paused turn", async () => {
    const create = vi
      .fn()
      .mockResolvedValueOnce({ ...msg([{ type: "server_tool_use", id: "s1", name: "web_search", input: {} }], "pause_turn"), container: { id: "c1" } })
      .mockResolvedValueOnce(answer);
    const adapter = createClaudeAdapter({ apiKey: "k", model: "m", costPence: 3, client: { messages: { create } } as never });
    const r = await adapter.ask("best dentist", loc);
    expect(r.text).toContain("Harbour Dental");
    expect(create).toHaveBeenCalledTimes(2);
    const first = create.mock.calls[0][0];
    expect(first.tools[0]).toMatchObject({ type: "web_search_20260318", user_location: { city: "Harrogate", country: "GB" } });
    const second = create.mock.calls[1][0];
    expect(second.messages).toHaveLength(2);
    expect(second.messages[1].role).toBe("assistant");
    expect(second.container).toBe("c1");
  });

  it("treats a refusal as refused", async () => {
    const create = vi.fn().mockResolvedValue(msg([], "refusal"));
    const adapter = createClaudeAdapter({ apiKey: "k", model: "m", costPence: 3, client: { messages: { create } } as never });
    const err = await adapter.ask("q", loc).catch((e) => e);
    expect(err.kind).toBe("refused");
  });
});

describe("Grok adapter", () => {
  const body = {
    model: "grok-x",
    citations: ["https://oakwood.example/", "https://harbour.example/"],
    output: [
      { type: "web_search_call" },
      { type: "message", content: [{ type: "output_text", text: "Harbour Dental is popular.", annotations: [{ type: "url_citation", url: "https://harbour.example/", title: "Harbour" }] }] },
    ],
  };

  it("parses text and merges annotation and list citations", () => {
    const r = parseGrokResponse(body, { model: "m", costPence: 2 });
    expect(r.text).toBe("Harbour Dental is popular.");
    expect(r.citations.map((c) => c.url)).toEqual(["https://harbour.example/", "https://oakwood.example/"]);
  });

  it("posts to xAI with the web_search tool", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await createGrokAdapter({ apiKey: "k", model: "grok-4.7", costPence: 2 }).ask("best dentist in Harrogate", loc);
    expect(fetchMock.mock.calls[0][0]).toBe("https://api.x.ai/v1/responses");
    const sent = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(sent).toMatchObject({ model: "grok-4.7", tools: [{ type: "web_search" }] });
  });
});

describe("search queries", () => {
  it("OpenAI reports the web_search_call query", () => {
    expect(parseOpenAIResponse(openai, { model: "m", costPence: 0 }).searchQueries).toEqual(["private dentist Harrogate"]);
  });
  it("Gemini reports webSearchQueries", () => {
    const r = parseGeminiResponse(
      { candidates: [{ content: { parts: [{ text: "Try Harbour" }] }, groundingMetadata: { webSearchQueries: ["dentist Harrogate", "dentist Harrogate", " "] } }] },
      { model: "m", costPence: 0 },
    );
    expect(r.searchQueries).toEqual(["dentist Harrogate"]);
  });
  it("Claude reports web_search tool calls, including paused turns", () => {
    const r = parseClaudeMessage(
      { content: [{ type: "server_tool_use", name: "web_search", input: { query: "nervous patient dentist Harrogate" } }, { type: "text", text: "Harbour" }] },
      { model: "m", costPence: 0 },
      [{ type: "server_tool_use", name: "web_search", input: { query: "best dentist Harrogate" } }],
    );
    expect(r.searchQueries).toEqual(["best dentist Harrogate", "nervous patient dentist Harrogate"]);
  });
  it("Grok reports action.queries", () => {
    const r = parseGrokResponse(
      { output: [{ type: "web_search_call", action: { queries: ["botox Harrogate", "botox Harrogate reviews"] } }, { type: "message", content: [{ type: "output_text", text: "x" }] }] },
      { model: "m", costPence: 0 },
    );
    expect(r.searchQueries).toEqual(["botox Harrogate", "botox Harrogate reviews"]);
  });
});
