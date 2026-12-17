import Stripe from "stripe";
import { beforeEach, describe, expect, it, vi } from "vitest";

const send = vi.fn();
vi.mock("@/inngest/client", () => ({ inngest: { send: (...a: unknown[]) => send(...a), createFunction: vi.fn() } }));
vi.mock("server-only", () => ({}));

const SECRET = "whsec_test_secret";
Object.assign(process.env, { MOCK_ENGINES: "1", NEXT_PUBLIC_SUPABASE_URL: "http://localhost:54321", NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon", SUPABASE_SERVICE_ROLE_KEY: "service" });
process.env.STRIPE_SECRET_KEY = "sk_test_x";
process.env.STRIPE_WEBHOOK_SECRET = SECRET;

const { POST } = await import("@/app/api/stripe/webhook/route");
const stripe = new Stripe("sk_test_x");

function signed(event: object, secret = SECRET) {
  const payload = JSON.stringify(event);
  const header = stripe.webhooks.generateTestHeaderString({ payload, secret });
  return new Request("http://localhost/api/stripe/webhook", { method: "POST", body: payload, headers: { "stripe-signature": header } });
}

describe("Stripe webhook", () => {
  beforeEach(() => send.mockReset());

  it("rejects a bad signature", async () => {
    const res = await POST(signed({ id: "evt_1", type: "checkout.session.completed", data: { object: {} } }, "whsec_wrong"));
    expect(res.status).toBe(400);
    expect(send).not.toHaveBeenCalled();
  });

  it("queues a completed subscription checkout with the lead id", async () => {
    const res = await POST(
      signed({
        id: "evt_2",
        type: "checkout.session.completed",
        data: { object: { mode: "subscription", client_reference_id: "lead-1", customer: "cus_1", subscription: "sub_1", customer_details: { email: "raj@clinic.co.uk" } } },
      }),
    );
    expect(res.status).toBe(200);
    expect(send).toHaveBeenCalledWith({
      id: "evt_2",
      name: "billing/checkout.completed",
      data: { leadId: "lead-1", customerId: "cus_1", subscriptionId: "sub_1", email: "raj@clinic.co.uk" },
    });
  });

  it("queues cancellations as canceled", async () => {
    await POST(signed({ id: "evt_3", type: "customer.subscription.deleted", data: { object: { customer: "cus_1", status: "active", items: { data: [{ price: { id: "price_s" } }] } } } }));
    expect(send).toHaveBeenCalledWith({ id: "evt_3", name: "billing/subscription.changed", data: { customerId: "cus_1", status: "canceled", priceId: "price_s" } });
  });

  it("ignores one-off payments", async () => {
    await POST(signed({ id: "evt_4", type: "checkout.session.completed", data: { object: { mode: "payment" } } }));
    expect(send).not.toHaveBeenCalled();
  });

  it("queues a paid full check under its purchase id", async () => {
    const res = await POST(
      signed({
        id: "evt_5",
        type: "checkout.session.completed",
        data: { object: { mode: "payment", payment_status: "paid", metadata: { product: "full_check", purchaseId: "pur-1" }, customer_details: { email: "jo@shop.co.uk" }, payment_intent: "pi_1" } },
      }),
    );
    expect(res.status).toBe(200);
    expect(send).toHaveBeenCalledWith({
      id: "full-check-paid-pur-1",
      name: "billing/full-check.paid",
      data: { purchaseId: "pur-1", email: "jo@shop.co.uk", paymentId: "pi_1" },
    });
  });

  it("waits for a full check paid by a slower method to clear", async () => {
    const object = { mode: "payment", payment_status: "unpaid", metadata: { product: "full_check", purchaseId: "pur-2" }, customer_details: { email: "jo@shop.co.uk" }, payment_intent: "pi_2" };
    await POST(signed({ id: "evt_6", type: "checkout.session.completed", data: { object } }));
    expect(send).not.toHaveBeenCalled();
    await POST(signed({ id: "evt_7", type: "checkout.session.async_payment_succeeded", data: { object: { ...object, payment_status: "paid" } } }));
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ id: "full-check-paid-pur-2" }));
  });
});
