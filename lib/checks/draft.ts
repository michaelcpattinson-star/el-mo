import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import {
  Draft,
  type DraftInput,
  MARKETS,
  MAX_QUESTIONS,
  dedupe,
  domainOf,
  templateQuestions,
  withoutBusinessName,
} from "./general";

/**
 * Draft the questions for a general free check: read the buyer's homepage, then ask a small, cheap
 * model (Claude Haiku, well under 1p a draft) what they are, what looks distinctive, and what their
 * customers would ask an assistant. Falls back to fixed templates when either step fails, so the
 * form never gets stuck.
 */

const KIND_HINT = {
  local: "a local business whose customers are nearby, so questions name the town or say 'near me'",
  brands: "a brand, product or software company that sells nationally or worldwide",
  "professional-services": "a professional services firm (consultancy, agency, law, accountancy and similar) that wins clients nationally or worldwide",
} as const;

const SYSTEM = `You help a business find out whether AI assistants (ChatGPT, Gemini) recommend it. You draft the questions its potential customers would type into an assistant when looking for what it offers.

Rules for questions:
- Write them as a real person types them: short, plain, UK English unless the market is elsewhere.
- NEVER name the business, its products or its website. We are testing whether the assistant brings it up unprompted.
- Each question should make an assistant answer with a list of named businesses, brands or firms.
- About two thirds are broad questions about the category. The rest are about the specific things this business is good at or known for (its distinctive strengths), phrased as a need: "Which coffee shop near Olney has room for a big group?".
- Local businesses: name the town in most questions. National or global: name the market when it matters.
- No duplicates or near-duplicates.

Other fields:
- category: what they are, in the words a customer would use, lower case, a few words ("coffee shop", "appointment booking software", "employment law firm").
- summary: one plain sentence on what they do, based only on the website text. Empty string if there is no website text.
- uniqueSuggestions: up to 5 short phrases (under 8 words) for things that look distinctive about them from the website and that a customer might search for. Concrete, not marketing fluff. Empty if unknown.`;

export interface DraftDeps {
  /** Returns the visible text of the homepage, or null. */
  readSite: (website: string) => Promise<string | null>;
  /** Asks the model. Throws on failure. */
  ask: (system: string, user: string) => Promise<Draft>;
}

/** Draft category, strengths and questions. Never throws. */
export async function draftQuestions(input: DraftInput, deps: DraftDeps): Promise<Draft & { source: "model" | "template" }> {
  const siteText = input.website ? await deps.readSite(input.website).catch(() => null) : null;
  const user = [
    `Business: ${input.name}`,
    `Kind: ${KIND_HINT[input.kind]}`,
    input.kind === "local" ? `Town: ${input.town}` : `Market: ${MARKETS[input.market]}`,
    input.category ? `They describe themselves as: ${input.category}` : null,
    input.unique ? `What they say is unique about them (use these for the specific questions): ${input.unique}` : null,
    `Draft ${MAX_QUESTIONS} questions.`,
    siteText ? `<website>\n${siteText}\n</website>` : "We could not read their website.",
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const d = await deps.ask(SYSTEM, user);
    const questions = dedupe(withoutBusinessName(d.questions, input.name, input.website)).slice(0, MAX_QUESTIONS);
    const category = (input.category || d.category).trim();
    if (questions.length < 5 || !category) throw new Error("draft too thin");
    return {
      category,
      summary: d.summary.trim(),
      uniqueSuggestions: d.uniqueSuggestions.map((s) => s.trim()).filter(Boolean).slice(0, 5),
      questions,
      source: "model",
    };
  } catch {
    const category = input.category?.trim() || guessCategory(input.kind);
    return {
      category,
      summary: "",
      uniqueSuggestions: [],
      questions: templateQuestions({ ...input, category, unique: input.unique }),
      source: "template",
    };
  }
}

function guessCategory(kind: DraftInput["kind"]): string {
  return kind === "local" ? "local business" : kind === "brands" ? "software" : "consultancy";
}

/** Claude, with structured output. */
export function claudeDraftAsk(model: string, client = new Anthropic()): DraftDeps["ask"] {
  return async (system, user) => {
    const res = await client.messages.parse({
      model,
      max_tokens: 1500,
      output_config: { effort: "low", format: zodOutputFormat(Draft) },
      system,
      messages: [{ role: "user", content: user }],
    });
    if (!res.parsed_output) throw new Error(`draft: no output (${res.stop_reason})`);
    return res.parsed_output;
  };
}

/** For MOCK_ENGINES and tests: a believable draft without calling anything. */
export function mockDraftAsk(input: DraftInput): DraftDeps["ask"] {
  return async () => {
    const category = input.category || (input.kind === "local" ? "coffee shop" : input.kind === "brands" ? "appointment booking software" : "AI consultancy");
    return {
      category,
      summary: `${input.name} is a ${category} (simulated summary).`,
      uniqueSuggestions:
        input.kind === "local" ? ["big upstairs room for groups", "dog friendly", "open early on Sundays"] : ["easy to set up", "great support", "works for multi-site teams"],
      questions: templateQuestions({ ...input, category, unique: input.unique }),
    };
  };
}

/* ------------------------------------------------------------------------------------------------
 * Reading the homepage. The address comes from a stranger, so only public web servers are fetched
 * (no localhost, private ranges or cloud metadata), redirects are checked hop by hop, and the body
 * is capped.
 * ---------------------------------------------------------------------------------------------- */

const MAX_BYTES = 1_000_000;
const MAX_TEXT = 6000;

export function isPrivateAddress(ip: string): boolean {
  if (isIP(ip) === 4) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || a >= 224
    );
  }
  const l = ip.toLowerCase();
  if (l.startsWith("::ffff:")) return isPrivateAddress(l.slice(7));
  return l === "::" || l === "::1" || l.startsWith("fc") || l.startsWith("fd") || l.startsWith("fe80");
}

async function assertPublic(url: URL): Promise<void> {
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("bad scheme");
  if (url.port && url.port !== "80" && url.port !== "443") throw new Error("bad port");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (isIP(host)) throw new Error("ip address");
  if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal") || !host.includes(".")) throw new Error("private host");
  const addrs = await lookup(host, { all: true });
  if (addrs.length === 0 || addrs.some((a) => isPrivateAddress(a.address))) throw new Error("private address");
}

/** Visible text of a homepage, trimmed for the model. Null when it can't be read. */
export async function readSiteText(website: string): Promise<string | null> {
  if (!domainOf(website)) return null;
  let url = new URL(website.includes("://") ? website : `https://${website}`);
  for (let hop = 0; hop < 4; hop++) {
    await assertPublic(url);
    const res = await fetch(url, {
      redirect: "manual",
      headers: { "User-Agent": "Mozilla/5.0 (compatible; AskedForCheck/1.0)", Accept: "text/html" },
      signal: AbortSignal.timeout(8000),
    });
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      url = new URL(res.headers.get("location")!, url);
      continue;
    }
    if (!res.ok || !(res.headers.get("content-type") ?? "").includes("html")) return null;
    const html = await readCapped(res);
    return htmlToText(html);
  }
  return null;
}

async function readCapped(res: Response): Promise<string> {
  const reader = res.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (size < MAX_BYTES) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.length;
  }
  await reader.cancel().catch(() => {});
  return new TextDecoder().decode(Buffer.concat(chunks).subarray(0, MAX_BYTES));
}

/** Title, description, headings and body text, without scripts or markup. Pure, so it is tested. */
export function htmlToText(html: string): string {
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "";
  const desc =
    html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i)?.[1] ??
    html.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i)?.[1] ??
    "";
  const body = html
    .replace(/<(script|style|noscript|svg|template)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&rsquo;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
  return [title.trim(), desc.trim(), body].filter(Boolean).join("\n").slice(0, MAX_TEXT);
}
