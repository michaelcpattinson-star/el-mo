import Stripe from "stripe";
import { env } from "@/lib/env";
import { inngest } from "@/inngest/client";
import { CHECKOUT_COMPLETED, SUBSCRIPTION_CHANGED } from "@/inngest/billing";

/**
 * Stripe webhook. Verifies the signature, then hands work to Inngest so it is retried on failure.
 * The Stripe event id is the Inngest event id, so a redelivered webhook is only processed once.
 */
export async function POST(request: Request) {
  const e = env();
  if (!e.STRIPE_WEBHOOK_SECRET || !e.STRIPE_SECRET_KEY) return new Response("Stripe is not configured", { status: 503 });
  const signature = request.headers.get("stripe-signature");
  if (!signature) return new Response("Missing signature", { status: 400 });

  let event: Stripe.Event;
  try {
    event = new Stripe(e.STRIPE_SECRET_KEY).webhooks.constructEvent(await request.text(), signature, e.STRIPE_WEBHOOK_SECRET);
  } catch {
    return new Response("Bad signature", { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const s = event.data.object;
      if (s.mode !== "subscription") break;
      await inngest.send({
        id: event.id,
        name: CHECKOUT_COMPLETED,
        data: {
          leadId: s.client_reference_id,
          customerId: typeof s.customer === "string" ? s.customer : (s.customer?.id ?? null),
          subscriptionId: typeof s.subscription === "string" ? s.subscription : (s.subscription?.id ?? null),
          email: s.customer_details?.email ?? null,
        },
      });
      break;
    }
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const sub = event.data.object;
      await inngest.send({
        id: event.id,
        name: SUBSCRIPTION_CHANGED,
        data: {
          customerId: typeof sub.customer === "string" ? sub.customer : sub.customer.id,
          status: event.type === "customer.subscription.deleted" ? "canceled" : sub.status,
          priceId: sub.items.data[0]?.price.id ?? null,
        },
      });
      break;
    }
  }
  return Response.json({ received: true });
}
