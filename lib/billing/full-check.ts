import type Stripe from "stripe";

/**
 * The paid full check ("How you compare", £50): the free check's questions asked on every assistant.
 * Bought with Stripe Checkout from the free check's results. Pure helpers, so they are unit tested.
 */

export const FULL_CHECK = "full_check";

/** Inngest event: a full check was paid for. */
export const FULL_CHECK_PAID = "billing/full-check.paid";

/** Inngest event id for a confirmed payment. The webhook and the success page both send it; Inngest keeps one. */
export const fullCheckPaidEventId = (purchaseId: string) => `full-check-paid-${purchaseId}`;

/** A free check can be upgraded once it has finished and was asked with its own questions (any business, not clinics). */
export function canBuyFullCheck(run: { type: string; status: string; questions: unknown[] | null }): boolean {
  return run.type === "free_check" && (run.status === "completed" || run.status === "partial") && (run.questions?.length ?? 0) > 0;
}

/** What we ask Stripe Checkout for: one payment, in pounds, with our purchase id so the webhook knows what was paid for. */
export function fullCheckSessionParams(input: {
  purchaseId: string;
  freeRunId: string;
  businessName: string;
  pricePence: number;
  appUrl: string;
}): Stripe.Checkout.SessionCreateParams {
  const metadata = { purchaseId: input.purchaseId, product: FULL_CHECK };
  return {
    mode: "payment",
    client_reference_id: input.purchaseId,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "gbp",
          unit_amount: input.pricePence,
          product_data: {
            name: `Full AI comparison: ${input.businessName}`.slice(0, 250),
            description: "Your questions asked on every AI assistant, with who gets named instead of you.",
          },
        },
      },
    ],
    metadata,
    payment_intent_data: { metadata },
    success_url: `${input.appUrl}/full/${input.purchaseId}`,
    cancel_url: `${input.appUrl}/results/${input.freeRunId}`,
  };
}

/** What a paid Checkout session tells us. Null when the session isn't a paid full check. */
export function paidFullCheck(session: Pick<Stripe.Checkout.Session, "mode" | "payment_status" | "metadata" | "customer_details" | "payment_intent">) {
  if (session.mode !== "payment" || session.metadata?.product !== FULL_CHECK || !session.metadata.purchaseId) return null;
  if (session.payment_status !== "paid") return null;
  const pi = session.payment_intent;
  return {
    purchaseId: session.metadata.purchaseId,
    email: session.customer_details?.email?.trim().toLowerCase() ?? null,
    paymentId: typeof pi === "string" ? pi : (pi?.id ?? null),
  };
}
export type PaidFullCheck = NonNullable<ReturnType<typeof paidFullCheck>>;
