import { describe, expect, it } from "vitest";
import { canBuyFullCheck, fullCheckSessionParams, paidFullCheck } from "@/lib/billing/full-check";
import { buildCheckResult } from "@/lib/checks/result";

describe("full check purchase", () => {
  it("can only be bought from a finished general free check", () => {
    expect(canBuyFullCheck({ type: "free_check", status: "completed", questions: [{}] })).toBe(true);
    expect(canBuyFullCheck({ type: "free_check", status: "partial", questions: [{}] })).toBe(true);
    expect(canBuyFullCheck({ type: "free_check", status: "running", questions: [{}] })).toBe(false);
    expect(canBuyFullCheck({ type: "free_check", status: "completed", questions: null })).toBe(false); // clinic check
    expect(canBuyFullCheck({ type: "full_check", status: "completed", questions: [{}] })).toBe(false);
  });

  it("asks Stripe for one payment in pounds, tagged with the purchase", () => {
    const p = fullCheckSessionParams({ purchaseId: "pur-1", freeRunId: "run-1", businessName: "Copper Pot", pricePence: 5000, appUrl: "https://getgrilled.co.uk" });
    expect(p.mode).toBe("payment");
    expect(p.line_items?.[0]?.price_data).toMatchObject({ currency: "gbp", unit_amount: 5000 });
    expect(p.metadata).toEqual({ purchaseId: "pur-1", product: "full_check" });
    expect(p.success_url).toBe("https://getgrilled.co.uk/full/pur-1");
    expect(p.cancel_url).toBe("https://getgrilled.co.uk/results/run-1");
  });

  it("reads a paid session and ignores anything else", () => {
    const base = { mode: "payment" as const, payment_status: "paid" as const, metadata: { product: "full_check", purchaseId: "pur-1" }, customer_details: { email: " Jo@Shop.co.uk " }, payment_intent: "pi_1" };
    expect(paidFullCheck(base as never)).toEqual({ purchaseId: "pur-1", email: "jo@shop.co.uk", paymentId: "pi_1" });
    expect(paidFullCheck({ ...base, payment_status: "unpaid" } as never)).toBeNull();
    expect(paidFullCheck({ ...base, metadata: {} } as never)).toBeNull();
    expect(paidFullCheck({ ...base, mode: "subscription" } as never)).toBeNull();
  });
});

describe("full check results", () => {
  it("shows each assistant's answer per question", () => {
    const answers = (["openai", "gemini"] as const).map((engine, i) => ({
      engine,
      promptText: "Best coffee in Olney?",
      status: "ok" as const,
      rawText: "…",
      mentions: i === 0 ? [{ entityName: "Copper Pot", position: 2, isTarget: true }, { entityName: "Bean There", position: 1, isTarget: false }] : [{ entityName: "Bean There", position: 1, isTarget: false }],
    }));
    const r = buildCheckResult({
      runId: "r",
      status: "completed",
      business: { name: "Copper Pot", town: "Olney" },
      promptsPerEngine: 1,
      answers,
      engines: ["openai", "gemini"],
      kind: "local",
      questions: [{ text: "Best coffee in Olney?", own: false }],
      paid: true,
    });
    expect(r.paid).toBe(true);
    expect(r.questions[0]!.byEngine.openai).toEqual({ status: "ok", position: 2, others: ["Bean There"] });
    expect(r.questions[0]!.byEngine.gemini).toEqual({ status: "ok", position: null, others: ["Bean There"] });
    expect(r.byEngine.openai?.mentionedIn).toBe(1);
    expect(r.byEngine.gemini?.mentionedIn).toBe(0);
  });
});
