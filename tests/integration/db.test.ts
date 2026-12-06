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

  it("drafts a monthly report once and marks it sent", async () => {
    const { draftMonthlyReport, loadMonthlyReport, markMonthlySent } = await import("@/lib/db/monthly-store");
    const db = createClient(url, key, { auth: { persistSession: false } });
    const biz = await db.from("business").insert({ name: `Monthly Clinic ${suffix}`, town: "Leeds" }).select("id").single();
    const client = await db.from("client").insert({ business_id: biz.data!.id }).select("id").single();
    const clientId = client.data!.id as string;
    const user = await db.auth.admin.createUser({ email: `m-${suffix}@example.com`, email_confirm: true });
    expect(user.error).toBeNull();
    expect((await db.from("client_user").insert({ client_id: clientId, auth_user_id: user.data.user!.id, email: `m-${suffix}@example.com` })).error).toBeNull();
    const runs = [
      { at: "2026-10-26T04:00:00Z", rate: 0.2, score: 18 },
      { at: "2026-11-16T04:00:00Z", rate: 0.32, score: 27 },
    ];
    for (const r of runs) {
      const run = await db.from("run").insert({ business_id: biz.data!.id, type: "weekly", status: "completed", finished_at: r.at }).select("id").single();
      await db.from("score_snapshot").insert({ run_id: run.data!.id, engine: null, mention_rate: r.rate, score: r.score, answers_ok: 75, answers_total: 75 });
    }
    await db.from("fix_log").insert({ client_id: clientId, template_key: "faq_page", title: "Published FAQ page", done_at: "2026-11-10T10:00:00Z" });

    const id = await draftMonthlyReport(db, clientId, "2026-11-01");
    expect(await draftMonthlyReport(db, clientId, "2026-11-01")).toBe(id);
    const report = await loadMonthlyReport(db, id);
    expect(report?.status).toBe("draft");
    expect(report?.recipients).toEqual([`m-${suffix}@example.com`]);
    expect(report?.data.current?.mentionRate).toBeCloseTo(0.32);
    expect(report?.data.previous?.score).toBeCloseTo(18);
    expect(report?.data.fixes).toEqual(["Published FAQ page"]);
    expect(report?.actions.length).toBeGreaterThan(0);

    await markMonthlySent(db, id);
    expect((await loadMonthlyReport(db, id))?.status).toBe("sent");
  });

  it("turns a paying lead into a client once, with prompts and Stripe linked", async () => {
    const { createClientFromLead, createTrackingRun } = await import("@/lib/clients/onboard");
    const db = createClient(url, key, { auth: { persistSession: false } });
    const biz = await db.from("business").insert({ name: `Paying Clinic ${suffix}`, town: "York" }).select("id").single();
    const lead = await db.from("lead").insert({ business_id: biz.data!.id, email: `p-${suffix}@example.com` }).select("id").single();
    const leadId = lead.data!.id as string;

    const first = await createClientFromLead(db, { leadId, plan: "growth", stripeCustomerId: `cus_${suffix}` });
    expect(first.created).toBe(true);
    expect(first.email).toBe(`p-${suffix}@example.com`);
    const again = await createClientFromLead(db, { leadId, plan: "growth", stripeCustomerId: `cus_${suffix}` });
    expect(again).toEqual({ ...first, created: false });

    const client = await db.from("client").select("plan, status, stripe_customer_id").eq("id", first.clientId).single();
    expect(client.data).toEqual({ plan: "growth", status: "active", stripe_customer_id: `cus_${suffix}` });
    const prompts = await db.from("prompt").select("template_text").eq("client_id", first.clientId);
    expect(prompts.data!.length).toBeGreaterThan(0);
    expect(prompts.data!.every((p) => p.template_text.includes("York"))).toBe(true);
    expect((await db.from("lead").select("status").eq("id", leadId).single()).data?.status).toBe("won");

    const runId = await createTrackingRun(db, biz.data!.id);
    expect((await db.from("run").select("type").eq("id", runId).single()).data?.type).toBe("baseline");
  });

  it("rate limits per IP and kind", async () => {
    const { underLimit } = await import("@/lib/db/rate-limit");
    const db = createClient(url, key, { auth: { persistSession: false } });
    const ip = `rl-${suffix}`;
    expect(await underLimit(db, ip, "places", 2, 60_000)).toBe(true);
    expect(await underLimit(db, ip, "places", 2, 60_000)).toBe(true);
    expect(await underLimit(db, ip, "places", 2, 60_000)).toBe(false);
    expect(await underLimit(db, ip, "other", 2, 60_000)).toBe(true);
  });

  it("purges and erases through the SQL functions", async () => {
    const db = createClient(url, key, { auth: { persistSession: false } });
    const purge = await db.rpc("purge_expired_data");
    expect(purge.error).toBeNull();
    const biz = await db.from("business").insert({ name: `Erase Clinic ${suffix}`, town: "Hull" }).select("id").single();
    const lead = await db.from("lead").insert({ business_id: biz.data!.id, email: `e-${suffix}@example.com` }).select("id").single();
    const erased = await db.rpc("erase_lead", { target_lead: lead.data!.id });
    expect(erased.error).toBeNull();
    expect(erased.data).toBe(true);
    expect((await db.from("business").select("id").eq("id", biz.data!.id)).data).toEqual([]);
  });
});
