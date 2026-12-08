import type { Env } from "@/lib/env";
import { createClaudeAdapter } from "./claude";
import { createGeminiAdapter } from "./gemini";
import { createGrokAdapter } from "./grok";
import { createMockAdapter } from "./mock";
import { createOpenAIAdapter } from "./openai";
import { createPerplexityAdapter } from "./perplexity";
import { ENGINE_IDS, type EngineAdapter, type EngineId } from "./types";

export * from "./types";

/**
 * The engines a run asks. All of them with mocks. Otherwise every engine whose key is set:
 * OpenAI, Gemini, Perplexity and Anthropic keys are required by the env schema, Grok's is optional.
 */
export function activeEngines(env: Env): EngineId[] {
  if (env.MOCK_ENGINES) return [...ENGINE_IDS];
  return ENGINE_IDS.filter((e) => e !== "grok" || Boolean(env.XAI_API_KEY));
}

/** Estimated pence per call, used for run and daily budgets. Mocks are free. */
export function engineCostPence(env: Env, engine: EngineId): number {
  if (env.MOCK_ENGINES) return 0;
  return {
    openai: env.OPENAI_COST_PENCE,
    gemini: env.GEMINI_COST_PENCE,
    perplexity: env.PERPLEXITY_COST_PENCE,
    claude: env.CLAUDE_COST_PENCE,
    grok: env.GROK_COST_PENCE,
  }[engine];
}

/** Build the adapters for the active engines (mocks when MOCK_ENGINES=1). */
export function getEngines(env: Env): Partial<Record<EngineId, EngineAdapter>> {
  if (env.MOCK_ENGINES) {
    return Object.fromEntries(ENGINE_IDS.map((e) => [e, createMockAdapter(e, { delayMs: 300 })]));
  }
  const all: Record<EngineId, () => EngineAdapter> = {
    openai: () =>
      createOpenAIAdapter({ apiKey: env.OPENAI_API_KEY!, model: env.OPENAI_MODEL, costPence: env.OPENAI_COST_PENCE }),
    gemini: () =>
      createGeminiAdapter({ apiKey: env.GEMINI_API_KEY!, model: env.GEMINI_MODEL, costPence: env.GEMINI_COST_PENCE }),
    perplexity: () =>
      createPerplexityAdapter({ apiKey: env.PERPLEXITY_API_KEY!, costPence: env.PERPLEXITY_COST_PENCE }),
    claude: () =>
      createClaudeAdapter({
        apiKey: env.ANTHROPIC_API_KEY!,
        model: env.CLAUDE_MODEL,
        costPence: env.CLAUDE_COST_PENCE,
      }),
    grok: () => createGrokAdapter({ apiKey: env.XAI_API_KEY!, model: env.GROK_MODEL, costPence: env.GROK_COST_PENCE }),
  };
  return Object.fromEntries(activeEngines(env).map((e) => [e, all[e]()]));
}
