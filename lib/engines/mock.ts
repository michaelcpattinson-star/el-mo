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
      if (!loc.town) return mockBrandAnswer(id, prompt, meta);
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

/** Spread FNV's bits so nearby prompts give unrelated picks (murmur3 finaliser). */
function mix(h: number): number {
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

const MOCK_REVIEW_SITES = ["g2.com", "capterra.co.uk", "getapp.co.uk", "softwareadvice.co.uk", "techradar.com"];

/**
 * Brand mode mock (no town): a national "best software" style answer drawn from the configured
 * competitors. Names the brand in roughly a quarter of answers, and repeats of the same question
 * differ, as real engines do.
 */
function mockBrandAnswer(id: EngineId, prompt: string, meta: Parameters<EngineAdapter["ask"]>[2]) {
  const h = mix(hash(`${id}:${prompt}:${meta?.sample ?? 0}`));
  if (meta?.businessName && prompt.toLowerCase().includes(meta.businessName.toLowerCase())) {
    // A question about the brand itself: describe it, as engines do.
    return {
      text: `**${meta.businessName}** is an online booking platform used by businesses to take customer appointments. (Simulated answer.)`,
      citations: [{ url: `https://www.${MOCK_REVIEW_SITES[h % 5]}/reviews`, title: MOCK_REVIEW_SITES[h % 5] }],
      searchQueries: [prompt.replace(/[?.]$/, "").toLowerCase()],
      model: `mock-${id}`,
      costPence: 0,
    };
  }
  const pool = meta?.competitors?.length ? meta.competitors : ["Acme Booking", "Globex Scheduling", "Initech Appointments"];
  const count = Math.min(pool.length, 3 + (h % 4));
  const picked = [...pool].sort((a, b) => hash(a + h) - hash(b + h)).slice(0, count);
  if (meta?.businessName && (h >>> 4) % 4 === 0) picked.splice((h >>> 8) % (picked.length + 1), 0, meta.businessName);
  const lines = picked.map((n, i) => `${i + 1}. **${n}**: a well-known option with good reviews from UK businesses.`);
  const sites = [MOCK_REVIEW_SITES[h % 5], MOCK_REVIEW_SITES[(h >>> 12) % 5]];
  return {
    text: `Here are some options worth comparing:\n\n${lines.join("\n")}\n\nCompare pricing and integrations before choosing.`,
    citations: [...new Set(sites)].map((d) => ({ url: `https://www.${d}/categories/appointment-scheduling`, title: d })),
    searchQueries: [prompt.replace(/[?.]$/, "").toLowerCase(), "best appointment scheduling software uk 2026"],
    model: `mock-${id}`,
    costPence: 0,
  };
}
