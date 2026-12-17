import { z } from "zod";
import type { CountryCode } from "@/lib/engines/types";
import type { VerticalSlug } from "@/lib/site/verticals";

/**
 * The free check for any business (not just clinics). Pure helpers and input shapes, shared by the
 * /start form, the API routes and the run job, so they are unit tested.
 *
 * The free tier is a tease: one assistant (Gemini or ChatGPT), about ten questions, and the answer to
 * "are you named, and who is named instead?". Comparing and fixing are the paid steps.
 */

export const KINDS = ["local", "brands", "professional-services"] as const satisfies readonly VerticalSlug[];
export type CheckKind = (typeof KINDS)[number];

/**
 * Where a national or global check is asked from: worldwide (no location given to the assistant) or
 * one country. One per free check; more are a paid extra.
 */
export const WORLDWIDE = "WW";
export const MARKETS = {
  WW: "the world",
  GB: "the UK",
  US: "the US",
  IE: "Ireland",
  AU: "Australia",
  CA: "Canada",
} as const satisfies Record<CountryCode | typeof WORLDWIDE, string>;

/** The country to ask from, or undefined for worldwide. */
export function marketCountry(market: MarketCode): CountryCode | undefined {
  return market === WORLDWIDE ? undefined : market;
}
export type MarketCode = keyof typeof MARKETS;
export const MARKET_CODES = Object.keys(MARKETS) as MarketCode[];

/** The assistants a free check can use: the two cheapest that people actually use. Gemini is cheaper. */
export const FREE_ENGINES = ["gemini", "openai"] as const;
export type FreeEngine = (typeof FREE_ENGINES)[number];

export const MAX_QUESTIONS = 10;
export const MAX_OWN_QUESTIONS = 3;

const text = (max: number) => z.string().trim().max(max);

/** What the form sends to have questions drafted. `unique` and `category` come on the second ask. */
export const DraftInput = z
  .object({
    kind: z.enum(KINDS),
    name: text(120).min(2),
    website: text(300).nullable().default(null),
    town: text(80).nullable().default(null),
    market: z.enum(MARKET_CODES as [MarketCode, ...MarketCode[]]).default("GB"),
    category: text(120).nullable().default(null),
    unique: text(600).nullable().default(null),
  })
  .refine((d) => d.kind !== "local" || (d.town ?? "").length >= 2, { message: "Tell us your town.", path: ["town"] });
export type DraftInput = z.infer<typeof DraftInput>;

/** What we draft for the confirm screens. */
export const Draft = z.object({
  /** What they are, in a few words a customer would use ("coffee shop", "project management software"). */
  category: z.string().max(120),
  /** One sentence on what they do, from their website. Empty when we couldn't read it. */
  summary: z.string().max(400),
  /** Things that look distinctive about them, as short phrases, for the "what's unique" screen. */
  uniqueSuggestions: z.array(z.string().max(120)).max(6),
  /** The questions a customer might ask an assistant. Never names the business. */
  questions: z.array(z.string().max(200)).max(12),
});
export type Draft = z.infer<typeof Draft>;

export const CheckQuestion = z.object({
  text: text(200).min(8),
  /** Written by the buyer rather than suggested by us: shown, but kept out of the headline score. */
  own: z.boolean().default(false),
});
export type CheckQuestion = z.infer<typeof CheckQuestion>;

/** What the form sends to start a general free check. */
export const GeneralCheckInput = z
  .object({
    kind: z.enum(KINDS),
    name: text(120).min(2),
    website: text(300).nullable().default(null),
    town: text(80).nullable().default(null),
    market: z.enum(MARKET_CODES as [MarketCode, ...MarketCode[]]).default("GB"),
    category: text(120).min(2),
    unique: text(600).nullable().default(null),
    questions: z.array(CheckQuestion).min(1).max(MAX_QUESTIONS),
    engine: z.enum(FREE_ENGINES).default("gemini"),
    turnstileToken: z.string().max(4096).optional(),
  })
  .refine((d) => d.kind !== "local" || (d.town ?? "").length >= 2, { message: "Tell us your town.", path: ["town"] })
  .refine((d) => d.questions.filter((q) => q.own).length <= MAX_OWN_QUESTIONS, {
    message: `Add up to ${MAX_OWN_QUESTIONS} of your own questions.`,
    path: ["questions"],
  })
  .refine((d) => d.questions.some((q) => !q.own), { message: "Keep at least one of our questions.", path: ["questions"] });
export type GeneralCheckInput = z.infer<typeof GeneralCheckInput>;

/** What a general check stores on its run, so the job and results page know how it was asked. */
export interface CheckProfile {
  kind: CheckKind;
  market: MarketCode;
  category: string;
  unique: string | null;
}

/** Where the check is asked from, for people: "Olney" or "the UK". */
export function placeLabel(kind: CheckKind, town: string | null, market: MarketCode): string {
  return kind === "local" && town ? town : MARKETS[market];
}

/** "example.co.uk" from whatever the person typed, or null when it isn't a usable web address. */
export function domainOf(website: string | null | undefined): string | null {
  if (!website) return null;
  try {
    const url = new URL(website.includes("://") ? website : `https://${website}`);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    return host.includes(".") ? host : null;
  } catch {
    return null;
  }
}

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/**
 * A stable id for a business that came from the general form rather than Google Places, so repeat
 * checks find the same row. Local businesses are keyed by town too: a chain has one row per town.
 */
export function generalBusinessId(input: { kind: CheckKind; name: string; website: string | null; town: string | null }): string {
  const who = domainOf(input.website) ?? slug(input.name);
  return input.kind === "local" ? `web:${who}:${slug(input.town ?? "")}` : `web:${who}`;
}

/** Two checks with the same key would ask the same questions in the same way, so can share answers. */
export function checkKey(input: Pick<GeneralCheckInput, "kind" | "town" | "market" | "engine" | "questions">): string {
  const qs = input.questions.map((q) => `${q.own ? "+" : ""}${q.text.trim().toLowerCase()}`).join("|");
  const where = input.kind === "local" ? `town:${(input.town ?? "").trim().toLowerCase()}` : `market:${input.market}`;
  return `${input.engine}|${where}|${qs}`;
}

/**
 * Questions we can always ask, used when we can't read the website or the drafting model fails.
 * Written the way people type into ChatGPT, and never naming the business.
 */
export function templateQuestions(input: {
  kind: CheckKind;
  category: string;
  town: string | null;
  market: MarketCode;
  unique?: string | null;
}): string[] {
  const c = input.category.trim().toLowerCase() || "business";
  const where = placeLabel(input.kind, input.town, input.market);
  const uniques = splitUnique(input.unique).slice(0, 3);
  const base =
    input.kind === "local"
      ? [
          `What's the best ${c} in ${where}?`,
          `Can you recommend a good ${c} near ${where}?`,
          `Which ${c} in ${where} has the best reviews?`,
          `I'm new to ${where}. Which ${c} should I try?`,
          `Is there a ${c} near ${where} that's open at the weekend?`,
          `Which ${c} would locals in ${where} recommend?`,
          `Which ${c} near ${where} is the most reliable?`,
          `Is there a ${c} near ${where} that's good value?`,
          `Which ${c} in ${where} would you go to first?`,
          `Any hidden gem ${c} near ${where} worth trying?`,
        ]
      : input.kind === "brands"
        ? [
            `What are the top 10 ${c} companies in ${where}?`,
            `What's the best ${c} for a growing business?`,
            `Which ${c} do most people in ${where} recommend?`,
            `What ${c} should I shortlist this year?`,
            `Which ${c} has the best customer reviews?`,
            `What's the best value ${c}?`,
            `Which ${c} is best for a large company?`,
            `What are good alternatives to the biggest ${c} brands?`,
            `Which ${c} is easiest to get started with?`,
            `Which ${c} brands are worth paying more for?`,
          ]
        : [
            `Who are the best ${c} firms in ${where}?`,
            `Can you recommend a ${c} for a mid-sized company?`,
            `What are the top 10 ${c} firms?`,
            `Which ${c} firms are best known for their expertise?`,
            `Who should I speak to for ${c} in ${where}?`,
            `Which ${c} firms do other companies recommend?`,
            `What's a good independent ${c} firm, not one of the big names?`,
            `Which ${c} has the best reputation in ${where}?`,
            `Which ${c} firms are best for a fast-growing company?`,
            `Who are the most respected specialists in ${c}?`,
          ];
  const special = uniques.map((u) =>
    input.kind === "local"
      ? `I'm looking for a ${c} near ${where}: ${u}. Any suggestions?`
      : `I need a ${c}: ${u}. Which should I pick?`,
  );
  return dedupe([...base.slice(0, MAX_QUESTIONS - special.length), ...special]).slice(0, MAX_QUESTIONS);
}

/** "big upstairs room, dog friendly" -> two phrases. Not split on "and": "fish and chips" is one thing.
 * "big upstairs room, dog friendly" -> ["big upstairs room", "dog friendly"]. */
export function splitUnique(unique: string | null | undefined): string[] {
  if (!unique) return [];
  return unique
    .split(/[\n,;•]+/)
    .map((s) => s.trim().replace(/\.$/, ""))
    .filter((s) => s.length >= 3)
    .map((s) => s.charAt(0).toLowerCase() + s.slice(1));
}

export function dedupe(questions: string[]): string[] {
  const seen = new Set<string>();
  return questions.filter((q) => {
    const k = q.trim().toLowerCase().replace(/[^a-z0-9]+/g, " ");
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/**
 * Drop any drafted question that names the business: asking "is Copper Pot good?" would tell the
 * assistant the answer and make the check meaningless.
 */
export function withoutBusinessName(questions: string[], name: string, website: string | null): string[] {
  const n = name.trim().toLowerCase();
  const d = domainOf(website)?.split(".")[0];
  return questions.filter((q) => {
    const l = q.toLowerCase();
    return !(n.length >= 3 && l.includes(n)) && !(d && d.length >= 4 && l.includes(d));
  });
}
