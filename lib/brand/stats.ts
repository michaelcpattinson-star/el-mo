/**
 * Statistics for share of answers. Repeats of the same question are not independent (an engine
 * tends to give similar answers to the same question), so intervals for a whole question set are
 * worked out by resampling questions, not answers.
 */

export interface Interval {
  /** Point estimate, 0 to 1. */
  share: number;
  low: number;
  high: number;
}

/** Wilson score interval for k successes in n trials (95% by default). Used for single questions. */
export function wilson(k: number, n: number, z = 1.96): Interval {
  if (n === 0) return { share: 0, low: 0, high: 0 };
  const p = k / n;
  const denom = 1 + (z * z) / n;
  const centre = (p + (z * z) / (2 * n)) / denom;
  const half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / denom;
  return { share: p, low: Math.max(0, centre - half), high: Math.min(1, centre + half) };
}

/** Small seeded PRNG so reports are reproducible. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Share of answers with a 95% interval from a cluster bootstrap over questions.
 * `clusters` holds, per question, how many usable answers named the brand (k) out of n.
 */
export function clusterShare(
  clusters: { k: number; n: number }[],
  opts: { iterations?: number; seed?: number } = {},
): Interval {
  const used = clusters.filter((c) => c.n > 0);
  const K = used.reduce((s, c) => s + c.k, 0);
  const N = used.reduce((s, c) => s + c.n, 0);
  if (N === 0) return { share: 0, low: 0, high: 0 };
  if (used.length === 1) return wilson(K, N);
  const iterations = opts.iterations ?? 2000;
  const rand = mulberry32(opts.seed ?? 42);
  const draws: number[] = [];
  for (let i = 0; i < iterations; i++) {
    let k = 0;
    let n = 0;
    for (let j = 0; j < used.length; j++) {
      const c = used[Math.floor(rand() * used.length)];
      k += c.k;
      n += c.n;
    }
    draws.push(k / n);
  }
  draws.sort((a, b) => a - b);
  const at = (q: number) => draws[Math.min(draws.length - 1, Math.max(0, Math.floor(q * draws.length)))];
  return { share: K / N, low: at(0.025), high: at(0.975) };
}
