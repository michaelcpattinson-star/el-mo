import { createClaudeExtractor, createHeuristicExtractor } from "@/lib/analysis/extract";
import { createRunRepo } from "@/lib/db/run-repo";
import { serviceDb } from "@/lib/db/service";
import { getEngines, ENGINE_IDS, type EngineId } from "@/lib/engines";
import { env } from "@/lib/env";
import { askAndAnalyse, batchFitsBudget, buildTasks, chunk, finalise, type AnswerRecord } from "@/lib/runs/execute";
import { track } from "@/lib/analytics-server";
import { inngest } from "./client";

export const RUN_REQUESTED = "run/requested";

/** Max engine calls in flight per run (spread across the three engines). */
const BATCH_SIZE = 9;

/**
 * Execute a run: ask every prompt on every engine, analyse each answer, save as we go, then score.
 * Each engine call is its own step, so a crash resumes without paying for answers twice.
 */
export const runExecute = inngest.createFunction(
  {
    id: "run-execute",
    triggers: [{ event: RUN_REQUESTED }],
    retries: 2,
    // Protect provider rate limits and our budget: at most 5 runs at once across the app.
    concurrency: { limit: 5 },
  },
  async ({ event, step }) => {
    const runId = String(event.data.runId);
    const e = env();
    const repo = createRunRepo(serviceDb());

    const loaded = await step.run("load", () => repo.loadRun(runId));
    if (!loaded) return { skipped: "run not found" };
    if (loaded.run.status === "completed" || loaded.run.status === "partial") return { skipped: "already finished" };
    await step.run("mark-running", () => repo.markRunning(runId));

    const engines = getEngines(e);
    const extractor = e.MOCK_ENGINES ? createHeuristicExtractor() : createClaudeExtractor({ model: e.ANALYSIS_MODEL });
    const costOf = (engine: EngineId) =>
      e.MOCK_ENGINES ? 0 : { openai: e.OPENAI_COST_PENCE, gemini: e.GEMINI_COST_PENCE, perplexity: e.PERPLEXITY_COST_PENCE }[engine];
    const target = { name: loaded.business.name, town: loaded.business.town, website: loaded.business.website };
    const tasks = buildTasks(loaded.prompts, [...ENGINE_IDS]);

    const records: AnswerRecord[] = [];
    let spent = 0;
    for (const [b, batch] of chunk(tasks, BATCH_SIZE).entries()) {
      if (!batchFitsBudget(spent, batch, costOf, e.RUN_BUDGET_PENCE)) break;
      const results = await Promise.all(
        batch.map((task, i) =>
          step.run(`ask-${b}-${i}-${task.engine}`, async () => {
            const record = await askAndAnalyse(task, { town: loaded.business.town }, {
              engines,
              extractor,
              target,
              mock: e.MOCK_ENGINES,
            });
            await repo.saveAnswer({ ...record, runId, targetBusinessId: loaded.business.id });
            return record;
          }),
        ),
      );
      records.push(...(results as AnswerRecord[]));
      spent += results.reduce((sum, r) => sum + r.costPence, 0);
    }

    const outcome = finalise(records, tasks.length);
    await step.run("finish", () => repo.finishRun(runId, outcome));
    await step.run("analytics", async () => {
      const type = loaded.run.type;
      const engines_ok = Object.values(outcome.byEngine).filter((s) => s && s.answersOk > 0).length;
      const common = { status: outcome.status, run_type: type, score: Math.round(outcome.overall.score), mention_rate: outcome.overall.mentionRate };
      // Prospects are tracked by run id (the free-check funnel); clients by business id.
      const who = type === "free_check" ? runId : loaded.business.id;
      await track(type === "free_check" ? "check_completed" : "weekly_run_completed", who, { ...common, engines_ok });
      await track("api_cost_recorded", who, { run_type: type, status: outcome.status, cost_pence: outcome.costPence });
    });
    return { runId, status: outcome.status, score: outcome.overall.score, costPence: outcome.costPence };
  },
);
