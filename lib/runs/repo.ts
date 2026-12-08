import type { MentionRow } from "@/lib/analysis/analyse";
import type { ScoreSummary } from "@/lib/analysis/score";
import type { Citation, EngineId } from "@/lib/engines/types";
import type { RunOutcome, RunPrompt } from "./execute";

export type RunType = "free_check" | "baseline" | "weekly";

export interface LoadedRun {
  run: { id: string; type: RunType; status: string };
  business: { id: string; name: string; town: string; website: string | null; vertical: string };
  /** Already rendered for the business's town. */
  prompts: RunPrompt[];
}

export interface SaveAnswerInput {
  runId: string;
  promptId: string | null;
  promptText: string;
  engine: EngineId;
  model: string | null;
  rawText: string | null;
  citations: Citation[];
  searchQueries: string[];
  status: "ok" | "error" | "refused";
  error: string | null;
  costPence: number;
  mentions: MentionRow[];
  targetBusinessId: string;
}

/** Persistence used by the run job. The Supabase implementation lives in lib/db/run-repo.ts. */
export interface RunRepo {
  loadRun(runId: string): Promise<LoadedRun | null>;
  markRunning(runId: string): Promise<void>;
  saveAnswer(input: SaveAnswerInput): Promise<void>;
  finishRun(runId: string, outcome: RunOutcome): Promise<void>;
}

export type { ScoreSummary };
