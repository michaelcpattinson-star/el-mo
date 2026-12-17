import type { EngineId } from "./types";

/**
 * What an engine call really used, read from the provider's response. Turned into pence with the
 * price list below, so run budgets and reports use what was billed rather than a flat guess.
 */
export interface Usage {
  /** Input tokens billed at the full rate (for most engines this includes the web pages read while searching). */
  inputTokens: number;
  /** Input tokens read from the provider's cache, billed at a lower rate. Not included in inputTokens. */
  cachedInputTokens?: number;
  outputTokens: number;
  /** Web searches the provider bills for. */
  searches: number;
  /** Cost the provider itself reported, in US dollars (Perplexity sends one). Used when present. */
  reportedUsd?: number;
}

interface Rate {
  /** US dollars per million tokens. */
  input: number;
  cachedInput?: number;
  output: number;
  /** Prompts over this many tokens are billed at `long` rates. */
  longOver?: number;
  long?: { input: number; cachedInput?: number; output: number };
  /** Dated price changes: from this ISO date on, use these rates. */
  from?: { date: string; input: number; cachedInput?: number; output: number };
}

/**
 * Published list prices, checked 17 December 2026. Providers change these: check them before
 * pricing a product. Model names match by prefix, so dated snapshots (gpt-6.1-terra-2026-11-01) match.
 */
const MODEL_RATES: Record<string, Rate> = {
  // OpenAI
  "gpt-6.1-terra": { input: 1, cachedInput: 0.1, output: 5 },
  "gpt-6-luna": { input: 0.1, cachedInput: 0.01, output: 0.5 },
  // Google. Gemini 3.8 Flash doubles on 1 January 2027.
  "gemini-3.8-flash": {
    input: 0.75,
    output: 3.75,
    from: { date: "2027-01-01", input: 1.5, output: 7.5 },
  },
  "gemini-3.5-flash-lite": { input: 0.3, output: 2.5 },
  // xAI
  "grok-4.7": { input: 2, cachedInput: 0.5, output: 6, longOver: 200_000, long: { input: 4, cachedInput: 1, output: 12 } },
  "grok-4.6": { input: 2, cachedInput: 0.5, output: 6, longOver: 200_000, long: { input: 4, cachedInput: 1, output: 12 } },
  "grok-4.5": { input: 2, cachedInput: 0.3, output: 6 },
  "grok-4.3": { input: 1.25, cachedInput: 0.2, output: 2.5, longOver: 200_000, long: { input: 2.5, cachedInput: 0.4, output: 5 } },
  // Anthropic
  "claude-haiku-5-5": {
    input: 0.1,
    cachedInput: 0.01,
    output: 0.5,
    longOver: 100_000,
    long: { input: 0.5, cachedInput: 0.05, output: 2.5 },
  },
  "claude-sonnet-5-5": { input: 2, cachedInput: 0.1, output: 10 },
};

/** US dollars per billed web search, by engine. Gemini's first 5,000 a month are free; not counted here, so costs err high. */
const SEARCH_USD: Record<EngineId, number> = {
  openai: 0.01,
  gemini: 0.014,
  grok: 0.005,
  claude: 0.01,
  perplexity: 0.001,
};

function rateFor(model: string): Rate | null {
  const keys = Object.keys(MODEL_RATES)
    .filter((k) => model === k || model.startsWith(`${k}-`) || model.startsWith(`models/${k}`))
    .sort((a, b) => b.length - a.length);
  return keys.length ? MODEL_RATES[keys[0]] : null;
}

/**
 * Cost of one engine call in pence, from what it used. Null when the model isn't in the price list
 * and the provider reported no cost: the caller then keeps its flat estimate.
 */
export function usageCostPence(
  engine: EngineId,
  model: string,
  usage: Usage,
  usdToGbp: number,
  on: Date = new Date(),
): number | null {
  const searchUsd = usage.searches * SEARCH_USD[engine];
  if (usage.reportedUsd !== undefined) return round(usage.reportedUsd * usdToGbp * 100);
  const rate = rateFor(model);
  if (!rate) return null;
  const promptTokens = usage.inputTokens + (usage.cachedInputTokens ?? 0);
  let r: { input: number; cachedInput?: number; output: number } = rate;
  if (rate.from && on.toISOString().slice(0, 10) >= rate.from.date) r = rate.from;
  if (rate.long && rate.longOver && promptTokens > rate.longOver) r = rate.long;
  const tokenUsd =
    (usage.inputTokens * r.input + (usage.cachedInputTokens ?? 0) * (r.cachedInput ?? r.input) + usage.outputTokens * r.output) /
    1_000_000;
  return round((tokenUsd + searchUsd) * usdToGbp * 100);
}

function round(n: number) {
  return Math.round(n * 1000) / 1000;
}
