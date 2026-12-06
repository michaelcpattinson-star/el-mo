import { describe, expect, it } from "vitest";
import { buildTrend, competitorShares, latestByEngine, type HistoryRow } from "@/lib/dashboard";

const h = (run: string, at: string, engine: HistoryRow["engine"], rate: number): HistoryRow => ({
  run_id: run, run_at: at, engine, score: rate * 100, mention_rate: rate, answers_ok: 75,
});

describe("buildTrend", () => {
  it("orders overall points and marks model changes", () => {
    const rows = [h("r2", "2026-12-08", null, 0.3), h("r1", "2026-12-01", null, 0.2), h("r1", "2026-12-01", "openai", 0.4), h("r3", "2026-12-15", null, 0.35)];
    const t = buildTrend(rows, { r1: ["gpt-a", "gem-1"], r2: ["gem-1", "gpt-a"], r3: ["gpt-b", "gem-1"] });
    expect(t.map((p) => p.runId)).toEqual(["r1", "r2", "r3"]);
    expect(t.map((p) => p.modelChanged)).toEqual([false, false, true]);
  });
});

describe("latestByEngine", () => {
  it("keeps the newest row per engine", () => {
    const l = latestByEngine([h("r2", "2026-12-08", "openai", 0.5), h("r1", "2026-12-01", "openai", 0.1), h("r1", "2026-12-01", "gemini", 0.2)]);
    expect(l.openai?.run_id).toBe("r2");
    expect(l.gemini?.run_id).toBe("r1");
  });
});

describe("competitorShares", () => {
  it("counts answers naming you and each competitor, with fuzzy names", () => {
    const answers = [
      { mentions: [{ entityName: "Smile Dental", isTarget: true }, { entityName: "Harbour Dental Care", isTarget: false }] },
      { mentions: [{ entityName: "Harbour Dental", isTarget: false }, { entityName: "Oakwood Clinic", isTarget: false }] },
      { mentions: [{ entityName: "Something Else", isTarget: false }] },
    ];
    const s = competitorShares({ name: "Smile Dental", town: "Harrogate" }, [{ name: "Harbour Dental", website: null }, { name: "Oakwood Clinic", website: null }], answers);
    expect(s).toEqual([
      { name: "Harbour Dental", isYou: false, mentions: 2 },
      { name: "Smile Dental", isYou: true, mentions: 1 },
      { name: "Oakwood Clinic", isYou: false, mentions: 1 },
    ]);
  });
});
