import { hostOf, jaroWinkler, normalise } from "@/lib/analysis/match";
import type { BrandCompany } from "./config";

/** Words that describe the product type rather than name the company. */
const GENERIC = new Set([
  "the",
  "and",
  "inc",
  "ltd",
  "limited",
  "plc",
  "llc",
  "co",
  "uk",
  "hq",
  "io",
  "com",
  "app",
  "apps",
  "software",
  "platform",
  "system",
  "systems",
  "online",
  "cloud",
  "booking",
  "bookings",
  "scheduling",
  "scheduler",
  "appointment",
  "appointments",
  "calendar",
]);

export const BRAND_NAME_THRESHOLD = 0.95;

function tokens(name: string): string[] {
  return normalise(name).split(" ").filter(Boolean);
}

/** Identifying words only. If a name is all generic words (e.g. "Microsoft Bookings" is not, "Bookings" is) keep it whole. */
export function brandCore(name: string): string[] {
  const t = tokens(name);
  const core = t.filter((w) => !GENERIC.has(w));
  return core.length ? core : t;
}

function containsRun(haystack: string[], needle: string[]): boolean {
  if (!needle.length || needle.length > haystack.length) return false;
  outer: for (let i = 0; i <= haystack.length - needle.length; i++) {
    for (let j = 0; j < needle.length; j++) if (haystack[i + j] !== needle[j]) continue outer;
    return true;
  }
  return false;
}

/**
 * Does a name found in an answer (plus a URL cited for it) refer to this company?
 * Same website domain; or the found name contains the company's name or an alias as whole words
 * ("Square Appointments" is Square); or a very close spelling of the identifying words.
 */
export function isSameCompany(found: { name: string; url?: string | null }, company: BrandCompany): boolean {
  const knownHost = hostOf(company.website);
  const foundHost = hostOf(found.url);
  if (knownHost && foundHost && (foundHost === knownHost || foundHost.endsWith(`.${knownHost}`))) return true;

  const foundTokens = tokens(found.name);
  const foundCore = brandCore(found.name).join(" ");
  for (const n of [company.name, ...company.aliases]) {
    if (containsRun(foundTokens, tokens(n))) return true;
    const core = brandCore(n).join(" ");
    if (core && core === foundCore) return true;
    if (Math.min(core.length, foundCore.length) >= 5 && jaroWinkler(core, foundCore) >= BRAND_NAME_THRESHOLD)
      return true;
  }
  return false;
}

/** Which configured company (if any) a found name is. The brand itself is checked first. */
export function classify(
  found: { name: string; url?: string | null },
  brand: BrandCompany,
  competitors: BrandCompany[],
): { kind: "target" } | { kind: "competitor"; name: string } | { kind: "other" } {
  if (isSameCompany(found, brand)) return { kind: "target" };
  const c = competitors.find((x) => isSameCompany(found, x));
  return c ? { kind: "competitor", name: c.name } : { kind: "other" };
}

/** Grouping key for names that are not on the configured list. */
export function otherKey(name: string): string {
  return brandCore(name).join(" ");
}
