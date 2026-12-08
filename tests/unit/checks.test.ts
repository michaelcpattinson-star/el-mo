import { describe, expect, it, vi } from "vitest";
import { buildCheckResult, type ResultAnswerRow } from "@/lib/checks/result";
import { type CheckStore, StartCheckInput, startFreeCheck, type StartCheckDeps } from "@/lib/checks/start";

const input = StartCheckInput.parse({
  business: { placeId: "p1", name: "Smile Dental", town: "Harrogate" },
  serviceType: "dental",
});

function store(over: Partial<CheckStore> = {}): CheckStore {
  return {
    countRequestsSince: vi.fn().mockResolvedValue(0),
    freeCheckSpendSince: vi.fn().mockResolvedValue(0),
    upsertBusiness: vi.fn().mockResolvedValue("b1"),
    findRecentFreeCheck: vi.fn().mockResolvedValue(null),
    createFreeCheckRun: vi.fn().mockResolvedValue("r1"),
    recordRequest: vi.fn().mockResolvedValue(undefined),
    ...over,
  };
}

function deps(s: CheckStore, over: Partial<StartCheckDeps> = {}): StartCheckDeps {
  return {
    store: s,
    now: new Date("2026-12-06T12:00:00Z"),
    ipHash: "hash",
    verifyHuman: async () => true,
    sendRunRequested: vi.fn().mockResolvedValue(undefined),
    limits: { perIpPerDay: 3, dailyBudgetPence: 5000, cacheDays: 7 },
    ...over,
  };
}

describe("StartCheckInput", () => {
  it("fills defaults and rejects bad input", () => {
    expect(input.business.website).toBeNull();
    expect(StartCheckInput.safeParse({ business: { placeId: "x", name: "A", town: "B" }, serviceType: "dental" }).success).toBe(false);
    expect(StartCheckInput.safeParse({ ...input, serviceType: "plumber" }).success).toBe(false);
  });
});

describe("startFreeCheck", () => {
  it("creates a run, records the request and queues the job", async () => {
    const s = store();
    const d = deps(s);
    expect(await startFreeCheck(input, d)).toEqual({ ok: true, runId: "r1", cached: false });
    expect(s.recordRequest).toHaveBeenCalledWith("hash", "b1", "r1");
    expect(d.sendRunRequested).toHaveBeenCalledWith("r1");
  });

  it("reuses a recent check for the same business without spending", async () => {
    const s = store({ findRecentFreeCheck: vi.fn().mockResolvedValue("old") });
    const d = deps(s);
    expect(await startFreeCheck(input, d)).toEqual({ ok: true, runId: "old", cached: true });
    expect(s.createFreeCheckRun).not.toHaveBeenCalled();
    expect(d.sendRunRequested).not.toHaveBeenCalled();
    const since = (s.findRecentFreeCheck as ReturnType<typeof vi.fn>).mock.calls[0][1] as Date;
    expect(since.toISOString()).toBe("2026-11-29T12:00:00.000Z");
  });

  it("blocks failed bot checks before touching the database", async () => {
    const s = store();
    const r = await startFreeCheck(input, deps(s, { verifyHuman: async () => false }));
    expect(r).toMatchObject({ ok: false, code: "bot_check_failed" });
    expect(s.upsertBusiness).not.toHaveBeenCalled();
  });

  it("rate limits by IP over 24 hours", async () => {
    const s = store({ countRequestsSince: vi.fn().mockResolvedValue(3) });
    expect(await startFreeCheck(input, deps(s))).toMatchObject({ ok: false, code: "rate_limited" });
    const since = (s.countRequestsSince as ReturnType<typeof vi.fn>).mock.calls[0][1] as Date;
    expect(since.toISOString()).toBe("2026-12-05T12:00:00.000Z");
  });

  it("stops new checks once today's budget is spent, but still serves cached ones", async () => {
    const spent = store({ freeCheckSpendSince: vi.fn().mockResolvedValue(5000) });
    expect(await startFreeCheck(input, deps(spent))).toMatchObject({ ok: false, code: "busy" });
    expect(spent.createFreeCheckRun).not.toHaveBeenCalled();
    const since = (spent.freeCheckSpendSince as ReturnType<typeof vi.fn>).mock.calls[0][0] as Date;
    expect(since.toISOString()).toBe("2026-12-06T00:00:00.000Z");

    const cachedAndSpent = store({ freeCheckSpendSince: vi.fn().mockResolvedValue(9999), findRecentFreeCheck: vi.fn().mockResolvedValue("old") });
    expect(await startFreeCheck(input, deps(cachedAndSpent))).toMatchObject({ ok: true, runId: "old" });
  });
});

describe("buildCheckResult", () => {
  const row = (engine: ResultAnswerRow["engine"], names: string[], target?: number, status: ResultAnswerRow["status"] = "ok"): ResultAnswerRow => ({
    engine,
    promptText: `Q ${engine} ${names.join()}`,
    status,
    rawText: status === "ok" ? names.join(", ") : null,
    mentions: names.map((n, i) => ({ entityName: n, position: i + 1, isTarget: target === i + 1 })),
  });

  it("shows progress while running and no score yet", () => {
    const r = buildCheckResult({ runId: "r", status: "running", business: { name: "Smile", town: "H" }, promptsPerEngine: 10, answers: [row("openai", ["A"])] });
    expect(r.done).toBe(false);
    expect(r.progress.openai).toEqual({ answered: 1, failed: 0, total: 10 });
    expect(r.progress.gemini?.answered).toBe(0);
    expect(r.failedEngines).toEqual([]);
  });

  it("summarises a finished run, ranks competitors and quotes an answer that leaves the business out", () => {
    const answers = [
      row("openai", ["Smile", "Harbour Dental"], 1),
      row("gemini", ["Harbour Dental", "Oakwood Clinic"]),
      row("perplexity", ["Oakwood Clinic", "Harbour Dental"]),
      row("perplexity", [], undefined, "error"),
    ];
    const r = buildCheckResult({ runId: "r", status: "partial", business: { name: "Smile", town: "H" }, promptsPerEngine: 2, answers });
    expect(r.done).toBe(true);
    expect(r.summary).toMatchObject({ mentionedIn: 1, answersOk: 3 });
    expect(r.competitors).toEqual([
      { name: "Harbour Dental", mentions: 3 },
      { name: "Oakwood Clinic", mentions: 2 },
    ]);
    expect(r.example).toMatchObject({ engine: "gemini", mentionsYou: false });
    expect(r.failedEngines).toEqual([]);
  });

  it("flags an engine that failed every time", () => {
    const answers = [row("openai", ["A"]), row("gemini", [], undefined, "error"), row("gemini", [], undefined, "error")];
    const r = buildCheckResult({ runId: "r", status: "partial", business: { name: "S", town: "H" }, promptsPerEngine: 2, answers });
    expect(r.failedEngines).toEqual(["gemini"]);
  });

  it("has no summary when nothing succeeded", () => {
    const r = buildCheckResult({ runId: "r", status: "failed", business: { name: "S", town: "H" }, promptsPerEngine: 1, answers: [row("openai", [], undefined, "error")] });
    expect(r.summary).toBeNull();
    expect(r.example).toBeNull();
  });
  it("only lists the engines the run asks, plus any that already answered", () => {
    const r = buildCheckResult({
      runId: "r",
      status: "running",
      business: { name: "Smile", town: "H" },
      promptsPerEngine: 10,
      answers: [row("openai", ["A"])],
      engines: ["gemini", "claude"],
    });
    expect(Object.keys(r.progress)).toEqual(["openai", "gemini", "claude"]);
  });

});
