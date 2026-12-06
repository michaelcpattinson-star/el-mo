import { describe, expect, it } from "vitest";
import { clientStatusFor, paymentLinkFor, planForPrice } from "@/lib/billing/stripe";

describe("billing helpers", () => {
  it("maps prices to plans", () => {
    const prices = { starter: "price_s", growth: "price_g" };
    expect(planForPrice("price_s", prices)).toBe("starter");
    expect(planForPrice("price_g", prices)).toBe("growth");
    expect(planForPrice("price_other", prices)).toBeNull();
    expect(planForPrice(undefined, prices)).toBeNull();
    expect(planForPrice(undefined, {})).toBeNull();
  });
  it("maps subscription status to client status", () => {
    expect(clientStatusFor("active")).toBe("active");
    expect(clientStatusFor("past_due")).toBe("paused");
    expect(clientStatusFor("canceled")).toBe("cancelled");
    expect(clientStatusFor("incomplete")).toBeNull();
  });
  it("adds the lead id and email to the payment link", () => {
    const url = new URL(paymentLinkFor("https://buy.stripe.com/test_abc", { id: "0f0e-11", email: "raj+1@clinic.co.uk" }));
    expect(url.searchParams.get("client_reference_id")).toBe("0f0e-11");
    expect(url.searchParams.get("prefilled_email")).toBe("raj+1@clinic.co.uk");
  });
});
