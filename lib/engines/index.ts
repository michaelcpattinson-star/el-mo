import type { EngineEnv } from "@/lib/env";
import { createClaudeAdapter } from "./claude";
import { createGeminiAdapter } from "./gemini";
import { createGrokAdapter } from "./grok";
import { createMockAdapter } from "./mock";
import { createOpenAIAdapter } from "./openai";
import { createPerplexityAdapter } from "./perplexity";
import { usageCostPence } from "./pricing";
import { ENGINE_IDS, type EngineAdapter, type EngineId } from "./types";

export * from "./types";

/**
 * The engines a run asks. All of them with mocks. Otherwise every engine whose key is set:
 * OpenAI, Gemini, Perplexity and Anthropic keys are required by the env schema, Grok's is optional.
 */
export function activeEngines(env: EngineEnv): EngineId[] {
  if (env.MOCK_ENGINES) return [...ENGINE_IDS];
  return ENGINE_IDS.filter((e) => e !== "grok" || Boolean(env.XAI_API_KEY));
}

/** Estimated pence per call, used for run and daily budgets. Mocks are free. */
export function engineCostPence(env: EngineEnv, engine: EngineId): number {
  if (env.MOCK_ENGINES) return 0;
  return {
    openai: env.OPENAI_COST_PENCE,
    gemini: env.GEMINI_COST_PENCE,
    perplexity: env.PERPLEXITY_COST_PENCE,
    claude: env.CLAUDE_COST_PENCE,
    grok: env.GROK_COST_PENCE,
  }[engine];
}

/** Engines that have a key set (all of them with mocks). Used by brand studies, where any subset is fine. */
export function enginesWithKeys(env: EngineEnv): EngineId[] {
  if (env.MOCK_ENGINES) return [...ENGINE_IDS];
  const keys: Record<EngineId, string | undefined> = {
    openai: env.OPENAI_API_KEY,
    gemini: env.GEMINI_API_KEY,
    perplexity: env.PERPLEXITY_API_KEY,
    claude: env.ANTHROPIC_API_KEY,
    grok: env.XAI_API_KEY,
  };
  return ENGINE_IDS.filter((e) => Boolean(keys[e]));
}

/** Build the adapters for the active engines (mocks when MOCK_ENGINES=1). Pass `only` to pick a subset. */
export function getEngines(env: EngineEnv, only?: EngineId[]): Partial<Record<EngineId, EngineAdapter>> {
  if (env.MOCK_ENGINES) {
    return Object.fromEntries((only ?? ENGINE_IDS).map((e) => [e, createMockAdapter(e, { delayMs: 300 })]));
  }
  const all: Record<EngineId, () => EngineAdapter> = {
    openai: () =>
      createOpenAIAdapter({
        apiKey: env.OPENAI_API_KEY!,
        model: env.OPENAI_MODEL,
        costPence: env.OPENAI_COST_PENCE,
        searchContextSize: env.OPENAI_SEARCH_CONTEXT,
        maxSearches: env.OPENAI_MAX_SEARCHES,
      }),
    gemini: () =>
      createGeminiAdapter({ apiKey: env.GEMINI_API_KEY!, model: env.GEMINI_MODEL, costPence: env.GEMINI_COST_PENCE }),
    perplexity: () =>
      createPerplexityAdapter({ apiKey: env.PERPLEXITY_API_KEY!, costPence: env.PERPLEXITY_COST_PENCE }),
    claude: () =>
      createClaudeAdapter({
        apiKey: env.ANTHROPIC_API_KEY!,
        model: env.CLAUDE_MODEL,
        costPence: env.CLAUDE_COST_PENCE,
        maxSearches: env.CLAUDE_MAX_SEARCHES,
      }),
    grok: () => createGrokAdapter({ apiKey: env.XAI_API_KEY!, model: env.GROK_MODEL, costPence: env.GROK_COST_PENCE }),
  };
  return Object.fromEntries((only ?? activeEngines(env)).map((e) => [e, withMeasuredCost(all[e](), env.USD_TO_GBP)]));
}

/**
 * Replace an adapter's flat cost estimate with the cost worked out from the usage its provider
 * reported. Answers without usage, or from a model missing from the price list, keep the estimate.
 */
export function withMeasuredCost(adapter: EngineAdapter, usdToGbp: number): EngineAdapter {
  return {
    id: adapter.id,
    async ask(prompt, loc, meta) {
      const a = await adapter.ask(prompt, loc, meta);
      const measured = a.usage ? usageCostPence(adapter.id, a.model, a.usage, usdToGbp) : null;
      return measured === null ? { ...a, costMeasured: false } : { ...a, costPence: measured, costMeasured: true };
    },
  };
}
