import { describe, expect, it } from "vitest";
import { buildDigest, digestEmail, digestWarnings, ukYesterday } from "@/lib/ops/digest";

describe("daily digest", () => {
  it("counts runs and spend, and flags problems in the subject", () => {
    const d = buildDigest(
      "2026-12-05",
      [
        { type: "free_check", status: "completed", api_cost_pence: 3000 },
        { type: "free_check", status: "failed", api_cost_pence: 1200 },
        { type: "weekly", status: "partial", api_cost_pence: 150 },
        { type: "weekly", status: "running", api_cost_pence: 0 },
      ],
      2,
      5000,
    );
    expect(d).toMatchObject({ freeChecks: 2, trackingRuns: 2, failed: 1, partial: 1, stuck: 1, freeCheckSpendPence: 4200, totalSpendPence: 4350 });
    expect(digestWarnings(d)).toEqual(["1 failed run", "1 run still not finished", "free-check spend at 84% of the daily cap"]);
    const mail = digestEmail(d, "https://x/admin");
    expect(mail.subject).toBe("Daily summary 2026-12-05: 1 failed run, 1 run still not finished, free-check spend at 84% of the daily cap");
    expect(mail.text).toContain("£42.00 of £50.00 cap");
  });

  it("says all fine on a quiet day", () => {
    expect(digestEmail(buildDigest("2026-12-05", [], 0, 5000), "u").subject).toBe("Daily summary 2026-12-05: all fine");
  });

  it("finds yesterday in UK time, in winter and summer", () => {
    expect(ukYesterday(new Date("2026-12-06T07:00:00Z"))).toEqual({ day: "2026-12-05", start: new Date("2026-12-05T00:00:00Z"), end: new Date("2026-12-06T00:00:00Z") });
    expect(ukYesterday(new Date("2026-07-02T06:00:00Z"))).toEqual({ day: "2026-07-01", start: new Date("2026-06-30T23:00:00Z"), end: new Date("2026-07-01T23:00:00Z") });
  });
});
