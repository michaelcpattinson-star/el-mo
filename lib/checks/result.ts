import { normalise } from "@/lib/analysis/match";
import { summarise, summariseByEngine, topCompetitors, type ScoredAnswer, type ScoreSummary } from "@/lib/analysis/score";
import { ENGINE_IDS, ENGINE_LABELS, type EngineId } from "@/lib/engines/types";

export { ENGINE_LABELS };

export interface ResultAnswerRow {
  engine: EngineId;
  promptText: string;
  status: "ok" | "error" | "refused";
  rawText: string | null;
  mentions: { entityName: string; position: number; isTarget: boolean }[];
}

export interface CheckResult {
  runId: string;
  status: "queued" | "running" | "completed" | "partial" | "failed";
  done: boolean;
  business: { name: string; town: string };
  /** One entry per engine asked in this run, in ENGINE_IDS order. */
  progress: Partial<Record<EngineId, { answered: number; failed: number; total: number }>>;
  summary: ScoreSummary | null;
  byEngine: Partial<Record<EngineId, ScoreSummary>>;
  competitors: { name: string; mentions: number }[];
  example: { engine: EngineId; prompt: string; text: string; mentionsYou: boolean } | null;
  failedEngines: EngineId[];
}

/** Turn stored answers into what the results page shows. Pure, so it is unit tested. */
export function buildCheckResult(input: {
  runId: string;
  status: CheckResult["status"];
  business: { name: string; town: string };
  promptsPerEngine: number;
  answers: ResultAnswerRow[];
  /** Engines this run asks. Engines that already answered are always included. Defaults to all. */
  engines?: readonly EngineId[];
}): CheckResult {
  const { answers } = input;
  const scored: ScoredAnswer[] = answers.map((a) => {
    const target = a.mentions.find((m) => m.isTarget);
    return {
      engine: a.engine,
      status: a.status,
      targetPosition: target ? target.position : null,
      others: a.mentions.filter((m) => !m.isTarget).sort((x, y) => x.position - y.position).map((m) => m.entityName),
    };
  });

  const asked = new Set<EngineId>([...(input.engines ?? ENGINE_IDS), ...answers.map((a) => a.engine)]);
  const runEngines = ENGINE_IDS.filter((e) => asked.has(e));
  const progress = Object.fromEntries(
    runEngines.map((e) => {
      const mine = answers.filter((a) => a.engine === e);
      return [e, { answered: mine.filter((a) => a.status !== "error").length, failed: mine.filter((a) => a.status === "error").length, total: input.promptsPerEngine }];
    }),
  ) as CheckResult["progress"];

  const done = input.status === "completed" || input.status === "partial" || input.status === "failed";
  const summary = answers.some((a) => a.status === "ok") ? summarise(scored) : null;
  const competitors = topCompetitors(scored, (n) => normalise(n), 3).map(({ name, mentions }) => ({ name, mentions }));

  // Quote an answer that names competitors but not the business: that is the "ouch" moment.
  // Fall back to any answer that names the business.
  const ok = answers.filter((a) => a.status === "ok" && a.rawText);
  const missing = ok.find((a) => !a.mentions.some((m) => m.isTarget) && a.mentions.length > 0);
  const withYou = ok.find((a) => a.mentions.some((m) => m.isTarget));
  const pick = missing ?? withYou ?? ok[0];

  const failedEngines = done
    ? runEngines.filter((e) => progress[e]!.failed > 0 && progress[e]!.answered === 0)
    : [];

  return {
    runId: input.runId,
    status: input.status,
    done,
    business: input.business,
    progress,
    summary,
    byEngine: summary ? summariseByEngine(scored) : {},
    competitors,
    example: pick
      ? { engine: pick.engine, prompt: pick.promptText, text: pick.rawText!, mentionsYou: pick.mentions.some((m) => m.isTarget) }
      : null,
    failedEngines,
  };
}
