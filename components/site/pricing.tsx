import { PrimaryCta } from "./cta";
import { bright } from "./colors";

const STEPS = [
  ["Free", "Are you in the answer?", "One quick check on ChatGPT or Gemini. You see straight away whether you're named."],
  ["£50", "How you compare", "Every assistant you pick, lots more questions, asked from where your customers are. Who gets named instead of you."],
  ["+£50", "What to do about it", "Why the assistants pick the others, and 5 changes to make, in order. Yours to keep."],
  ["Monthly", "We do it for you", "We make the changes, then ask the same questions every month so you can see what moved."],
];

/** The price list as a run of big coloured prices. Prices Michael set on 17 Dec 2026. */
export function Pricing() {
  return (
    <div>
      <ul className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
        {STEPS.map(([p, t, d], i) => (
          <li key={t} className="grid gap-x-10 gap-y-2 py-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] md:items-center">
            <span className="big text-6xl sm:text-8xl" style={{ color: bright(i + 1) }}>
              {p}
            </span>
            <span>
              <span className="block text-2xl font-extrabold sm:text-3xl">{t}</span>
              <span className="mt-1 block text-lg text-[var(--muted-foreground)]">{d}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-10">
        <PrimaryCta>Start free</PrimaryCta>
      </div>
    </div>
  );
}
