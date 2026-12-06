import type { SiteData } from "./types";

const LOCAL_TYPES = new Set([
  "localbusiness", "dentist", "medicalclinic", "medicalbusiness", "medicalorganization", "healthandbeautybusiness",
  "beautysalon", "dayspa", "physician", "medicalspecialty", "organization",
]);
export const LOCAL_SCHEMA_TYPES = LOCAL_TYPES;

/** Collect @type values from JSON-LD blocks, including @graph and nested arrays. */
export function schemaTypesFromHtml(html: string): string[] {
  const types = new Set<string>();
  const blocks = html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi);
  const visit = (node: unknown) => {
    if (Array.isArray(node)) return node.forEach(visit);
    if (!node || typeof node !== "object") return;
    const obj = node as Record<string, unknown>;
    const t = obj["@type"];
    if (typeof t === "string") types.add(t);
    if (Array.isArray(t)) t.forEach((x) => typeof x === "string" && types.add(x));
    Object.values(obj).forEach(visit);
  };
  for (const m of blocks) {
    try {
      visit(JSON.parse(m[1].trim()));
    } catch {
      // Ignore malformed JSON-LD; it doesn't count.
    }
  }
  return [...types];
}

function stripTags(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const digits = (s: string) => s.replace(/\D/g, "");

/** Analyse a fetched homepage. Pure, so it is unit tested with saved HTML. */
export function analyseHtml(html: string, finalUrl: string, phone: string | null): SiteData {
  const text = stripTags(html);
  const schemaTypes = schemaTypesFromHtml(html);
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() || null;
  const metaDescription =
    html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i)?.[1]?.trim() ||
    html.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i)?.[1]?.trim() ||
    null;
  const phoneDigits = phone ? digits(phone).replace(/^44/, "0") : "";
  const pageDigits = digits(text).replace(/44(?=\d{10})/g, "0");
  return {
    reachable: true,
    https: finalUrl.startsWith("https://"),
    title,
    metaDescription,
    schemaTypes,
    hasFaqSchema: schemaTypes.some((t) => t.toLowerCase() === "faqpage"),
    hasFaqContent: /\b(faqs?|frequently asked questions)\b/i.test(text),
    phoneOnPage: phoneDigits.length >= 10 ? pageDigits.includes(phoneDigits) : false,
    wordCount: text ? text.split(" ").length : 0,
  };
}

/** Fetch and analyse a website's homepage. Never throws. */
export async function crawlSite(website: string, phone: string | null): Promise<SiteData> {
  const url = website.includes("://") ? website : `https://${website}`;
  try {
    const res = await fetch(url, {
      redirect: "follow",
      headers: { "User-Agent": "Mozilla/5.0 (compatible; AIVisibilityAudit/1.0)", Accept: "text/html" },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return emptySite(`HTTP ${res.status}`);
    const html = (await res.text()).slice(0, 2_000_000);
    return analyseHtml(html, res.url || url, phone);
  } catch (err) {
    return emptySite(err instanceof Error ? err.message : String(err));
  }
}

function emptySite(error: string): SiteData {
  return {
    reachable: false, https: false, title: null, metaDescription: null, schemaTypes: [],
    hasFaqContent: false, hasFaqSchema: false, phoneOnPage: false, wordCount: 0, error,
  };
}
