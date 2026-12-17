import { z } from "zod";
import { inngest } from "@/inngest/client";
import { stripe } from "@/lib/billing/client";
import { FULL_CHECK_PAID, fullCheckPaidEventId, paidFullCheck } from "@/lib/billing/full-check";
import { loadPurchase } from "@/lib/db/purchase-store";
import { serviceDb } from "@/lib/db/service";

/**
 * Where a purchase is up to, for the page Stripe sends the buyer back to. While the webhook hasn't
 * arrived yet, ask Stripe directly so the buyer isn't kept waiting; both queue the same event once.
 */
export async function GET(_request: Request, ctx: { params: Promise<{ purchaseId: string }> }) {
  const { purchaseId } = await ctx.params;
  if (!z.uuid().safeParse(purchaseId).success) return Response.json({ error: "Not found" }, { status: 404 });
  const purchase = await loadPurchase(serviceDb(), purchaseId);
  if (!purchase) return Response.json({ error: "Not found" }, { status: 404 });

  let status: "pending" | "paid" | "refunded" | "unpaid" = purchase.status;
  if (purchase.status === "pending" && purchase.stripe_session_id) {
    const s = stripe();
    // If Stripe can't be reached, report pending and let the webhook (or the next poll) catch up.
    const session = s ? await s.checkout.sessions.retrieve(purchase.stripe_session_id).catch(() => null) : null;
    const paid = session ? paidFullCheck(session) : null;
    if (paid && paid.purchaseId === purchase.id) {
      await inngest.send({ id: fullCheckPaidEventId(purchase.id), name: FULL_CHECK_PAID, data: paid });
      status = "paid";
    } else if (session?.status === "expired") {
      status = "unpaid";
    }
  }
  return Response.json(
    { status, runId: purchase.paid_run_id, freeRunId: purchase.free_run_id },
    { headers: { "Cache-Control": "no-store" } },
  );
}
