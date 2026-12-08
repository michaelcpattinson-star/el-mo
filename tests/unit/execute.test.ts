import { describe, expect, it, vi } from "vitest";
import { createHeuristicExtractor, type Extractor } from "@/lib/analysis/extract";
import { createMockAdapter } from "@/lib/engines/mock";
import { type EngineAdapter, EngineError, type EngineId } from "@/lib/engines/types";
import { askAndAnalyse, batchFitsBudget, buildTasks, chunk, finalise, renderPrompt, type AnswerRecord } from "@/lib/runs/execute";

const target = { name: "Smile Dental", town: "Harrogate", website: null };
const task = { promptId: "p1", promptText: "Best dentist in Harrogate?", engine: "openai" as EngineId };
const noSleep = () => Promise.resolve();

function engines(openai: EngineAdapter): Partial<Record<EngineId, EngineAdapter>> {
  return { openai, gemini: createMockAdapter("gemini"), perplexity: createMockAdapter("perplexity") };
}

function stubEngine(ask: EngineAdapter["ask"]): EngineAdapter {
  return { id: "openai", ask };
}

describe("renderPrompt and buildTasks", () => {
  it("fills the town and pairs every prompt with every engine", () => {
    expect(renderPrompt("Best dentist in {town}? {town} only", "Ripon")).toBe("Best dentist in Ripon? Ripon only");
    const tasks = buildTasks([{ id: "a", text: "A" }, { id: "b", text: "B" }], ["openai", "gemini"]);
    expect(tasks.map((t) => `${t.promptId}:${t.engine}`)).toEqual(["a:openai", "a:gemini", "b:openai", "b:gemini"]);
  });
  it("chunks", () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
  });
});

describe("askAndAnalyse", () => {
  const ok = { text: "1. **Smile Dental Care** is great.\n2. **Harbour Dental**", citations: [], model: "m", costPence: 2 };

  it("records an ok answer with the target's position", async () => {
    const r = await askAndAnalyse(task, { town: "Harrogate" }, {
      engines: engines(stubEngine(async () => ok)),
      extractor: createHeuristicExtractor(),
      target,
    });
    expect(r.status).toBe("ok");
    expect(r.scored.targetPosition).toBe(1);
    expect(r.costPence).toBe(2);
  });

  it("retries retryable errors then succeeds", async () => {
    const ask = vi.fn()
      .mockRejectedValueOnce(new EngineError("openai", "rate_limited", "429"))
      .mockResolvedValueOnce(ok);
    const r = await askAndAnalyse(task, { town: "Harrogate" }, {
      engines: engines(stubEngine(ask)), extractor: createHeuristicExtractor(), target, sleep: noSleep,
    });
    expect(ask).toHaveBeenCalledTimes(2);
    expect(r.status).toBe("ok");
  });

  it("gives up after max attempts and records an error, not 'not mentioned'", async () => {
    const ask = vi.fn().mockRejectedValue(new EngineError("openai", "timeout", "slow"));
    const r = await askAndAnalyse(task, { town: "Harrogate" }, {
      engines: engines(stubEngine(ask)), extractor: createHeuristicExtractor(), target, sleep: noSleep, maxAttempts: 3,
    });
    expect(ask).toHaveBeenCalledTimes(3);
    expect(r.status).toBe("error");
    expect(r.scored.status).toBe("error");
  });

  it("does not retry auth errors or refusals", async () => {
    const auth = vi.fn().mockRejectedValue(new EngineError("openai", "auth", "bad key"));
    const r1 = await askAndAnalyse(task, { town: "Harrogate" }, { engines: engines(stubEngine(auth)), extractor: createHeuristicExtractor(), target, sleep: noSleep });
    expect(auth).toHaveBeenCalledTimes(1);
    expect(r1.status).toBe("error");
    const refuse = vi.fn().mockRejectedValue(new EngineError("openai", "refused", "no"));
    const r2 = await askAndAnalyse(task, { town: "Harrogate" }, { engines: engines(stubEngine(refuse)), extractor: createHeuristicExtractor(), target, sleep: noSleep });
    expect(r2.status).toBe("refused");
  });

  it("keeps the paid-for answer text when analysis fails", async () => {
    const broken: Extractor = { extract: () => Promise.reject(new Error("boom")) };
    const r = await askAndAnalyse(task, { town: "Harrogate" }, { engines: engines(stubEngine(async () => ok)), extractor: broken, target });
    expect(r.status).toBe("error");
    expect(r.rawText).toBe(ok.text);
    expect(r.costPence).toBe(2);
    expect(r.error).toMatch(/analysis failed: boom/);
  });

  it("passes the business name only to the mock", async () => {
    const ask = vi.fn().mockResolvedValue(ok);
    await askAndAnalyse(task, { town: "Harrogate" }, { engines: engines(stubEngine(ask)), extractor: createHeuristicExtractor(), target });
    expect(ask.mock.calls[0][2]).toBeUndefined();
    await askAndAnalyse(task, { town: "Harrogate" }, { engines: engines(stubEngine(ask)), extractor: createHeuristicExtractor(), target, mock: true });
    expect(ask.mock.calls[1][2]).toEqual({ businessName: "Smile Dental" });
  });
});

describe("finalise", () => {
  const rec = (status: AnswerRecord["status"], targetPosition: number | null, costPence = 1): AnswerRecord => ({
    ...task, status, model: null, rawText: null, citations: [], searchQueries: [], error: null, costPence, mentions: [],
    scored: { engine: "openai", status, targetPosition, others: [] },
  });

  it("is completed when every task answered (refusals count as answered)", () => {
    const o = finalise([rec("ok", 1), rec("refused", null)], 2);
    expect(o.status).toBe("completed");
    expect(o.overall.score).toBe(100);
    expect(o.costPence).toBe(2);
  });
  it("is partial with errors or budget-skipped tasks", () => {
    expect(finalise([rec("ok", 1), rec("error", null)], 2).status).toBe("partial");
    expect(finalise([rec("ok", 1)], 3).status).toBe("partial");
    expect(finalise([rec("ok", 1)], 3).skipped).toBe(2);
  });
  it("is failed when nothing usable came back", () => {
    expect(finalise([rec("error", null)], 1).status).toBe("failed");
    expect(finalise([], 30).status).toBe("failed");
  });
});

describe("batchFitsBudget", () => {
  it("stops before a batch that would exceed the cap", () => {
    const cost = (e: EngineId) => ({ openai: 2, gemini: 2, perplexity: 1, claude: 3, grok: 2 })[e];
    const batch = buildTasks([{ id: "a", text: "A" }], ["openai", "gemini", "perplexity"]);
    expect(batchFitsBudget(0, batch, cost, 5)).toBe(true);
    expect(batchFitsBudget(1, batch, cost, 5)).toBe(false);
  });
});

describe("unconfigured engine", () => {
  it("records an error instead of throwing", async () => {
    const rec = await askAndAnalyse({ ...task, engine: "grok" }, { town: "Harrogate" }, {
      engines: {},
      extractor: createHeuristicExtractor(),
      target: { name: "Smile Dental", town: "Harrogate", website: null },
      sleep: noSleep,
    });
    expect(rec.status).toBe("error");
    expect(rec.error).toMatch(/not configured/);
  });
});
