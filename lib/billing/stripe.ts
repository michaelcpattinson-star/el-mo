import type { Plan } from "@/lib/clients/onboard";

type ClientStatus = "active" | "paused" | "cancelled";

/** Our plan for a Stripe price id, or null if the price isn't one of ours. */
export function planForPrice(priceId: string | null | undefined, prices: { starter?: string; growth?: string }): Plan | null {
  if (!priceId) return null;
  if (priceId === prices.starter) return "starter";
  if (priceId === prices.growth) return "growth";
  return null;
}

/** Client status from a Stripe subscription status. Unpaid or paused stops tracking; it restarts when paid. */
export function clientStatusFor(subscriptionStatus: string): ClientStatus | null {
  switch (subscriptionStatus) {
    case "active":
    case "trialing":
      return "active";
    case "past_due":
    case "unpaid":
    case "paused":
      return "paused";
    case "canceled":
    case "incomplete_expired":
      return "cancelled";
    default:
      return null; // incomplete: wait for the next event
  }
}

/** The plan's Payment Link with the lead id and email filled in, so the webhook knows who paid. */
export function paymentLinkFor(base: string, lead: { id: string; email: string }): string {
  const url = new URL(base);
  url.searchParams.set("client_reference_id", lead.id);
  url.searchParams.set("prefilled_email", lead.email);
  return url.toString();
}
