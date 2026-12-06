import { describe, expect, it } from "vitest";
import { positionWeight, summarise, summariseByEngine, topCompetitors, type ScoredAnswer } from "@/lib/analysis/score";

const a = (engine: ScoredAnswer["engine"], targetPosition: number | null, others: string[] = [], status: ScoredAnswer["status"] = "ok"): ScoredAnswer => ({
  engine, status, targetPosition, others,
});

describe("positionWeight", () => {
  it("weights first > top three > lower > absent", () => {
    expect([1, 2, 3, 4, 9, null].map((p) => positionWeight(p))).toEqual([1, 0.7, 0.7, 0.4, 0.4, 0]);
  });
});

describe("summarise", () => {
  it("computes score and mention rate", () => {
    const s = summarise([a("openai", 1), a("openai", 2), a("gemini", null), a("perplexity", 5)]);
    expect(s.mentionedIn).toBe(3);
    expect(s.mentionRate).toBe(0.75);
    expect(s.score).toBe(52.5); // (1 + 0.7 + 0 + 0.4) / 4
  });
  it("never counts failures as not mentioned", () => {
    const s = summarise([a("openai", 1), a("gemini", null, [], "error"), a("perplexity", null, [], "refused")]);
    expect(s.answersOk).toBe(1);
    expect(s.answersTotal).toBe(3);
    expect(s.mentionRate).toBe(1);
    expect(s.score).toBe(100);
  });
  it("returns zeros when every answer failed", () => {
    expect(summarise([a("openai", null, [], "error")])).toEqual({ score: 0, mentionRate: 0, answersOk: 0, answersTotal: 1, mentionedIn: 0 });
  });
  it("splits by engine", () => {
    const by = summariseByEngine([a("openai", 1), a("gemini", null)]);
    expect(by.openai?.mentionRate).toBe(1);
    expect(by.gemini?.mentionRate).toBe(0);
    expect(by.perplexity).toBeUndefined();
  });
});

describe("topCompetitors", () => {
  it("ranks by mentions, then average position, then name, counting once per answer", () => {
    const answers = [
      a("openai", null, ["Harbour Dental", "Oakwood Smile Clinic", "Harbour Dental"]),
      a("gemini", null, ["Oakwood Smile Clinic", "Harbour Dental Care"]),
      a("perplexity", null, ["Riverside Dental"], "ok"),
      a("perplexity", null, ["Ignored Failure"], "error"),
    ];
    const key = (n: string) => n.toLowerCase().replace(/ care$/, "");
    const top = topCompetitors(answers, key, 3);
    expect(top.map((t) => [t.name, t.mentions])).toEqual([
      ["Harbour Dental", 2],
      ["Oakwood Smile Clinic", 2],
      ["Riverside Dental", 1],
    ]);
    expect(top[0].avgPosition).toBe(1.5);
  });
});
