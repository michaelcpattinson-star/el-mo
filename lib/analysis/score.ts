import type { EngineId } from "@/lib/engines/types";

/** One analysed answer. `targetPosition` is null when the business was not named. */
export interface ScoredAnswer {
  engine: EngineId;
  status: "ok" | "error" | "refused";
  targetPosition: number | null;
  /** Other businesses named, in order. */
  others: string[];
}

export interface ScoreSummary {
  /** 0 to 100, position weighted. */
  score: number;
  /** Share of successful answers that name the business, 0 to 1. */
  mentionRate: number;
  answersOk: number;
  answersTotal: number;
  mentionedIn: number;
}

/** Weight for where the business appears: first is best, anywhere is better than absent. */
export function positionWeight(position: number | null): number {
  if (position === null) return 0;
  if (position === 1) return 1;
  if (position <= 3) return 0.7;
  return 0.4;
}

const round = (n: number, dp: number) => Math.round(n * 10 ** dp) / 10 ** dp;

/**
 * Summarise answers. Failed or refused answers are excluded from both numerator and denominator:
 * a failure must never look like "not mentioned".
 */
export function summarise(answers: ScoredAnswer[]): ScoreSummary {
  const ok = answers.filter((a) => a.status === "ok");
  const mentionedIn = ok.filter((a) => a.targetPosition !== null).length;
  if (ok.length === 0) {
    return { score: 0, mentionRate: 0, answersOk: 0, answersTotal: answers.length, mentionedIn: 0 };
  }
  const weighted = ok.reduce((sum, a) => sum + positionWeight(a.targetPosition), 0) / ok.length;
  return {
    score: round(weighted * 100, 2),
    mentionRate: round(mentionedIn / ok.length, 4),
    answersOk: ok.length,
    answersTotal: answers.length,
    mentionedIn,
  };
}

export function summariseByEngine(answers: ScoredAnswer[]): Partial<Record<EngineId, ScoreSummary>> {
  const out: Partial<Record<EngineId, ScoreSummary>> = {};
  for (const engine of new Set(answers.map((a) => a.engine))) {
    out[engine] = summarise(answers.filter((a) => a.engine === engine));
  }
  return out;
}

export interface CompetitorCount {
  name: string;
  mentions: number;
  /** Average position when mentioned (lower is better). */
  avgPosition: number;
}

/**
 * Rank the other businesses by how many answers mention them. Names are grouped by a caller-supplied
 * key (normalised name) so "Harbour Dental" and "Harbour Dental Care" can be merged by the caller.
 */
export function topCompetitors(
  answers: ScoredAnswer[],
  keyOf: (name: string) => string,
  limit = 3,
): CompetitorCount[] {
  const groups = new Map<string, { name: string; mentions: number; positionSum: number }>();
  for (const a of answers) {
    if (a.status !== "ok") continue;
    const seenInAnswer = new Set<string>();
    a.others.forEach((name, i) => {
      const key = keyOf(name);
      if (!key || seenInAnswer.has(key)) return;
      seenInAnswer.add(key);
      const g = groups.get(key) ?? { name, mentions: 0, positionSum: 0 };
      g.mentions++;
      g.positionSum += i + 1;
      groups.set(key, g);
    });
  }
  return [...groups.values()]
    .map((g) => ({ name: g.name, mentions: g.mentions, avgPosition: round(g.positionSum / g.mentions, 2) }))
    .sort((x, y) => y.mentions - x.mentions || x.avgPosition - y.avgPosition || x.name.localeCompare(y.name))
    .slice(0, limit);
}
