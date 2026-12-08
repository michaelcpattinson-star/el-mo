import { type EngineAdapter, type EngineId, EngineError } from "./types";

/** FNV-1a hash, so mock answers are stable for the same engine + prompt. */
export function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

const SURNAMES = ["Harbour", "Parkside", "Oakwood", "Riverside", "Kingsway", "Abbey", "Station Road", "Elm Tree"];
const SUFFIXES = ["Dental Care", "Dental Studio", "Smile Clinic", "Dental & Aesthetics", "Skin Clinic"];

export function mockCompetitors(town: string): string[] {
  const start = hash(town) % SURNAMES.length;
  return Array.from({ length: 5 }, (_, i) => {
    const name = SURNAMES[(start + i) % SURNAMES.length];
    const suffix = SUFFIXES[(start + i * 3) % SUFFIXES.length];
    return i === 0 ? `${town} ${suffix}` : `${name} ${suffix}`;
  });
}

/**
 * Deterministic fake engine used with MOCK_ENGINES=1 (local dev, CI, demos).
 * Names the target business in roughly a third of answers, at varying positions.
 * Prompts containing "[fail]" throw, to exercise error handling.
 */
export function createMockAdapter(id: EngineId, opts: { delayMs?: number } = {}): EngineAdapter {
  return {
    id,
    async ask(prompt, loc, meta) {
      if (opts.delayMs) await new Promise((r) => setTimeout(r, opts.delayMs));
      if (prompt.includes("[fail]")) throw new EngineError(id, "unavailable", "mock failure");
      const h = hash(`${id}:${prompt}:${loc.town}`);
      const names = mockCompetitors(loc.town);
      const count = 3 + (h % 3);
      const picked = names.slice(0, count).sort((a, b) => hash(a + h) - hash(b + h));
      if (meta?.businessName && h % 3 === 0) {
        picked.splice(h % (picked.length + 1), 0, meta.businessName);
      }
      const lines = picked.map(
        (n, i) => `${i + 1}. **${n}**: well reviewed locally for private and cosmetic treatment.`,
      );
      const text = `Here are some options in ${loc.town}:\n\n${lines.join("\n")}\n\nCheck availability and prices directly with each clinic.`;
      const citations = picked
        .slice(0, 2)
        .map((n) => ({ url: `https://example.com/${encodeURIComponent(n)}`, title: n }));
      return {
        text,
        citations,
        searchQueries: [`${prompt.replace(/[?.]$/, "").toLowerCase()}`, `${loc.town} clinic reviews`],
        model: `mock-${id}`,
        costPence: 0,
      };
    },
  };
}
