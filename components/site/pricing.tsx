import { PrimaryCta } from "./cta";

const STEPS = [
  ["Free", "Are you in the answer?", "One quick check on ChatGPT or Gemini. You see straight away whether you're named.", "bg-[var(--peach)]"],
  ["£50", "How you compare", "Every assistant you pick, lots more questions, asked from where your customers are. Who gets named instead of you.", "bg-white"],
  ["+£50", "What to do about it", "Why the assistants pick the others, and 5 changes to make, in order. Yours to keep.", "bg-[var(--sky-soft)]"],
  ["Monthly", "We do it for you", "We make the changes, then ask the same questions every month so you can see what moved.", "bg-white"],
];

/** The four steps as four bubbles. Prices Michael set on 17 Dec 2026; monthly not priced yet. */
export function Pricing() {
  return (
    <div>
      <ul className="grid gap-x-5 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map(([p, t, d, bg], i) => (
          <li key={t} className={`bubble ${i % 2 ? "bubble-right" : ""} flex flex-col p-7 text-[var(--ink)] ${bg}`}>
            <span className="big text-5xl">{p}</span>
            <span className="mt-6 block text-2xl font-extrabold leading-tight">{t}</span>
            <span className="mt-2 block text-lg leading-snug">{d}</span>
          </li>
        ))}
      </ul>
      <div className="mt-14">
        <PrimaryCta>Start free</PrimaryCta>
      </div>
    </div>
  );
}
