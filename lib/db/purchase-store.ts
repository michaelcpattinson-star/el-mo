import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { EngineId } from "@/lib/engines/types";
import { must } from "./service";

const FreeRun = z.object({
  id: z.string(),
  type: z.string(),
  status: z.string(),
  business_id: z.string(),
  questions: z.array(z.unknown()).nullable(),
  check_profile: z.unknown().nullable(),
  check_key: z.string().nullable(),
  business: z.object({ name: z.string() }),
});

const Purchase = z.object({
  id: z.string(),
  status: z.enum(["pending", "paid", "refunded"]),
  free_run_id: z.string().nullable(),
  business_id: z.string(),
  stripe_session_id: z.string().nullable(),
  email: z.string().nullable(),
  paid_run_id: z.string().nullable(),
});
export type PurchaseRow = z.infer<typeof Purchase>;

const PURCHASE_COLS = "id, status, free_run_id, business_id, stripe_session_id, email, paid_run_id";

export async function loadFreeRun(db: SupabaseClient, runId: string) {
  const row = must(
    await db.from("run").select("id, type, status, business_id, questions, check_profile, check_key, business:business_id (name)").eq("id", runId).maybeSingle(),
    "load free run",
  );
  return row ? FreeRun.parse(row) : null;
}

export async function createPurchase(db: SupabaseClient, input: { freeRunId: string; businessId: string; amountPence: number }): Promise<string> {
  const row = must(
    await db.from("purchase").insert({ free_run_id: input.freeRunId, business_id: input.businessId, amount_pence: input.amountPence }).select("id").single(),
    "create purchase",
  );
  return (row as { id: string }).id;
}

export async function setPurchaseSession(db: SupabaseClient, purchaseId: string, sessionId: string) {
  must(await db.from("purchase").update({ stripe_session_id: sessionId }).eq("id", purchaseId), "save session");
}

export async function loadPurchase(db: SupabaseClient, purchaseId: string): Promise<PurchaseRow | null> {
  const row = must(await db.from("purchase").select(PURCHASE_COLS).eq("id", purchaseId).maybeSingle(), "load purchase");
  return row ? Purchase.parse(row) : null;
}

/** Mark paid once. A second call (webhook redelivered, success page) changes nothing. */
export async function markPurchasePaid(db: SupabaseClient, input: { purchaseId: string; email: string | null; paymentId: string | null }) {
  must(
    await db
      .from("purchase")
      .update({ status: "paid", email: input.email, stripe_payment_id: input.paymentId, paid_at: new Date().toISOString() })
      .eq("id", input.purchaseId)
      .eq("status", "pending"),
    "mark paid",
  );
}

/**
 * Create the paid run from the free check it was bought from: same business, questions and place,
 * every assistant. Linked to the purchase only if it has no run yet, so a retry can't start two.
 */
export async function createFullCheckRun(db: SupabaseClient, purchase: PurchaseRow, engines: EngineId[]): Promise<string> {
  if (purchase.paid_run_id) return purchase.paid_run_id;
  if (!purchase.free_run_id) throw new Error("purchase has no free check to build on");
  const free = await loadFreeRun(db, purchase.free_run_id);
  if (!free) throw new Error("free check not found");
  const run = must(
    await db
      .from("run")
      .insert({ business_id: free.business_id, type: "full_check", questions: free.questions, engines, check_profile: free.check_profile })
      .select("id")
      .single(),
    "create full check run",
  ) as { id: string };
  const linked = must(
    await db.from("purchase").update({ paid_run_id: run.id }).eq("id", purchase.id).is("paid_run_id", null).select("paid_run_id"),
    "link run",
  ) as { paid_run_id: string }[];
  if (linked.length > 0) return run.id;
  // Someone else linked a run first: drop ours and use theirs.
  must(await db.from("run").delete().eq("id", run.id), "drop duplicate run");
  const again = await loadPurchase(db, purchase.id);
  return again!.paid_run_id!;
}

/** A signed-in buyer's paid reports, newest first. */
export async function purchasesForEmail(db: SupabaseClient, email: string) {
  const rows = must(
    await db
      .from("purchase")
      .select("id, paid_at, paid_run_id, amount_pence, business:business_id (name)")
      .eq("status", "paid")
      .eq("email", email.trim().toLowerCase())
      .order("paid_at", { ascending: false }),
    "load purchases",
  );
  return z
    .array(z.object({ id: z.string(), paid_at: z.string().nullable(), paid_run_id: z.string().nullable(), amount_pence: z.number(), business: z.object({ name: z.string() }) }))
    .parse(rows ?? []);
}
