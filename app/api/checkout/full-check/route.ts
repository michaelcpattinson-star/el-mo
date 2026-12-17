import { z } from "zod";
import { track } from "@/lib/analytics-server";
import { stripe } from "@/lib/billing/client";
import { canBuyFullCheck, fullCheckSessionParams } from "@/lib/billing/full-check";
import { createPurchase, loadFreeRun, setPurchaseSession } from "@/lib/db/purchase-store";
import { serviceDb } from "@/lib/db/service";
import { env } from "@/lib/env";

const Body = z.object({ runId: z.uuid() });

/** Start Stripe Checkout for the full check, from a finished free check. Returns the Checkout page to send the buyer to. */
export async function POST(request: Request) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "We couldn't find this check." }, { status: 400 });
  const s = stripe();
  if (!s) return Response.json({ error: "Payments aren't switched on yet. Please email us instead." }, { status: 503 });

  const db = serviceDb();
  const free = await loadFreeRun(db, parsed.data.runId);
  if (!free || !canBuyFullCheck(free)) return Response.json({ error: "This check can't be upgraded." }, { status: 400 });

  const e = env();
  const purchaseId = await createPurchase(db, { freeRunId: free.id, businessId: free.business_id, amountPence: e.FULL_CHECK_PRICE_PENCE });
  let session;
  try {
    session = await s.checkout.sessions.create(
      fullCheckSessionParams({ purchaseId, freeRunId: free.id, businessName: free.business.name, pricePence: e.FULL_CHECK_PRICE_PENCE, appUrl: e.APP_URL }),
    );
  } catch (err) {
    console.error(JSON.stringify({ msg: "stripe checkout failed", purchaseId, err: err instanceof Error ? err.message : String(err) }));
    return Response.json({ error: "We couldn't open the payment page just now. Please try again in a minute." }, { status: 502 });
  }
  await setPurchaseSession(db, purchaseId, session.id);
  await track("checkout_started", free.id, { product: "full_check", amount_pence: e.FULL_CHECK_PRICE_PENCE });
  return Response.json({ url: session.url });
}
