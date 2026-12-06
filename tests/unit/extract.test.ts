import type Anthropic from "@anthropic-ai/sdk";
import { describe, expect, it, vi } from "vitest";
import { analyseAnswer } from "@/lib/analysis/analyse";
import { createClaudeExtractor, createHeuristicExtractor } from "@/lib/analysis/extract";
import openai from "../fixtures/openai-response.json";

const answerText = openai.output[1].content![0].text as string;
const target = { name: "Smile Dental", town: "Harrogate", website: null };

function fakeClient(result: unknown) {
  const parse = vi.fn().mockResolvedValue(result);
  return { client: { messages: { parse } } as unknown as Anthropic, parse };
}

describe("Claude extractor", () => {
  it("sends the answer and sources, and numbers businesses in order without duplicates", async () => {
    const { client, parse } = fakeClient({
      stop_reason: "end_turn",
      parsed_output: {
        businesses: [
          { name: "Parkside Dental Care", url: "https://parksidedental.co.uk/" },
          { name: "Harbour Dental", url: null },
          { name: "parkside dental care", url: null },
        ],
      },
    });
    const ex = createClaudeExtractor({ model: "claude-haiku-5-5", client });
    const out = await ex.extract("answer text", [{ url: "https://parksidedental.co.uk/", title: "Parkside" }]);
    expect(out).toEqual([
      { name: "Parkside Dental Care", position: 1, url: "https://parksidedental.co.uk/" },
      { name: "Harbour Dental", position: 2, url: null },
    ]);
    const req = parse.mock.calls[0][0];
    expect(req.model).toBe("claude-haiku-5-5");
    expect(req.messages[0].content).toContain("<sources>");
  });

  it("throws on refusal or unparsable output so the answer is marked as an error", async () => {
    const refused = createClaudeExtractor({ model: "m", client: fakeClient({ stop_reason: "refusal", parsed_output: null }).client });
    await expect(refused.extract("x", [])).rejects.toThrow(/refused/);
    const empty = createClaudeExtractor({ model: "m", client: fakeClient({ stop_reason: "max_tokens", parsed_output: null }).client });
    await expect(empty.extract("x", [])).rejects.toThrow(/no parsable output/);
  });
});

describe("heuristic extractor", () => {
  it("reads bold names in order", async () => {
    const out = await createHeuristicExtractor().extract(answerText, []);
    expect(out.map((b) => b.name)).toEqual(["Parkside Dental Care", "Harbour Dental", "Smile Dental Care Harrogate"]);
  });
  it("falls back to numbered items", async () => {
    const out = await createHeuristicExtractor().extract("1. Alpha Dental: good\n2) Beta Clinic - fine", []);
    expect(out.map((b) => b.name)).toEqual(["Alpha Dental", "Beta Clinic"]);
  });
});

describe("analyseAnswer", () => {
  it("finds the target's position and lists the others", async () => {
    const r = await analyseAnswer("openai", { text: answerText, citations: [] }, target, createHeuristicExtractor());
    expect(r.scored.targetPosition).toBe(3);
    expect(r.scored.others).toEqual(["Parkside Dental Care", "Harbour Dental"]);
    expect(r.mentions.filter((m) => m.isTarget)).toHaveLength(1);
  });
  it("returns a null position when the business is absent", async () => {
    const r = await analyseAnswer("gemini", { text: "**Harbour Dental** is good.", citations: [] }, target, createHeuristicExtractor());
    expect(r.scored.targetPosition).toBeNull();
  });
});
