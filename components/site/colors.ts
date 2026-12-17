/** The brights, in the order big lines cycle through them. */
export const BRIGHTS = [
  "var(--c-red)",
  "var(--c-yellow)",
  "var(--c-violet)",
  "var(--c-orange)",
  "var(--c-green)",
  "var(--c-pink)",
] as const;

export const bright = (i: number) => BRIGHTS[i % BRIGHTS.length];
