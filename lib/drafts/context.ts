import type { EngineId } from "@/lib/engines/types";

/** One stored answer from the client's latest tracking run, as the drafter needs it. */
export interface DraftAnswer {
  engine: EngineId;
  promptText: string;
  status: "ok" | "error" | "refused";
  searchQueries: string[];
  citations: { url: string; title?: string }[];
  mentions: { entityName: string; isTarget: boolean }[];
}

export interface DraftContext {
  clinic: { name: string; town: string; type: "dental" | "aesthetics"; website: string | null };
  /** Searches the assistants ran before answering, most frequent first. */
  topSearches: { query: string; count: number }[];
  /** Patient questions where the clinic was not named by any engine that answered. */
  missedQuestions: string[];
  /** Clinics named instead, most often first. */
  competitors: { name: string; count: number }[];
  /** Sites the assistants quoted in answers that named a competitor but not the clinic. */
  quotedSites: { domain: string; count: number }[];
}

const domainOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
};

function tally(items: string[], key: (s: string) => string = (s) => s.toLowerCase()) {
  const counts = new Map<string, { label: string; count: number }>();
  for (const s of items) {
    const k = key(s);
    const cur = counts.get(k);
    if (cur) cur.count++;
    else counts.set(k, { label: s, count: 1 });
  }
  return [...counts.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

/** Boil a run's answers down to what the drafts should act on. Pure, so it is unit tested. */
export function buildDraftContext(clinic: DraftContext["clinic"], answers: DraftAnswer[]): DraftContext {
  const ok = answers.filter((a) => a.status === "ok");
  const ownDomain = clinic.website
    ? domainOf(/^https?:\/\//.test(clinic.website) ? clinic.website : `https://${clinic.website}`)
    : null;

  const byQuestion = new Map<string, boolean>();
  for (const a of ok)
    byQuestion.set(a.promptText, (byQuestion.get(a.promptText) ?? false) || a.mentions.some((m) => m.isTarget));

  const withoutYou = ok.filter((a) => !a.mentions.some((m) => m.isTarget) && a.mentions.length > 0);
  const sites = withoutYou.flatMap((a) => [
    ...new Set(a.citations.map((c) => domainOf(c.url)).filter((d): d is string => !!d && d !== ownDomain)),
  ]);

  return {
    clinic,
    topSearches: tally(ok.flatMap((a) => a.searchQueries))
      .slice(0, 15)
      .map((t) => ({ query: t.label, count: t.count })),
    missedQuestions: [...byQuestion].filter(([, named]) => !named).map(([q]) => q),
    competitors: tally(ok.flatMap((a) => a.mentions.filter((m) => !m.isTarget).map((m) => m.entityName)))
      .slice(0, 5)
      .map((t) => ({ name: t.label, count: t.count })),
    quotedSites: tally(sites)
      .slice(0, 8)
      .map((t) => ({ domain: t.label, count: t.count })),
  };
}
