import { LOCAL_SCHEMA_TYPES } from "./site";
import type { AuditResult, CheckOutcome, Fix, ProfileData, SiteData } from "./types";

export interface AuditInput {
  profile: ProfileData | null;
  site: SiteData | null;
  /** The most-recommended competitor's Google profile, for comparison. */
  competitor: { name: string; rating: number | null; reviewCount: number | null } | null;
  mentionRate: number | null;
}

const FIXES: Record<string, Omit<Fix, "key" | "impact">> = {
  no_website: {
    title: "Get a simple website for the clinic",
    why: "AI assistants mostly recommend businesses they can read about online. Without a website there is very little for them to quote.",
    how: "A one-page site with your treatments, prices, location, opening hours and team is enough to start.",
  },
  site_unreachable: {
    title: "Fix your website so it can be read",
    why: "We couldn't load your website. If we can't, AI crawlers may not be able to either.",
    how: "Ask your web developer to check the site is online and doesn't block automated visitors.",
  },
  no_local_schema: {
    title: "Add business details in a format AI can read (schema markup)",
    why: "Structured 'Dentist' or 'MedicalClinic' markup tells search engines and AI exactly who you are, where you are and what you offer.",
    how: "Add a JSON-LD block with your name, address, phone, opening hours and treatments to your homepage. We can supply it.",
  },
  no_faq: {
    title: "Answer patients' questions on your website",
    why: "AI answers often lift wording from clear question-and-answer content, such as 'How much does Invisalign cost in Harrogate?'.",
    how: "Add an FAQ page covering prices, nervous patients, finance and each main treatment, with FAQ schema markup.",
  },
  few_reviews: {
    title: "Get more Google reviews",
    why: "Review count and rating are among the strongest signals AI uses to pick local recommendations.",
    how: "Send every patient a review link by text after their appointment. Aim to beat your top competitor's total.",
  },
  stale_reviews: {
    title: "Get fresh reviews every month",
    why: "Recent reviews show the business is active. Old reviews carry less weight.",
    how: "Set up an automatic review request after each visit so new reviews arrive every week.",
  },
  low_rating: {
    title: "Lift your Google rating",
    why: "Assistants tend to recommend clinics rated 4.5 or above.",
    how: "Reply to every review, fix the issues raised in low ones, and ask happy patients to leave reviews.",
  },
  profile_incomplete: {
    title: "Complete your Google Business Profile",
    why: "Google's AI answers and Gemini draw directly on your Google profile.",
    how: "Add your opening hours, at least 10 recent photos, a full description and every treatment as a service.",
  },
  no_phone_on_site: {
    title: "Show the same phone number on your website as on Google",
    why: "Matching name, address and phone across the web helps AI trust that the listings are the same business.",
    how: "Put your phone number and address in the footer of every page, exactly as on Google.",
  },
  no_meta: {
    title: "Write a clear page title and description",
    why: "Your homepage title and description are often the first summary AI reads about you.",
    how: "Use a title like 'Private Dentist in Harrogate | Smile Dental' and a one-line description of your treatments.",
  },
  directory_check: {
    title: "Make your details match on the main UK directories",
    why: "AI tools cross-check listings like the NHS directory, Yell, Bing Places, Apple Maps and Facebook.",
    how: "Check your name, address and phone are identical everywhere. We check this by hand for clients.",
  },
};

/** Turn raw profile and site data into checks and a ranked list of the top fixes. Pure. */
export function runAuditRules(input: AuditInput): AuditResult {
  const checks: CheckOutcome[] = [];
  const fixes: Fix[] = [];
  const add = (key: string, impact: number) => fixes.push({ key, impact, ...FIXES[key] });
  const { profile, site, competitor } = input;

  // Website
  if (!profile?.website && !site) {
    checks.push({ key: "website", label: "Website", status: "fail", detail: "No website found." });
    add("no_website", 100);
  } else if (site && !site.reachable) {
    checks.push({ key: "website", label: "Website", status: "fail", detail: `We couldn't load the website (${site.error ?? "unknown error"}).` });
    add("site_unreachable", 90);
  } else if (site) {
    checks.push({ key: "website", label: "Website", status: site.https ? "pass" : "warn", detail: site.https ? "Website loads over HTTPS." : "Website doesn't use HTTPS." });
    const local = site.schemaTypes.filter((t) => LOCAL_SCHEMA_TYPES.has(t.toLowerCase()));
    checks.push({
      key: "schema",
      label: "Business schema markup",
      status: local.length ? "pass" : "fail",
      detail: local.length ? `Found: ${local.join(", ")}.` : "No LocalBusiness, Dentist or MedicalClinic markup found.",
    });
    if (!local.length) add("no_local_schema", 70);
    const faq = site.hasFaqSchema || site.hasFaqContent;
    checks.push({
      key: "faq",
      label: "Patient FAQs",
      status: site.hasFaqSchema ? "pass" : faq ? "warn" : "fail",
      detail: site.hasFaqSchema ? "FAQ content with FAQ markup." : faq ? "FAQ content found, but no FAQ markup." : "No FAQ content on the homepage.",
    });
    if (!site.hasFaqSchema) add("no_faq", faq ? 40 : 65);
    checks.push({ key: "nap_site", label: "Phone number on website", status: site.phoneOnPage ? "pass" : "warn", detail: site.phoneOnPage ? "Matches your Google listing." : "Your Google phone number wasn't found on the homepage." });
    if (!site.phoneOnPage) add("no_phone_on_site", 35);
    const metaOk = Boolean(site.title && site.metaDescription);
    checks.push({ key: "meta", label: "Page title and description", status: metaOk ? "pass" : "warn", detail: metaOk ? "Present." : "Missing a page title or meta description." });
    if (!metaOk) add("no_meta", 20);
  }

  // Google profile and reviews
  if (!profile) {
    checks.push({ key: "profile", label: "Google Business Profile", status: "skipped", detail: "We couldn't find a Google profile to check." });
    add("profile_incomplete", 80);
  } else {
    const missing = [
      !profile.hasHours && "opening hours",
      profile.photoCount < 10 && "photos (fewer than 10)",
    ].filter(Boolean) as string[];
    checks.push({ key: "profile", label: "Google Business Profile", status: missing.length ? "warn" : "pass", detail: missing.length ? `Missing: ${missing.join(", ")}.` : "Profile looks complete." });
    if (missing.length) add("profile_incomplete", 30 + missing.length * 10);

    const count = profile.reviewCount ?? 0;
    const target = Math.max(50, competitor?.reviewCount ?? 0);
    checks.push({
      key: "reviews",
      label: "Number of Google reviews",
      status: count >= target ? "pass" : count >= target / 2 ? "warn" : "fail",
      detail: competitor?.reviewCount != null ? `You have ${count}. ${competitor.name} has ${competitor.reviewCount}.` : `You have ${count}.`,
    });
    if (count < target) add("few_reviews", count < target / 2 ? 85 : 55);

    if (profile.rating !== null) {
      checks.push({ key: "rating", label: "Google rating", status: profile.rating >= 4.5 ? "pass" : profile.rating >= 4 ? "warn" : "fail", detail: `${profile.rating.toFixed(1)} stars.` });
      if (profile.rating < 4.5) add("low_rating", profile.rating < 4 ? 75 : 45);
    }
    if (profile.recentReviews && profile.recentReviews.sampled > 0) {
      const fresh = profile.recentReviews.inLast90Days;
      checks.push({ key: "fresh_reviews", label: "Recent reviews", status: fresh >= 2 ? "pass" : fresh === 1 ? "warn" : "fail", detail: `${fresh} of your ${profile.recentReviews.sampled} most relevant reviews are from the last 90 days.` });
      if (fresh < 2) add("stale_reviews", fresh === 0 ? 60 : 35);
    }
  }

  checks.push({ key: "directories", label: "UK directory listings", status: "skipped", detail: "Checked by hand as part of the service." });
  add("directory_check", 15);

  fixes.sort((a, b) => b.impact - a.impact);
  return { checks, fixes: fixes.slice(0, 5) };
}
