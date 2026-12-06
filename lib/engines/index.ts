import type { Env } from "@/lib/env";
import { createGeminiAdapter } from "./gemini";
import { createMockAdapter } from "./mock";
import { createOpenAIAdapter } from "./openai";
import { createPerplexityAdapter } from "./perplexity";
import type { EngineAdapter, EngineId } from "./types";

export * from "./types";

/** Build the engine adapters for this environment (mocks when MOCK_ENGINES=1). */
export function getEngines(env: Env): Record<EngineId, EngineAdapter> {
  if (env.MOCK_ENGINES) {
    return {
      openai: createMockAdapter("openai", { delayMs: 300 }),
      gemini: createMockAdapter("gemini", { delayMs: 300 }),
      perplexity: createMockAdapter("perplexity", { delayMs: 300 }),
    };
  }
  return {
    openai: createOpenAIAdapter({ apiKey: env.OPENAI_API_KEY!, model: env.OPENAI_MODEL, costPence: env.OPENAI_COST_PENCE }),
    gemini: createGeminiAdapter({ apiKey: env.GEMINI_API_KEY!, model: env.GEMINI_MODEL, costPence: env.GEMINI_COST_PENCE }),
    perplexity: createPerplexityAdapter({ apiKey: env.PERPLEXITY_API_KEY!, costPence: env.PERPLEXITY_COST_PENCE }),
  };
}
