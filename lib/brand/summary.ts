import { hostOf } from "@/lib/analysis/match";
import { ENGINE_LABELS, type EngineId } from "@/lib/engines/types";
import { otherKey } from "./match";
import type { BrandAnswer, BrandStudy } from "./run";
import { clusterShare, type Interval, wilson } from "./stats";

export interface ShareRow extends Interval {
  named: number;
  answers: number;
}

export interface QuestionRow {
  setId: string;
  question: string;
  overall: ShareRow;
  byEngine: Partial<Record<EngineId, { named: number; answers: number }>>;
  /** Average position when named, or null. */
  avgPosition: number | null;
  /** Most named companies for this question, brand excluded. */
  leaders: { name: string; answers: number }[];
}

export interface CompanyRow {
  name: string;
  isBrand: boolean;
  listed: boolean;
  share: number;
  answers: number;
  avgPosition: number;
}

export interface BrandSummary {
  brand: string;
  category: string;
  mock: boolean;
  dates: { started: string; finished: string };
  engines: EngineId[];
  samples: number;
  totals: { tasks: number; ok: number; error: number; refused: number; skipped: number; costPence: number };
  errorsByEngine: Partial<Record<EngineId, number>>;
  /** Scored sets, all engines. */
  headline: ShareRow;
  /** Scored sets, kill-test engines only (when a kill test is set). */
  /** Kill test over the agreed engines that were actually asked; `missing` lists agreed engines left out. */
  killTest: (ShareRow & { engines: EngineId[]; missing: EngineId[]; target: number; byMonth?: number }) | null;
  notes: string[];
  avgPositionWhenNamed: number | null;
  byEngine: Partial<Record<EngineId, ShareRow>>;
  bySet: {
    id: string;
    label: string;
    scored: boolean;
    overall: ShareRow;
    byEngine: Partial<Record<EngineId, ShareRow>>;
  }[];
  questions: QuestionRow[];
  /** Share of voice on scored sets: brand, every listed competitor, and the top unlisted names. */
  companies: CompanyRow[];
  citedDomains: { domain: string; share: number; answers: number }[];
  searchQueries: { query: string; count: number }[];
  brandFacts: { question: string; answers: { engine: EngineId; text: string }[] }[];
}

const round = (n: number, dp = 2) => Math.round(n * 10 ** dp) / 10 ** dp;

function share(answers: BrandAnswer[], seed: number): ShareRow {
  const byQ = new Map<string, { k: number; n: number }>();
  for (const a of answers) {
    if (a.status !== "ok") continue;
    const key = `${a.setId}:${a.questionIndex}`;
    const c = byQ.get(key) ?? { k: 0, n: 0 };
    c.n++;
    if (a.targetPosition !== null) c.k++;
    byQ.set(key, c);
  }
  const clusters = [...byQ.values()];
  const iv = clusterShare(clusters, { seed });
  return { ...iv, named: clusters.reduce((s, c) => s + c.k, 0), answers: clusters.reduce((s, c) => s + c.n, 0) };
}

function byEngine(answers: BrandAnswer[], engines: EngineId[]): Partial<Record<EngineId, ShareRow>> {
  return Object.fromEntries(
    engines.map((e, i) => [
      e,
      share(
        answers.filter((a) => a.engine === e),
        100 + i,
      ),
    ]),
  );
}

/**
 * Gemini cites through vertexaisearch redirect links whose title is the real site's domain, so use
 * the title there. Everything else uses the link's own host.
 */
export function citationDomain(c: { url: string; title?: string }): string | null {
  const host = hostOf(c.url);
  if (host === "vertexaisearch.cloud.google.com" && c.title && /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(c.title.trim()))
    return c.title
      .trim()
      .toLowerCase()
      .replace(/^www\./, "");
  return host;
}

export function summariseStudy(study: BrandStudy): BrandSummary {
  const { config, engines } = study;
  const all = study.answers;
  const ok = all.filter((a) => a.status === "ok");
  const sets = new Map(config.questionSets.map((s) => [s.id, s]));
  const isScored = (a: BrandAnswer) => sets.get(a.setId)?.scored === true;
  const isRec = (a: BrandAnswer) => sets.get(a.setId)?.kind === "recommendation";
  const scored = all.filter(isScored);
  const scoredOk = scored.filter((a) => a.status === "ok");

  const kt = config.killTest;
  const killTest = kt
    ? {
        ...share(
          scored.filter((a) => kt.engines.includes(a.engine)),
          7,
        ),
        engines: kt.engines.filter((e) => engines.includes(e)),
        missing: kt.engines.filter((e) => !engines.includes(e)),
        target: kt.targetShare,
        ...(kt.byMonth ? { byMonth: kt.byMonth } : {}),
      }
    : null;

  const positions = scoredOk.map((a) => a.targetPosition).filter((p): p is number => p !== null);

  const bySet = config.questionSets
    .filter((s) => s.kind === "recommendation")
    .map((s, i) => {
      const rows = all.filter((a) => a.setId === s.id);
      return {
        id: s.id,
        label: s.label,
        scored: s.scored,
        overall: share(rows, 200 + i),
        byEngine: byEngine(rows, engines),
      };
    });

  const questions: QuestionRow[] = [];
  for (const s of config.questionSets.filter((x) => x.kind === "recommendation")) {
    s.questions.forEach((question, qi) => {
      const rows = ok.filter((a) => a.setId === s.id && a.questionIndex === qi);
      const named = rows.filter((a) => a.targetPosition !== null);
      const per: QuestionRow["byEngine"] = {};
      for (const e of engines) {
        const er = rows.filter((a) => a.engine === e);
        if (er.length) per[e] = { named: er.filter((a) => a.targetPosition !== null).length, answers: er.length };
      }
      const leaders = new Map<string, number>();
      for (const a of rows) {
        const seen = new Set<string>();
        for (const m of a.mentions) {
          if (m.kind === "target") continue;
          const name = m.competitor ?? m.name;
          if (seen.has(name)) continue;
          seen.add(name);
          leaders.set(name, (leaders.get(name) ?? 0) + 1);
        }
      }
      questions.push({
        setId: s.id,
        question,
        overall: { ...wilson(named.length, rows.length), named: named.length, answers: rows.length },
        byEngine: per,
        avgPosition: named.length ? round(named.reduce((t, a) => t + a.targetPosition!, 0) / named.length) : null,
        leaders: [...leaders.entries()]
          .sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]))
          .slice(0, 3)
          .map(([name, answers]) => ({ name, answers })),
      });
    });
  }

  // Share of voice on scored answers.
  const counts = new Map<
    string,
    { name: string; isBrand: boolean; listed: boolean; answers: number; posSum: number }
  >();
  const bump = (key: string, name: string, isBrand: boolean, listed: boolean, pos: number) => {
    const g = counts.get(key) ?? { name, isBrand, listed, answers: 0, posSum: 0 };
    g.answers++;
    g.posSum += pos;
    counts.set(key, g);
  };
  for (const a of scoredOk) {
    const seen = new Set<string>();
    for (const m of a.mentions) {
      const key =
        m.kind === "target" ? "@brand" : m.kind === "competitor" ? `@c:${m.competitor}` : `o:${otherKey(m.name)}`;
      if (seen.has(key) || key === "o:") continue;
      seen.add(key);
      bump(
        key,
        m.kind === "target" ? config.brand.name : (m.competitor ?? m.name),
        m.kind === "target",
        m.kind !== "other",
        m.position,
      );
    }
  }
  for (const c of config.competitors)
    if (!counts.has(`@c:${c.name}`))
      counts.set(`@c:${c.name}`, { name: c.name, isBrand: false, listed: true, answers: 0, posSum: 0 });
  if (!counts.has("@brand"))
    counts.set("@brand", { name: config.brand.name, isBrand: true, listed: true, answers: 0, posSum: 0 });
  const denom = scoredOk.length || 1;
  const toRow = (g: {
    name: string;
    isBrand: boolean;
    listed: boolean;
    answers: number;
    posSum: number;
  }): CompanyRow => ({
    name: g.name,
    isBrand: g.isBrand,
    listed: g.listed,
    share: round(g.answers / denom, 4),
    answers: g.answers,
    avgPosition: g.answers ? round(g.posSum / g.answers) : 0,
  });
  const listedRows = [...counts.values()].filter((g) => g.listed).map(toRow);
  const unlisted = [...counts.values()]
    .filter((g) => !g.listed)
    .map(toRow)
    .sort((x, y) => y.answers - x.answers || x.name.localeCompare(y.name))
    .slice(0, 10);
  const companies = [...listedRows, ...unlisted].sort((x, y) => y.answers - x.answers || x.name.localeCompare(y.name));

  // Sites the engines quote, on recommendation answers.
  const recOk = ok.filter(isRec);
  const domains = new Map<string, number>();
  for (const a of recOk) {
    const seen = new Set<string>();
    for (const c of a.citations) {
      const d = citationDomain(c);
      if (!d || seen.has(d)) continue;
      seen.add(d);
      domains.set(d, (domains.get(d) ?? 0) + 1);
    }
  }
  const citedDomains = [...domains.entries()]
    .sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]))
    .slice(0, 20)
    .map(([domain, n]) => ({ domain, answers: n, share: round(n / (recOk.length || 1), 4) }));

  const queries = new Map<string, number>();
  for (const a of recOk)
    for (const q of new Set(a.searchQueries.map((x) => x.toLowerCase().trim())))
      queries.set(q, (queries.get(q) ?? 0) + 1);
  const searchQueries = [...queries.entries()]
    .sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]))
    .slice(0, 25)
    .map(([query, count]) => ({ query, count }));

  const brandFacts = config.questionSets
    .filter((s) => s.kind === "brand_facts")
    .flatMap((s) =>
      s.questions.map((question, qi) => ({
        question,
        answers: engines.flatMap((engine) => {
          const a = ok.find((x) => x.setId === s.id && x.questionIndex === qi && x.engine === engine && x.text);
          return a ? [{ engine, text: a.text!.slice(0, 1500) }] : [];
        }),
      })),
    );

  const errorsByEngine: BrandSummary["errorsByEngine"] = {};
  for (const a of all) if (a.status === "error") errorsByEngine[a.engine] = (errorsByEngine[a.engine] ?? 0) + 1;

  return {
    brand: config.brand.name,
    category: config.category,
    mock: study.mock,
    dates: { started: study.startedAt, finished: study.finishedAt },
    engines,
    samples: config.samples,
    totals: {
      tasks: all.length + study.skipped,
      ok: ok.length,
      error: all.filter((a) => a.status === "error").length,
      refused: all.filter((a) => a.status === "refused").length,
      skipped: study.skipped,
      costPence: round(all.reduce((s, a) => s + a.costPence, 0)),
    },
    errorsByEngine,
    headline: share(scored, 1),
    killTest,
    notes: study.notes ?? [],
    avgPositionWhenNamed: positions.length ? round(positions.reduce((s, p) => s + p, 0) / positions.length) : null,
    byEngine: byEngine(scored, engines),
    bySet,
    questions,
    companies,
    citedDomains,
    searchQueries,
    brandFacts,
  };
}

export const engineLabel = (e: EngineId) => ENGINE_LABELS[e];
