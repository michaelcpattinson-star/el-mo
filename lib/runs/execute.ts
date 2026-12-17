import { analyseAnswer, type MentionRow } from "@/lib/analysis/analyse";
import type { Extractor } from "@/lib/analysis/extract";
import type { KnownBusiness } from "@/lib/analysis/match";
import { summarise, summariseByEngine, type ScoredAnswer, type ScoreSummary } from "@/lib/analysis/score";
import {
  type AskLocation,
  type Citation,
  type EngineAdapter,
  type EngineAnswer,
  EngineError,
  type EngineId,
  type MockHints,
} from "@/lib/engines/types";

export interface RunPrompt {
  id: string | null;
  text: string;
}

export interface Task {
  promptId: string | null;
  promptText: string;
  engine: EngineId;
}

export interface AnswerRecord extends Task {
  status: "ok" | "error" | "refused";
  model: string | null;
  rawText: string | null;
  citations: Citation[];
  searchQueries: string[];
  error: string | null;
  costPence: number;
  mentions: MentionRow[];
  scored: ScoredAnswer;
}

export function renderPrompt(template: string, town: string): string {
  return template.replaceAll("{town}", town);
}

/** Every prompt on every engine, interleaved by engine so batches spread load across providers. */
export function buildTasks(prompts: RunPrompt[], engines: EngineId[]): Task[] {
  return prompts.flatMap((p) => engines.map((engine) => ({ promptId: p.id, promptText: p.text, engine })));
}

export function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

export interface AskDeps {
  engines: Partial<Record<EngineId, EngineAdapter>>;
  extractor: Extractor;
  target: KnownBusiness;
  /** Passed to the mock adapter only. */
  mock?: boolean;
  maxAttempts?: number;
  sleep?: (ms: number) => Promise<void>;
}

const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export type AskResult =
  | { ok: true; answer: EngineAnswer }
  | { ok: false; status: "error" | "refused"; error: string };

/**
 * Ask with exponential backoff on retryable engine errors. Never throws. Shared by local runs and
 * brand studies.
 */
export async function askWithRetry(
  engine: EngineAdapter,
  prompt: string,
  loc: AskLocation,
  meta: MockHints | undefined,
  opts: { maxAttempts?: number; sleep?: (ms: number) => Promise<void> } = {},
): Promise<AskResult> {
  const maxAttempts = opts.maxAttempts ?? 3;
  const sleep = opts.sleep ?? defaultSleep;
  for (let attempt = 1; ; attempt++) {
    try {
      return { ok: true, answer: await engine.ask(prompt, loc, meta) };
    } catch (err) {
      if (err instanceof EngineError) {
        if (err.kind === "refused") return { ok: false, status: "refused", error: err.message };
        if (err.retryable && attempt < maxAttempts) {
          await sleep(1000 * 2 ** (attempt - 1));
          continue;
        }
        return { ok: false, status: "error", error: err.message };
      }
      return { ok: false, status: "error", error: err instanceof Error ? err.message : String(err) };
    }
  }
}

/**
 * Ask one engine one question and analyse the answer. Never throws: every failure becomes a record
 * with status error/refused so the run can finish and failures are never scored as "not mentioned".
 */
export async function askAndAnalyse(
  task: Task,
  loc: { town?: string; country?: AskLocation["country"] },
  deps: AskDeps,
): Promise<AnswerRecord> {
  const engine = deps.engines[task.engine];
  const maxAttempts = deps.maxAttempts ?? 3;
  const sleep = deps.sleep ?? defaultSleep;
  const failed = (status: "error" | "refused", error: string, costPence = 0): AnswerRecord => ({
    ...task,
    status,
    model: null,
    rawText: null,
    citations: [],
    searchQueries: [],
    error,
    costPence,
    mentions: [],
    scored: { engine: task.engine, status, targetPosition: null, others: [] },
  });

  if (!engine) return failed("error", `${task.engine} is not configured`);

  const asked = await askWithRetry(
    engine,
    task.promptText,
    loc.town ? { town: loc.town, country: loc.country ?? "GB" } : { country: loc.country ?? "GB" },
    deps.mock ? { businessName: deps.target.name } : undefined,
    { maxAttempts, sleep },
  );
  if (!asked.ok) return failed(asked.status, asked.error);
  const answer = asked.answer;

  try {
    const analysed = await analyseAnswer(task.engine, answer, deps.target, deps.extractor);
    return {
      ...task,
      status: "ok",
      model: answer.model,
      rawText: answer.text,
      citations: answer.citations,
      searchQueries: answer.searchQueries ?? [],
      error: null,
      costPence: answer.costPence,
      mentions: analysed.mentions,
      scored: analysed.scored,
    };
  } catch (err) {
    // We paid for the answer but could not read it: keep the text, mark as error.
    return {
      ...failed("error", `analysis failed: ${err instanceof Error ? err.message : String(err)}`, answer.costPence),
      model: answer.model,
      rawText: answer.text,
      citations: answer.citations,
      searchQueries: answer.searchQueries ?? [],
    };
  }
}

export interface RunOutcome {
  status: "completed" | "partial" | "failed";
  overall: ScoreSummary;
  byEngine: Partial<Record<EngineId, ScoreSummary>>;
  costPence: number;
  skipped: number;
}

/**
 * completed: every task answered (ok or refused). partial: some errors or tasks skipped for budget.
 * failed: nothing usable.
 */
export function finalise(records: AnswerRecord[], totalTasks: number): RunOutcome {
  const scored = records.map((r) => r.scored);
  const overall = summarise(scored);
  const skipped = totalTasks - records.length;
  const errors = records.filter((r) => r.status === "error").length;
  const status = overall.answersOk === 0 ? "failed" : errors > 0 || skipped > 0 ? "partial" : "completed";
  return {
    status,
    overall,
    byEngine: summariseByEngine(scored),
    costPence: records.reduce((sum, r) => sum + r.costPence, 0),
    skipped,
  };
}

/** Would running this batch push the run over budget? Uses the per-call estimate for each engine. */
export function batchFitsBudget(
  spentPence: number,
  batch: Task[],
  costOf: (engine: EngineId) => number,
  budgetPence: number,
): boolean {
  const next = batch.reduce((sum, t) => sum + costOf(t.engine), 0);
  return spentPence + next <= budgetPence;
}
