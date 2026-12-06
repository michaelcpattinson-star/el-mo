import { describe, expect, it } from "vitest";
import type { TrendPoint } from "@/lib/dashboard";
import { buildMonthlyData, monthRange, monthlyEmail, previousMonth, suggestActions } from "@/lib/monthly/report";

const pt = (at: string, rate: number, score: number): TrendPoint => ({ runId: at, at, mentionRate: rate, score, answersOk: 75, modelChanged: false });

describe("months", () => {
  it("finds the previous UK month, including across the year", () => {
    expect(previousMonth(new Date("2026-12-01T06:00:00Z"))).toBe("2026-11-01");
    expect(previousMonth(new Date("2027-01-01T05:00:00Z"))).toBe("2026-12-01");
    // 23:30 UTC on 31 Mar is already 1 Apr in UK summer time
    expect(previousMonth(new Date("2027-03-31T23:30:00Z"))).toBe("2027-03-01");
  });
  it("gives a half-open range", () => {
    expect(monthRange("2026-12-01")).toEqual({ start: "2026-12-01", end: "2027-01-01" });
  });
});

describe("buildMonthlyData", () => {
  const trend = [pt("2026-10-26T04:00:00Z", 0.2, 18), pt("2026-11-02T04:00:00Z", 0.22, 20), pt("2026-11-30T04:00:00Z", 0.31, 27), pt("2026-12-07T04:00:00Z", 0.4, 33)];
  it("compares the month's last run with the last run before it", () => {
    const d = buildMonthlyData({
      businessName: "Smile Dental",
      month: "2026-11-01",
      trend,
      fixes: [{ title: "Added schema", done_at: "2026-11-10T10:00:00Z" }, { title: "Old fix", done_at: "2026-10-01T10:00:00Z" }],
    });
    expect(d.monthLabel).toBe("November 2026");
    expect(d.current).toEqual({ score: 27, mentionRate: 0.31, answersOk: 75 });
    expect(d.previous).toEqual({ score: 18, mentionRate: 0.2 });
    expect(d.runs).toBe(2);
    expect(d.fixes).toEqual(["Added schema"]);
  });
  it("handles a month with no runs", () => {
    const d = buildMonthlyData({ businessName: "X", month: "2026-09-01", trend, fixes: [] });
    expect(d.current).toBeNull();
    expect(monthlyEmail(d, { intro: "", actions: [], dashboardUrl: "https://x/app" }).text).toContain("didn't complete a tracking run");
  });
});

describe("monthlyEmail", () => {
  it("shows changes, fixes and up to three actions, escaping HTML", () => {
    const d = buildMonthlyData({ businessName: "Smile <Dental>", month: "2026-11-01", trend: [pt("2026-10-26T04:00:00Z", 0.2, 18), pt("2026-11-30T04:00:00Z", 0.31, 27)], fixes: [{ title: "Added schema", done_at: "2026-11-10T10:00:00Z" }] });
    const e = monthlyEmail(d, { intro: "Hi Raj,\n\nGood month.", actions: ["A", "B", "C", "D"], dashboardUrl: "https://x/app" });
    expect(e.subject).toBe("Smile <Dental>: your AI visibility for November 2026");
    expect(e.text).toContain("31% of answers (up 11 points from 20%)");
    expect(e.text).toContain("score is 27 out of 100 (up 9 points from 18)");
    expect(e.text).toContain("- Added schema");
    expect(e.text).toContain("3. C");
    expect(e.text).not.toContain("4. D");
    expect(e.html).toContain("Smile &lt;Dental&gt;");
    expect(e.html).not.toContain("<Dental>");
    expect(e.text).toContain("The AskedFor team");
  });
});

describe("suggestActions", () => {
  it("prefers audit fixes not done yet, then defaults", () => {
    const a = suggestActions([{ key: "reviews", title: "Get more reviews" }, { key: "schema", title: "Add schema" }], ["schema"]);
    expect(a).toHaveLength(3);
    expect(a[0]).toBe("Get more reviews");
    expect(a).not.toContain("Add schema");
  });
});
