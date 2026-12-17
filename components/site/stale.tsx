/**
 * Why a one-off check isn't the end of it. General facts about how AI answers behave, no figures,
 * so nothing here needs a source we can't show.
 */
const WHY: [string, string][] = [
  ["The assistants change", "ChatGPT, Gemini and the rest are updated all the time, and each update can change who they name."],
  ["Your rivals change", "A competitor gets a run of good reviews or rewrites their website, and next month they're the answer."],
  ["The answer changes anyway", "Ask the same question twice and you can get different names. One answer tells you very little. Asking every month shows the trend."],
];

export function Stale() {
  return (
    <section aria-labelledby="stale-heading" className="px-5 py-20 sm:px-8">
      <h2 id="stale-heading" className="max-w-6xl text-4xl sm:text-7xl">
        AI answers don&apos;t stay put. <span className="text-[var(--orange-deep)]">So we keep asking.</span>
      </h2>
      <p className="mt-6 max-w-3xl text-xl leading-snug text-[var(--muted-foreground)] sm:text-2xl">
        A check tells you where you stood on the day we ran it. Three things move it after that.
      </p>
      <ul className="mt-12 grid gap-x-5 gap-y-10 lg:grid-cols-3">
        {WHY.map(([t, d], i) => (
          <li key={t} className={`bubble ${i % 2 ? "bubble-right" : ""} p-7 ${i === 1 ? "bg-[var(--sky-soft)]" : "bg-[var(--peach)]"}`}>
            <span className="big block text-2xl sm:text-3xl">{t}</span>
            <span className="mt-3 block text-lg leading-snug sm:text-xl">{d}</span>
          </li>
        ))}
      </ul>
      <p className="mt-12 max-w-3xl text-xl font-semibold leading-snug sm:text-2xl">
        That&apos;s what the monthly plan is for. Same questions, every assistant, every month, and a person who acts on
        what changed.
      </p>
    </section>
  );
}
