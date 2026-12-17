import type { Usage } from "./pricing";

export const ENGINE_IDS = ["openai", "gemini", "perplexity", "claude", "grok"] as const;
export type EngineId = (typeof ENGINE_IDS)[number];

/** What patients call each assistant. */
export const ENGINE_LABELS: Record<EngineId, string> = {
  openai: "ChatGPT",
  gemini: "Gemini",
  perplexity: "Perplexity",
  claude: "Claude",
  grok: "Grok",
};

/** Countries we can ask from. */
export type CountryCode = "GB" | "US" | "IE" | "AU" | "CA";

const TIMEZONES: Record<CountryCode, string> = {
  GB: "Europe/London",
  US: "America/New_York",
  IE: "Europe/Dublin",
  AU: "Australia/Sydney",
  CA: "America/Toronto",
};

export interface AskLocation {
  /** Local mode asks as someone in this town. Brand mode leaves it out and asks nationally. */
  town?: string;
  /** Left out (with no town) = worldwide: the engine is told no location at all. */
  country?: CountryCode;
}

/**
 * Hints only the mock adapter reads (so demos look real). Real adapters must ignore all of it:
 * sending the business name would bias the measurement.
 */
export interface MockHints {
  businessName?: string;
  /** Brand mode: names the mock may pick from instead of made-up local clinics. */
  competitors?: string[];
  /** Brand mode: which repeat of the same question this is, so mock answers vary between repeats. */
  sample?: number;
}

export interface Citation {
  url: string;
  title?: string;
}

export interface EngineAnswer {
  text: string;
  citations: Citation[];
  /** Web searches the engine ran before answering, when its API reports them. */
  searchQueries?: string[];
  model: string;
  /** Cost of the call in pence (GBP): measured from `usage` when we have it, else the flat estimate. */
  costPence: number;
  /** Tokens and searches the provider billed, when its response says. */
  usage?: Usage;
  /** True when costPence was worked out from `usage`, false when it is the flat estimate. */
  costMeasured?: boolean;
}

export interface EngineAdapter {
  id: EngineId;
  /**
   * Ask the engine a question the way a customer would.
   * `meta` is only read by the mock adapter. Real adapters must ignore it.
   */
  ask(prompt: string, loc: AskLocation, meta?: MockHints): Promise<EngineAnswer>;
}

export type EngineErrorKind = "rate_limited" | "refused" | "timeout" | "bad_response" | "auth" | "unavailable";

/** Typed failure from an engine. Jobs record it as answer.status = error/refused, never as "not mentioned". */
export class EngineError extends Error {
  constructor(
    readonly engine: EngineId,
    readonly kind: EngineErrorKind,
    message: string,
    readonly retryable = kind === "rate_limited" || kind === "timeout" || kind === "unavailable",
  ) {
    super(`[${engine}] ${kind}: ${message}`);
    this.name = "EngineError";
  }
}

/** Map an HTTP status from an engine API to an EngineError kind. */
export function kindFromStatus(status: number): EngineErrorKind {
  if (status === 401 || status === 403) return "auth";
  if (status === 429) return "rate_limited";
  if (status === 408 || status === 504) return "timeout";
  if (status >= 500) return "unavailable";
  return "bad_response";
}

/** Web search user_location for OpenAI and Anthropic: the town when there is one, else just the country. */
export function searchLocation(loc: AskLocation) {
  if (!loc.country) return undefined;
  const timezone = TIMEZONES[loc.country];
  return loc.town
    ? { type: "approximate" as const, country: loc.country, city: loc.town, timezone }
    : { type: "approximate" as const, country: loc.country, timezone };
}

/** fetch with a timeout that throws EngineError on failure. */
export async function engineFetch(
  engine: EngineId,
  url: string,
  init: RequestInit,
  timeoutMs = 60_000,
): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
  } catch (err) {
    const name = err instanceof Error ? err.name : "";
    if (name === "TimeoutError" || name === "AbortError")
      throw new EngineError(engine, "timeout", `no response in ${timeoutMs}ms`);
    throw new EngineError(engine, "unavailable", err instanceof Error ? err.message : String(err));
  }
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new EngineError(engine, kindFromStatus(res.status), `HTTP ${res.status} ${body.slice(0, 200)}`);
  }
  try {
    return await res.json();
  } catch {
    throw new EngineError(engine, "bad_response", "response was not JSON");
  }
}

/** Keep only http(s) links, de-duplicated. Citation URLs come from third parties and end up as links in the dashboard. */
export function cleanCitations(items: { url: string; title?: string | null }[]): Citation[] {
  const seen = new Set<string>();
  const out: Citation[] = [];
  for (const i of items) {
    let u: URL;
    try {
      u = new URL(i.url);
    } catch {
      continue;
    }
    if (u.protocol !== "https:" && u.protocol !== "http:") continue;
    if (seen.has(i.url)) continue;
    seen.add(i.url);
    out.push(i.title ? { url: i.url, title: i.title } : { url: i.url });
  }
  return out;
}

/** Trimmed, de-duplicated search strings, capped so a chatty engine can't bloat the row. */
export function cleanQueries(items: unknown[]): string[] {
  const out: string[] = [];
  for (const q of items) {
    if (typeof q !== "string") continue;
    const t = q.trim().slice(0, 300);
    if (t && !out.includes(t)) out.push(t);
    if (out.length >= 20) break;
  }
  return out;
}

/** Queries from Responses-API style output (OpenAI and xAI): web_search_call items with action.query or action.queries. */
export function responsesApiQueries(output: { type: string; action?: unknown }[]): string[] {
  return cleanQueries(
    output
      .filter((o) => o.type === "web_search_call")
      .flatMap((o) => {
        const a = (o.action ?? {}) as { query?: unknown; queries?: unknown };
        return [a.query, ...(Array.isArray(a.queries) ? a.queries : [])];
      }),
  );
}

/** Usage from a Responses-API style body (OpenAI and xAI): token counts plus one search per web_search_call item. */
export function responsesApiUsage(json: unknown, output: { type: string }[]): Usage | undefined {
  const u = (json as { usage?: { input_tokens?: unknown; output_tokens?: unknown; input_tokens_details?: { cached_tokens?: unknown } } })
    .usage;
  if (!u || typeof u.input_tokens !== "number" || typeof u.output_tokens !== "number") return undefined;
  const cached = typeof u.input_tokens_details?.cached_tokens === "number" ? u.input_tokens_details.cached_tokens : 0;
  return {
    inputTokens: u.input_tokens - cached,
    cachedInputTokens: cached,
    outputTokens: u.output_tokens,
    searches: output.filter((o) => o.type === "web_search_call").length,
  };
}
