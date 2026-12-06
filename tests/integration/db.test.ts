/**
 * Integration tests against a real local Supabase (run in CI via `supabase start`).
 * Skipped unless SUPABASE_INTEGRATION=1 with URL and service key in the environment.
 */
import { createClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const enabled = process.env.SUPABASE_INTEGRATION === "1";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

describe.skipIf(!enabled)("database integration", async () => {
  if (!enabled) return;
  const { createCheckStore, loadCheckRun } = await import("@/lib/db/check-store");
  const { createRunRepo } = await import("@/lib/db/run-repo");
  const { buildCheckResult } = await import("@/lib/checks/result");
  const { askAndAnalyse, buildTasks, finalise } = await import("@/lib/runs/execute");
  const { createMockAdapter } = await import("@/lib/engines/mock");
  const { createHeuristicExtractor } = await import("@/lib/analysis/extract");
  const suffix = Math.random().toString(36).slice(2, 8);

  it("runs a full mock free check end to end", async () => {
    const db = createClient(url, key, { auth: { persistSession: false } });
    const store = createCheckStore(db);
    const businessId = await store.upsertBusiness({
      placeId: `test-${suffix}`, name: "Smile Dental", address: "1 High St", town: "Harrogate", postcode: null,
      website: null, phone: null, rating: 4.5, reviewCount: 10, lat: null, lng: null,
    });
    expect(await store.upsertBusiness({
      placeId: `test-${suffix}`, name: "Smile Dental", address: "1 High St", town: "Harrogate", postcode: null,
      website: "smiledental.co.uk", phone: null, rating: 4.6, reviewCount: 11, lat: null, lng: null,
    })).toBe(businessId);

    const runId = await store.createFreeCheckRun(businessId);
    await store.recordRequest(`ip-${suffix}`, businessId, runId);
    expect(await store.countRequestsSince(`ip-${suffix}`, new Date(Date.now() - 60_000))).toBe(1);
    expect(await store.findRecentFreeCheck(businessId, new Date(Date.now() - 60_000))).toBe(runId);

    const repo = createRunRepo(db);
    const loaded = await repo.loadRun(runId);
    expect(loaded?.prompts).toHaveLength(10);
    expect(loaded?.prompts[0].text).toContain("Harrogate");
    await repo.markRunning(runId);

    const engines = { openai: createMockAdapter("openai"), gemini: createMockAdapter("gemini"), perplexity: createMockAdapter("perplexity") };
    const tasks = buildTasks(loaded!.prompts, ["openai", "gemini", "perplexity"]);
    const target = { name: "Smile Dental", town: "Harrogate", website: "smiledental.co.uk" };
    const records = [];
    for (const task of tasks) {
      const r = await askAndAnalyse(task, { town: "Harrogate" }, { engines, extractor: createHeuristicExtractor(), target, mock: true });
      await repo.saveAnswer({ ...r, runId, targetBusinessId: businessId });
      records.push(r);
    }
    const outcome = finalise(records, tasks.length);
    await repo.finishRun(runId, outcome);
    await repo.finishRun(runId, outcome); // idempotent on retry

    const view = await loadCheckRun(db, runId);
    expect(view?.status).toBe("completed");
    expect(view?.promptsPerEngine).toBe(10);
    const result = buildCheckResult(view!);
    expect(result.done).toBe(true);
    expect(result.summary?.answersOk).toBe(30);
    expect(result.summary?.mentionedIn).toBe(outcome.overall.mentionedIn);
    expect(result.competitors.length).toBeGreaterThan(0);

    const snapshots = await db.from("score_snapshot").select("engine").eq("run_id", runId);
    expect(snapshots.data).toHaveLength(4);
  });
});
