import { normalise } from "@/lib/analysis/match";
import { summarise, summariseByEngine, topCompetitors, type ScoredAnswer, type ScoreSummary } from "@/lib/analysis/score";
import { ENGINE_IDS, ENGINE_LABELS, type EngineId } from "@/lib/engines/types";
import type { CheckKind } from "./general";

export { ENGINE_LABELS };

export interface ResultAnswerRow {
  engine: EngineId;
  promptText: string;
  status: "ok" | "error" | "refused";
  rawText: string | null;
  mentions: { entityName: string; position: number; isTarget: boolean }[];
}

/** One question of a general free check, with what the assistant did with it. */
export interface QuestionResult {
  text: string;
  /** The buyer's own question: shown, but not in the score. */
  own: boolean;
  status: "pending" | "ok" | "error" | "refused";
  /** Position the business was named at, or null when it wasn't. */
  position: number | null;
  /** Up to three others named, in order. */
  others: string[];
  /** What each assistant asked did with this question (paid full checks ask several). */
  byEngine: Partial<Record<EngineId, { status: "ok" | "error" | "refused"; position: number | null; others: string[] }>>;
}

export interface CheckResult {
  runId: string;
  /** A paid full check (every assistant) rather than the free one. */
  paid: boolean;
  /** General checks only: which kind of business. Null for clinic checks. */
  kind: CheckKind | null;
  /** General checks only: every question in the order asked, with the result so far. */
  questions: QuestionResult[];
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
  kind?: CheckKind | null;
  /** General checks: the run's own questions. Own questions are shown but kept out of the score. */
  questions?: { text: string; own: boolean }[] | null;
  paid?: boolean;
}): CheckResult {
  const own = new Set((input.questions ?? []).filter((q) => q.own).map((q) => q.text));
  // Own questions never count towards the score, competitors or the quoted answer.
  const answers = input.answers.filter((a) => !own.has(a.promptText));
  const scored: ScoredAnswer[] = answers.map((a) => {
    const target = a.mentions.find((m) => m.isTarget);
    return {
      engine: a.engine,
      status: a.status,
      targetPosition: target ? target.position : null,
      others: a.mentions.filter((m) => !m.isTarget).sort((x, y) => x.position - y.position).map((m) => m.entityName),
    };
  });

  const asked = new Set<EngineId>([...(input.engines ?? ENGINE_IDS), ...input.answers.map((a) => a.engine)]);
  const runEngines = ENGINE_IDS.filter((e) => asked.has(e));
  const progress = Object.fromEntries(
    runEngines.map((e) => {
      // Progress counts every question asked, own ones included.
      const mine = input.answers.filter((a) => a.engine === e);
      return [e, { answered: mine.filter((a) => a.status !== "error").length, failed: mine.filter((a) => a.status === "error").length, total: input.promptsPerEngine }];
    }),
  ) as CheckResult["progress"];

  const done = input.status === "completed" || input.status === "partial" || input.status === "failed";
  const summary = answers.some((a) => a.status === "ok") ? summarise(scored) : null;
  const competitors = topCompetitors(scored, (n) => normalise(n), input.paid ? 10 : 3).map(({ name, mentions }) => ({ name, mentions }));

  // Quote an answer that names competitors but not the business: that is the "ouch" moment.
  // Fall back to any answer that names the business.
  const ok = answers.filter((a) => a.status === "ok" && a.rawText);
  const missing = ok.find((a) => !a.mentions.some((m) => m.isTarget) && a.mentions.length > 0);
  const withYou = ok.find((a) => a.mentions.some((m) => m.isTarget));
  const pick = missing ?? withYou ?? ok[0];

  const failedEngines = done
    ? runEngines.filter((e) => progress[e]!.failed > 0 && progress[e]!.answered === 0)
    : [];

  const read = (a: ResultAnswerRow) => {
    const you = a.mentions.find((m) => m.isTarget);
    return {
      status: a.status,
      position: you ? you.position : null,
      others: a.mentions.filter((m) => !m.isTarget).sort((x, y) => x.position - y.position).map((m) => m.entityName).slice(0, 3),
    };
  };
  const questions: QuestionResult[] = (input.questions ?? []).map((q) => {
    const mine = input.answers.filter((x) => x.promptText === q.text);
    const byEngine = Object.fromEntries(mine.map((a) => [a.engine, read(a)])) as QuestionResult["byEngine"];
    if (mine.length === 0) return { text: q.text, own: q.own, status: "pending", position: null, others: [], byEngine };
    return { text: q.text, own: q.own, ...read(mine[0]), byEngine };
  });

  return {
    runId: input.runId,
    paid: input.paid ?? false,
    kind: input.kind ?? null,
    questions,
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
