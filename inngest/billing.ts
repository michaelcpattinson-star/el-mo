import { clientStatusFor, planForPrice } from "@/lib/billing/stripe";
import { stripe } from "@/lib/billing/client";
import { createClientFromLead, createTrackingRun, inviteClientLogin } from "@/lib/clients/onboard";
import { serviceDb } from "@/lib/db/service";
import { sendEmail } from "@/lib/email/resend";
import { env } from "@/lib/env";
import { escapeHtml } from "@/lib/html";
import { track } from "@/lib/analytics-server";
import { inngest } from "./client";
import { RUN_REQUESTED } from "./run-execute";

export const CHECKOUT_COMPLETED = "billing/checkout.completed";
export const SUBSCRIPTION_CHANGED = "billing/subscription.changed";

async function tellAdmin(subject: string, body: string) {
  const e = env();
  if (!e.ADMIN_EMAIL) {
    console.warn(JSON.stringify({ msg: "admin notice (no ADMIN_EMAIL)", subject, body }));
    return;
  }
  await sendEmail({ apiKey: e.RESEND_API_KEY, from: e.EMAIL_FROM }, { to: e.ADMIN_EMAIL, subject, text: body, html: `<p>${escapeHtml(body)}</p>` });
}

/** A lead paid: create the client, invite their login, start the baseline run, tell the admin. */
export const checkoutCompleted = inngest.createFunction(
  { id: "billing-checkout-completed", triggers: [{ event: CHECKOUT_COMPLETED }], retries: 5 },
  async ({ event, step }) => {
    const { leadId, customerId, subscriptionId, email } = event.data as {
      leadId: string | null; customerId: string | null; subscriptionId: string | null; email: string | null;
    };
    if (!leadId) {
      await step.run("notify-unknown", () =>
        tellAdmin("Payment without a lead", `Stripe customer ${customerId ?? "unknown"} (${email ?? "no email"}) paid without a lead reference. Convert them by hand in the admin panel.`),
      );
      return { skipped: "no lead id" };
    }

    const plan = await step.run("plan", async () => {
      const s = stripe();
      if (!s || !subscriptionId) return "starter" as const;
      const sub = await s.subscriptions.retrieve(subscriptionId);
      const e = env();
      return planForPrice(sub.items.data[0]?.price.id, { starter: e.STRIPE_PRICE_STARTER, growth: e.STRIPE_PRICE_GROWTH }) ?? "starter";
    });

    const client = await step.run("create-client", () => createClientFromLead(serviceDb(), { leadId, plan, stripeCustomerId: customerId, source: "stripe" }));
    await step.run("invite", () => inviteClientLogin(serviceDb(), client.clientId, email ?? client.email, env().APP_URL));

    if (client.created) {
      const runId = await step.run("baseline-run", async () => {
        const db = serviceDb();
        const c = await db.from("client").select("business_id").eq("id", client.clientId).single();
        if (c.error) throw new Error(c.error.message);
        return createTrackingRun(db, c.data.business_id as string);
      });
      await step.sendEvent("queue-baseline", { name: RUN_REQUESTED, data: { runId } });
    }
    await step.run("notify-admin", () =>
      tellAdmin("New client signed up", `A lead paid for the ${plan} plan. ${client.created ? "Client created, login invited and baseline run started." : "They were already a client; Stripe is now linked."} ${env().APP_URL}/admin/clients/${client.clientId}`),
    );
    return { clientId: client.clientId, created: client.created };
  },
);

/** Subscription changed or ended: pause, restart or cancel tracking to match. */
export const subscriptionChanged = inngest.createFunction(
  { id: "billing-subscription-changed", triggers: [{ event: SUBSCRIPTION_CHANGED }], retries: 5 },
  async ({ event, step }) => {
    const { customerId, status, priceId } = event.data as { customerId: string; status: string; priceId: string | null };
    const next = clientStatusFor(status);
    if (!next) return { skipped: `status ${status}` };
    return step.run("update-client", async () => {
      const e = env();
      const plan = planForPrice(priceId, { starter: e.STRIPE_PRICE_STARTER, growth: e.STRIPE_PRICE_GROWTH });
      const res = await serviceDb()
        .from("client")
        .update(plan ? { status: next, plan } : { status: next })
        .eq("stripe_customer_id", customerId)
        .select("id");
      if (res.error) throw new Error(res.error.message);
      if (!res.data?.length) return { skipped: "no client for this customer yet" };
      if (next === "cancelled") {
        for (const c of res.data) await track("client_cancelled", c.id as string, { source: "stripe" });
      }
      if (next === "cancelled") await tellAdmin("Client cancelled", `Stripe customer ${customerId} cancelled. Tracking has stopped.`);
      return { status: next };
    });
  },
);
