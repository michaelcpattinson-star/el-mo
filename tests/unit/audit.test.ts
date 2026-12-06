import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { runAuditRules, type AuditInput } from "@/lib/audit/rules";
import { analyseHtml, schemaTypesFromHtml } from "@/lib/audit/site";
import type { ProfileData, SiteData } from "@/lib/audit/types";

vi.mock("server-only", () => ({}));

const html = readFileSync("tests/fixtures/clinic-home.html", "utf8");

describe("analyseHtml", () => {
  it("reads schema types from @graph and arrays, ignoring broken JSON-LD", () => {
    expect(schemaTypesFromHtml(html).sort()).toEqual(["Dentist", "LocalBusiness", "WebSite"]);
  });
  it("finds title, description, FAQ text and the phone number in a different format", () => {
    const s = analyseHtml(html, "https://smiledental.co.uk/", "+44 1423 123456");
    expect(s).toMatchObject({
      https: true,
      title: "Private Dentist in Harrogate | Smile Dental",
      metaDescription: "Family and cosmetic dentistry in Harrogate.",
      hasFaqContent: true,
      hasFaqSchema: false,
      phoneOnPage: true,
    });
    expect(s.wordCount).toBeGreaterThan(10);
  });
  it("does not match a different phone number", () => {
    expect(analyseHtml(html, "http://x", "01423 999999").phoneOnPage).toBe(false);
  });
});

describe("parseProfile", async () => {
  const { parseProfile } = await import("@/lib/audit/profile");
  it("counts reviews from the last 90 days", () => {
    const p = parseProfile(
      {
        rating: 4.6, userRatingCount: 40, regularOpeningHours: { periods: [] }, photos: [{}, {}],
        reviews: [{ publishTime: "2026-11-30T10:00:00Z" }, { publishTime: "2026-01-01T10:00:00Z" }, {}],
      },
      new Date("2026-12-06T12:00:00Z"),
    );
    expect(p).toMatchObject({ rating: 4.6, reviewCount: 40, hasHours: true, photoCount: 2, recentReviews: { inLast90Days: 1, sampled: 3 } });
  });
});

const goodSite: SiteData = {
  reachable: true, https: true, title: "t", metaDescription: "d", schemaTypes: ["Dentist"],
  hasFaqContent: true, hasFaqSchema: true, phoneOnPage: true, wordCount: 500,
};
const goodProfile: ProfileData = {
  rating: 4.9, reviewCount: 300, recentReviews: { inLast90Days: 4, sampled: 5 }, hasHours: true, photoCount: 40,
  primaryType: "dentist", website: "https://x.co.uk",
};
const run = (over: Partial<AuditInput>) =>
  runAuditRules({ profile: goodProfile, site: goodSite, competitor: { name: "Harbour Dental", rating: 4.8, reviewCount: 200 }, mentionRate: 0.2, ...over });

describe("runAuditRules", () => {
  it("a strong clinic only gets the manual directory check", () => {
    const r = run({});
    expect(r.fixes.map((f) => f.key)).toEqual(["directory_check"]);
    expect(r.checks.filter((c) => c.status === "fail")).toHaveLength(0);
  });

  it("no website is the top fix", () => {
    const r = run({ site: null, profile: { ...goodProfile, website: null } });
    expect(r.fixes[0].key).toBe("no_website");
  });

  it("ranks weak reviews against the top competitor and caps the list at five", () => {
    const r = run({
      site: { ...goodSite, schemaTypes: [], hasFaqContent: false, hasFaqSchema: false, phoneOnPage: false, metaDescription: null },
      profile: { ...goodProfile, reviewCount: 20, rating: 3.9, recentReviews: { inLast90Days: 0, sampled: 5 }, photoCount: 2 },
    });
    expect(r.fixes).toHaveLength(5);
    expect(r.fixes[0].key).toBe("few_reviews");
    expect(r.fixes.map((f) => f.key)).toEqual(["few_reviews", "low_rating", "no_local_schema", "no_faq", "stale_reviews"]);
    expect(r.checks.find((c) => c.key === "reviews")?.detail).toBe("You have 20. Harbour Dental has 200.");
  });

  it("reports an unreachable site", () => {
    const r = run({ site: { ...goodSite, reachable: false, error: "HTTP 503" } });
    expect(r.fixes[0].key).toBe("site_unreachable");
    expect(r.checks.find((c) => c.key === "website")?.detail).toContain("HTTP 503");
  });

  it("handles a missing Google profile", () => {
    const r = run({ profile: null });
    expect(r.checks.find((c) => c.key === "profile")?.status).toBe("skipped");
    expect(r.fixes.map((f) => f.key)).toContain("profile_incomplete");
  });
});
