import Link from "next/link";

const STEPS = [
  ["Are you in the answer?", "Free", "One quick check on ChatGPT or Gemini. You see straight away whether you're named."],
  ["How you compare", "£50", "Every assistant you pick, many more questions, asked from where your customers are. Who's named instead of you."],
  ["What to do about it", "+£50", "Why the assistants pick the others, and five specific changes, in order. Yours to keep."],
  ["We do it for you", "Monthly", "We make the changes, then ask the same questions every month so you can see what moved."],
];

/** The price list, set like a café menu. Prices Michael set on 17 Dec 2026; done-for-you not priced yet. */
export function Pricing() {
  return (
    <div>
      <ul className="space-y-7 border-t-4 border-black pt-7">
        {STEPS.map(([t, p, d]) => (
          <li key={t}>
            <p className="flex items-baseline">
              <span className="serif text-[1.9rem] leading-tight">{t}</span>
              <span className="leader" />
              <span className="serif text-[1.9rem] leading-tight text-[var(--ink)]">{p}</span>
            </p>
            <p className="mt-1.5 max-w-xl text-[var(--muted-foreground)]">{d}</p>
          </li>
        ))}
      </ul>
      <Link href="/start" className="mt-8 inline-block font-semibold underline underline-offset-4">
        Start with the free check
      </Link>
    </div>
  );
}
