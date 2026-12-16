import type { Extractor } from "@/lib/analysis/extract";
import { type Citation, type EngineAdapter, type EngineId } from "@/lib/engines/types";
import { askWithRetry } from "@/lib/runs/execute";
import type { BrandConfig } from "./config";
import { classify } from "./match";

export interface BrandMention {
  name: string;
  position: number;
  url: string | null;
  kind: "target" | "competitor" | "other";
  /** For competitors: the configured competitor name. */
  competitor?: string;
}

export interface BrandAnswer {
  setId: string;
  questionIndex: number;
  question: string;
  engine: EngineId;
  sample: number;
  status: "ok" | "error" | "refused";
  error: string | null;
  model: string | null;
  text: string | null;
  citations: Citation[];
  searchQueries: string[];
  mentions: BrandMention[];
  /** Position of the brand among the companies named, or null if not named. */
  targetPosition: number | null;
  costPence: number;
}

export interface BrandStudy {
  /** Format version, so later reports can read old files. */
  version: 1;
  startedAt: string;
  finishedAt: string;
  mock: boolean;
  config: BrandConfig;
  engines: EngineId[];
  answers: BrandAnswer[];
  /** Tasks not run because the budget ran out. */
  skipped: number;
  /** Plain-language notes about this run (engines left out, models used), shown at the top of the report. */
  notes?: string[];
}

export interface BrandTask {
  setId: string;
  questionIndex: number;
  question: string;
  engine: EngineId;
  sample: number;
}

/** Every question x engine x repeat. Repeats are spread out so they don't hit an engine back to back. */
export function brandTasks(config: BrandConfig, engines: EngineId[]): BrandTask[] {
  const tasks: BrandTask[] = [];
  for (let sample = 1; sample <= config.samples; sample++) {
    for (const set of config.questionSets) {
      set.questions.forEach((question, questionIndex) => {
        for (const engine of engines) tasks.push({ setId: set.id, questionIndex, question, engine, sample });
      });
    }
  }
  return tasks;
}

export interface BrandRunDeps {
  engines: Partial<Record<EngineId, EngineAdapter>>;
  extractor: Extractor;
  /** Estimated pence per engine call, for the budget. */
  costOf: (engine: EngineId) => number;
  /** Estimated pence per extraction call. */
  extractCostPence?: number;
  budgetPence: number;
  concurrency?: number;
  mock?: boolean;
  sleep?: (ms: number) => Promise<void>;
  onProgress?: (done: number, total: number, last: BrandAnswer) => void;
  now?: () => Date;
  /** Answers saved by an earlier, interrupted run. Their tasks are not asked again. */
  previous?: BrandAnswer[];
}

/** Identifies one task (question x engine x repeat), to match saved answers on resume. */
export function brandTaskKey(t: Pick<BrandTask, "setId" | "questionIndex" | "engine" | "sample">): string {
  return `${t.setId}|${t.questionIndex}|${t.engine}|${t.sample}`;
}

/** Ask one question once and classify every company named. Never throws. */
export async function askBrandTask(task: BrandTask, config: BrandConfig, deps: BrandRunDeps): Promise<BrandAnswer> {
  const base = {
    ...task,
    model: null,
    text: null,
    citations: [],
    searchQueries: [],
    mentions: [],
    targetPosition: null,
  };
  const engine = deps.engines[task.engine];
  if (!engine) return { ...base, status: "error", error: `${task.engine} is not configured`, costPence: 0 };

  const hints = deps.mock
    ? { businessName: config.brand.name, competitors: config.competitors.map((c) => c.name), sample: task.sample }
    : undefined;
  const asked = await askWithRetry(engine, task.question, { country: config.country }, hints, { sleep: deps.sleep });
  if (!asked.ok) return { ...base, status: asked.status, error: asked.error, costPence: 0 };

  const a = asked.answer;
  const kept = {
    ...base,
    model: a.model,
    text: a.text,
    citations: a.citations,
    searchQueries: a.searchQueries ?? [],
    costPence: a.costPence + (deps.extractCostPence ?? 0),
  };
  try {
    const named = await deps.extractor.extract(a.text, a.citations);
    const mentions: BrandMention[] = named.map((b) => {
      const c = classify({ name: b.name, url: b.url }, config.brand, config.competitors);
      return {
        name: b.name,
        position: b.position,
        url: b.url,
        kind: c.kind,
        ...(c.kind === "competitor" ? { competitor: c.name } : {}),
      };
    });
    const target = mentions.find((m) => m.kind === "target");
    return { ...kept, status: "ok", error: null, mentions, targetPosition: target ? target.position : null };
  } catch (err) {
    // We paid for the answer but could not read it: keep the text, never count it as "not named".
    return { ...kept, status: "error", error: `analysis failed: ${err instanceof Error ? err.message : String(err)}` };
  }
}

/**
 * Run a whole brand study with a small worker pool. Stops starting new calls once the estimated
 * spend would pass the budget; anything not run is counted in `skipped`.
 */
export async function runBrandStudy(config: BrandConfig, engines: EngineId[], deps: BrandRunDeps): Promise<BrandStudy> {
  const now = deps.now ?? (() => new Date());
  const startedAt = now().toISOString();
  const tasks = brandTasks(config, engines);
  const answers: BrandAnswer[] = new Array(tasks.length);
  const saved = new Map((deps.previous ?? []).map((a) => [brandTaskKey(a), a]));
  tasks.forEach((t, i) => {
    const a = saved.get(brandTaskKey(t));
    if (a) answers[i] = a;
  });
  let next = 0;
  let committed = 0;
  let done = 0;
  let skipped = 0;

  async function worker() {
    while (next < tasks.length) {
      const i = next++;
      const t = tasks[i];
      if (answers[i]) continue;
      const est = deps.costOf(t.engine) + (deps.extractCostPence ?? 0);
      if (committed + est > deps.budgetPence) {
        skipped++;
        continue;
      }
      committed += est;
      const a = await askBrandTask(t, config, deps);
      answers[i] = a;
      done++;
      deps.onProgress?.(done, tasks.length, a);
    }
  }
  await Promise.all(Array.from({ length: Math.max(1, deps.concurrency ?? 4) }, worker));

  return {
    version: 1,
    startedAt,
    finishedAt: now().toISOString(),
    mock: Boolean(deps.mock),
    config,
    engines,
    answers: answers.filter(Boolean),
    skipped,
  };
}

/** Estimated cost of a full study before running it, in pence. */
export function estimateStudyPence(
  config: BrandConfig,
  engines: EngineId[],
  costOf: (e: EngineId) => number,
  extractPence = 0,
): number {
  return brandTasks(config, engines).reduce((s, t) => s + costOf(t.engine) + extractPence, 0);
}
