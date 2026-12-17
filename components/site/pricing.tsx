import Link from "next/link";

const STEPS = [
  {
    price: "Free",
    title: "Are you in the answer?",
    body: "One quick check on ChatGPT or Gemini, with the questions your customers ask. You see straight away whether you're named.",
    cta: "Start free",
  },
  {
    price: "£50",
    title: "How you compare",
    body: "Every assistant you pick, many more questions, asked from where your customers are. Who gets named instead of you, and how often.",
    cta: null,
  },
  {
    price: "+£50",
    title: "What to do about it",
    body: "Why the assistants pick the others, and five specific things you could change, in order. Yours to keep, whether or not you use us.",
    cta: null,
  },
  {
    price: "Monthly",
    title: "We do it for you",
    body: "We make the changes, then ask the same questions every month so you can see what moved. Priced to the size of the job.",
    cta: null,
  },
];

/** The pricing ladder. Prices are the ones Michael set on 17 Dec 2026; done-for-you isn't priced yet. */
export function Pricing() {
  return (
    <ol className="grid gap-px overflow-hidden rounded-[1.4rem] border border-foreground/15 bg-foreground/15 sm:grid-cols-2 lg:grid-cols-4">
      {STEPS.map((s, i) => (
        <li key={s.title} className={`flex flex-col p-6 ${i === 0 ? "bg-[var(--highlight)]" : "bg-[#fffef9]"}`}>
          <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Step {i + 1}</p>
          <p className="font-display mt-4 text-5xl">{s.price}</p>
          <h3 className="mt-3 text-xl">{s.title}</h3>
          <p className="mt-2 flex-1 text-[0.95rem] leading-relaxed text-muted-foreground">{s.body}</p>
          {s.cta && (
            <Link
              href="/start"
              className="mt-6 inline-flex min-h-11 w-fit items-center rounded-full bg-[var(--ink-green)] px-5 font-medium text-[var(--primary-foreground)] hover:bg-black"
            >
              {s.cta} →
            </Link>
          )}
        </li>
      ))}
    </ol>
  );
}
