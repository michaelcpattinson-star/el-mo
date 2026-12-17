/**
 * The paid full check against a real local Supabase: a finished free check is bought, the paid run
 * is created once (however often the payment is confirmed), asked on every assistant, and shown to
 * the buyer. Skipped unless SUPABASE_INTEGRATION=1.
 */
import { createClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const enabled = process.env.SUPABASE_INTEGRATION === "1";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

describe.skipIf(!enabled)("full check purchase", async () => {
  if (!enabled) return;
  const { createCheckStore, loadCheckRun } = await import("@/lib/db/check-store");
  const { createRunRepo } = await import("@/lib/db/run-repo");
  const store = await import("@/lib/db/purchase-store");
  const { buildCheckResult } = await import("@/lib/checks/result");
  const { canBuyFullCheck } = await import("@/lib/billing/full-check");
  const { askAndAnalyse, buildTasks, finalise } = await import("@/lib/runs/execute");
  const { createMockAdapter } = await import("@/lib/engines/mock");
  const { createHeuristicExtractor } = await import("@/lib/analysis/extract");
  const suffix = Math.random().toString(36).slice(2, 8);
  const engineIds = ["openai", "gemini", "perplexity", "claude"] as const;

  async function runToEnd(db: import("@supabase/supabase-js").SupabaseClient, runId: string, businessId: string) {
    const repo = createRunRepo(db);
    const loaded = (await repo.loadRun(runId))!;
    await repo.markRunning(runId);
    const engines = Object.fromEntries((loaded.engines ?? engineIds).map((e) => [e, createMockAdapter(e)]));
    const tasks = buildTasks(loaded.prompts, loaded.engines ?? [...engineIds]);
    const records = [];
    for (const task of tasks) {
      const r = await askAndAnalyse(task, loaded.location, { engines, extractor: createHeuristicExtractor(), target: { name: loaded.business.name, town: loaded.business.town, website: null }, mock: true });
      await repo.saveAnswer({ ...r, runId, targetBusinessId: businessId });
      records.push(r);
    }
    await repo.finishRun(runId, finalise(records, tasks.length));
    return tasks.length;
  }

  it("buys, runs and shows a full check", async () => {
    const db = createClient(url, key, { auth: { persistSession: false } });
    const checks = createCheckStore(db);
    const questions = [
      { text: "What's the best coffee shop in Olney?", own: false },
      { text: "Where can I get a flat white near Olney?", own: false },
      { text: "Is there a dog friendly cafe in Olney?", own: true },
    ];
    const businessId = await checks.upsertBusiness(
      { placeId: `web:copper-${suffix}:olney`, name: "Copper Pot", address: "", town: "Olney", postcode: null, website: null, phone: null, rating: null, reviewCount: null, lat: null, lng: null },
      "local",
    );
    const freeRunId = await checks.createFreeCheckRun(businessId, {
      questions,
      engines: ["gemini"],
      profile: { kind: "local", market: "GB", category: "coffee shop", unique: null },
      key: `k-${suffix}`,
    });
    expect(canBuyFullCheck((await store.loadFreeRun(db, freeRunId))!)).toBe(false); // not finished yet
    expect(await runToEnd(db, freeRunId, businessId)).toBe(3);
    const free = (await store.loadFreeRun(db, freeRunId))!;
    expect(canBuyFullCheck(free)).toBe(true);

    const purchaseId = await store.createPurchase(db, { freeRunId, businessId, amountPence: 5000 });
    await store.setPurchaseSession(db, purchaseId, `cs_test_${suffix}`);
    const email = `buyer-${suffix}@example.com`;
    await store.markPurchasePaid(db, { purchaseId, email, paymentId: "pi_1" });
    await store.markPurchasePaid(db, { purchaseId, email: "late@example.com", paymentId: "pi_2" }); // redelivered: no change

    const purchase = (await store.loadPurchase(db, purchaseId))!;
    expect(purchase).toMatchObject({ status: "paid", email });
    // Webhook and success page both confirm it: still one run.
    const [a, b] = await Promise.all([store.createFullCheckRun(db, purchase, [...engineIds]), store.createFullCheckRun(db, purchase, [...engineIds])]);
    expect(a).toBe(b);
    expect(await store.createFullCheckRun(db, (await store.loadPurchase(db, purchaseId))!, [...engineIds])).toBe(a);
    const runs = await db.from("run").select("id").eq("business_id", businessId).eq("type", "full_check");
    expect(runs.data).toHaveLength(1);

    expect(await runToEnd(db, a, businessId)).toBe(12); // 3 questions x 4 assistants
    const view = await loadCheckRun(db, a);
    const result = buildCheckResult(view!);
    expect(result.paid).toBe(true);
    expect(result.kind).toBe("local");
    expect(Object.keys(result.progress)).toEqual([...engineIds]);
    expect(Object.keys(result.questions[0]!.byEngine).sort()).toEqual([...engineIds].sort());
    expect(result.summary?.answersOk).toBe(8); // own question kept out of the score

    // The buyer's login: made once, a second time is "already exists", which the job ignores.
    const first = await db.auth.admin.createUser({ email, email_confirm: true });
    expect(first.error).toBeNull();
    const second = await db.auth.admin.createUser({ email, email_confirm: true });
    expect(`${second.error?.code ?? ""} ${second.error?.message}`).toMatch(/already|exists|registered/i);

    const mine = await store.purchasesForEmail(db, email.toUpperCase());
    expect(mine).toEqual([expect.objectContaining({ id: purchaseId, paid_run_id: a, business: { name: "Copper Pot" } })]);
  });
});
