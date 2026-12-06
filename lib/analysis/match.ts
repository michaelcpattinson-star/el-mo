/**
 * Deterministic matching of business names found in AI answers against a known business.
 * Pure functions, unit tested. See docs/ARCHITECTURE.md "AI Integration".
 */

export interface KnownBusiness {
  name: string;
  town: string;
  website?: string | null;
}

/** Words that describe the type of business rather than identify it. */
const GENERIC = new Set([
  "the", "and", "ltd", "limited", "llp", "plc", "co", "uk",
  "dental", "dentist", "dentists", "dentistry", "care", "clinic", "clinics", "studio", "practice",
  "surgery", "centre", "center", "group", "aesthetics", "aesthetic", "cosmetic", "smile", "smiles",
  "skin", "medical", "health", "orthodontics", "orthodontic", "implant", "implants", "house",
]);

/** Distinctive words that look generic but often are the brand. Kept when they are the only word left. */
const BRAND_FALLBACK = new Set(["smile", "smiles", "skin"]);

export function normalise(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/['’`]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

/** The identifying words of a name, without generic business words or the town. */
export function coreTokens(name: string, town?: string): string[] {
  const townTokens = new Set(town ? normalise(town).split(" ") : []);
  const tokens = normalise(name).split(" ").filter(Boolean);
  const core = tokens.filter((t) => !GENERIC.has(t) && !townTokens.has(t));
  if (core.length > 0) return core;
  // Name is all generic words (e.g. "Smile Dental"): keep the brand-ish ones so it isn't empty.
  const fallback = tokens.filter((t) => BRAND_FALLBACK.has(t));
  return fallback.length > 0 ? fallback : tokens.filter((t) => !townTokens.has(t));
}

export function hostOf(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url.includes("://") ? url : `https://${url}`);
    return u.hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return null;
  }
}

/** Jaro-Winkler similarity in [0, 1]. */
export function jaroWinkler(a: string, b: string): number {
  if (a === b) return 1;
  if (!a.length || !b.length) return 0;
  const range = Math.max(0, Math.floor(Math.max(a.length, b.length) / 2) - 1);
  const aMatches = new Array<boolean>(a.length).fill(false);
  const bMatches = new Array<boolean>(b.length).fill(false);
  let matches = 0;
  for (let i = 0; i < a.length; i++) {
    const lo = Math.max(0, i - range);
    const hi = Math.min(i + range + 1, b.length);
    for (let j = lo; j < hi; j++) {
      if (bMatches[j] || a[i] !== b[j]) continue;
      aMatches[i] = bMatches[j] = true;
      matches++;
      break;
    }
  }
  if (!matches) return 0;
  let k = 0;
  let transpositions = 0;
  for (let i = 0; i < a.length; i++) {
    if (!aMatches[i]) continue;
    while (!bMatches[k]) k++;
    if (a[i] !== b[k]) transpositions++;
    k++;
  }
  const m = matches;
  const jaro = (m / a.length + m / b.length + (m - transpositions / 2) / m) / 3;
  let prefix = 0;
  while (prefix < 4 && a[prefix] === b[prefix]) prefix++;
  return jaro + prefix * 0.1 * (1 - jaro);
}

export const NAME_THRESHOLD = 0.92;

/**
 * Does a name found in an answer (plus an optional URL cited next to it) refer to this business?
 * Order: same website domain, then identical core words, then close spelling of the core words.
 */
export function isSameBusiness(found: { name: string; url?: string | null }, known: KnownBusiness): boolean {
  const knownHost = hostOf(known.website);
  const foundHost = hostOf(found.url);
  if (knownHost && foundHost && knownHost === foundHost) return true;

  const a = coreTokens(found.name, known.town).join(" ");
  const b = coreTokens(known.name, known.town).join(" ");
  if (!a || !b) return false;
  if (a === b) return true;
  // Very short cores ("ab") are too ambiguous for fuzzy matching.
  if (Math.min(a.length, b.length) < 4) return false;
  return jaroWinkler(a, b) >= NAME_THRESHOLD;
}
