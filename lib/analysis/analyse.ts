import type { EngineId } from "@/lib/engines/types";
import type { Extractor, NamedBusiness } from "./extract";
import { isSameBusiness, type KnownBusiness } from "./match";
import type { ScoredAnswer } from "./score";

export interface MentionRow {
  entityName: string;
  position: number;
  isTarget: boolean;
  url: string | null;
}

export interface AnalysedAnswer {
  scored: ScoredAnswer;
  mentions: MentionRow[];
}

/** Extract businesses from one successful answer and work out where the target appears. */
export async function analyseAnswer(
  engine: EngineId,
  answer: { text: string; citations: { url: string; title?: string }[] },
  target: KnownBusiness,
  extractor: Extractor,
): Promise<AnalysedAnswer> {
  const named: NamedBusiness[] = await extractor.extract(answer.text, answer.citations);
  const mentions: MentionRow[] = named.map((b) => ({
    entityName: b.name,
    position: b.position,
    isTarget: isSameBusiness({ name: b.name, url: b.url }, target),
    url: b.url,
  }));
  const targetRow = mentions.find((m) => m.isTarget);
  return {
    mentions,
    scored: {
      engine,
      status: "ok",
      targetPosition: targetRow ? targetRow.position : null,
      others: mentions.filter((m) => !m.isTarget).map((m) => m.entityName),
    },
  };
}
