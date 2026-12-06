import { isSameBusiness } from "@/lib/analysis/match";
import type { EngineId } from "@/lib/engines/types";

export interface HistoryRow {
  run_id: string;
  run_at: string;
  engine: EngineId | null;
  score: number;
  mention_rate: number;
  answers_ok: number;
}

export interface TrendPoint {
  runId: string;
  at: string;
  mentionRate: number;
  score: number;
  answersOk: number;
  /** True when an engine's model version changed since the previous run. */
  modelChanged: boolean;
}

/** Overall trend, oldest first, with model-change markers. */
export function buildTrend(rows: HistoryRow[], modelsByRun: Record<string, string[]>): TrendPoint[] {
  const overall = rows.filter((r) => r.engine === null).sort((a, b) => a.run_at.localeCompare(b.run_at));
  let previous: string | null = null;
  return overall.map((r) => {
    const models = (modelsByRun[r.run_id] ?? []).slice().sort().join("|");
    const changed = previous !== null && models !== "" && models !== previous;
    if (models) previous = models;
    return { runId: r.run_id, at: r.run_at, mentionRate: Number(r.mention_rate), score: Number(r.score), answersOk: r.answers_ok, modelChanged: changed };
  });
}

export function latestByEngine(rows: HistoryRow[]): Partial<Record<EngineId, HistoryRow>> {
  const out: Partial<Record<EngineId, HistoryRow>> = {};
  for (const r of [...rows].sort((a, b) => a.run_at.localeCompare(b.run_at))) {
    if (r.engine) out[r.engine] = r;
  }
  return out;
}

export interface CompetitorShare {
  name: string;
  isYou: boolean;
  mentions: number;
}

/**
 * How often the client and each tracked competitor were named in the latest run's successful answers.
 * Competitor names are matched with the same fuzzy matcher used for the client.
 */
export function competitorShares(
  you: { name: string; town: string },
  competitors: { name: string; website: string | null }[],
  answers: { mentions: { entityName: string; isTarget: boolean }[] }[],
): CompetitorShare[] {
  const rows: CompetitorShare[] = [
    { name: you.name, isYou: true, mentions: answers.filter((a) => a.mentions.some((m) => m.isTarget)).length },
    ...competitors.map((c) => ({
      name: c.name,
      isYou: false,
      mentions: answers.filter((a) => a.mentions.some((m) => !m.isTarget && isSameBusiness({ name: m.entityName }, { name: c.name, town: you.town, website: c.website }))).length,
    })),
  ];
  return rows.sort((a, b) => b.mentions - a.mentions || Number(b.isYou) - Number(a.isYou));
}
