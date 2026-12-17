import type { CheckResult, QuestionResult } from "@/lib/checks/result";
import { ENGINE_IDS, ENGINE_LABELS as LABELS, type EngineId } from "@/lib/engines/types";

/**
 * Results of the paid full check: the free check's questions asked on every assistant. Shows the
 * verdict across all of them, each assistant on its own, everyone named instead, and the
 * question-by-assistant grid. The "what to do about it" step comes after.
 */
export function FullCheckResults({ result, contactEmail }: { result: CheckResult; contactEmail: string | null }) {
  const engines = ENGINE_IDS.filter((e) => e in result.progress);
  const { business, summary } = result;
  const total = engines.reduce((n, e) => n + (result.progress[e]?.total ?? 0), 0);
  const done = engines.reduce((n, e) => n + (result.progress[e]?.answered ?? 0) + (result.progress[e]?.failed ?? 0), 0);

  return (
    <div>
      <p className="label text-xl">
        Full comparison · {engines.length} assistants · asked from {business.town}
      </p>
      <h1 className="mt-4 text-[2.4rem] sm:text-[4.2rem]">
        Which AI assistants name <span className="text-[var(--orange-deep)]">{business.name}?</span>
      </h1>

      {!result.done && (
        <div aria-live="polite" className="mt-10 max-w-3xl">
          <p className="text-2xl font-bold">
            Asking {engines.length} assistants your questions… {done} of {total} answers in
          </p>
          <div className="mt-4 h-4 rounded-full border-[3px] border-[var(--ink)] bg-white">
            <div className="h-full rounded-full bg-[var(--orange)] transition-all" style={{ width: `${total ? Math.round((done / total) * 100) : 0}%` }} />
          </div>
          <p className="mt-3 text-lg">This takes a few minutes. You can leave this page: we&apos;ve emailed you the link.</p>
        </div>
      )}

      {result.done && result.status === "failed" && (
        <p role="alert" className="mt-10 max-w-3xl rounded-2xl border-[3px] border-[var(--danger)] p-5 text-xl font-semibold text-[var(--danger)]">
          We couldn&apos;t get answers from the assistants this time. {contactEmail ? `Email ${contactEmail}` : "Email us"} and we&apos;ll run it again or refund you.
        </p>
      )}

      {summary && (
        <section className="mt-10 grid gap-x-6 gap-y-10 lg:grid-cols-2">
          <div className="bubble bg-[var(--peach)] p-8">
            <p className="big text-[4.5rem] leading-none sm:text-[6rem]" data-testid="mentioned">
              {summary.mentionedIn}
              <span className="text-[2.2rem] sm:text-[3rem]"> of {summary.answersOk}</span>
            </p>
            <p className="mt-4 text-2xl font-bold leading-snug">answers across every assistant named you.</p>
            <ul className="mt-6 grid gap-3" data-testid="by-engine">
              {engines.map((e) => {
                const s = result.byEngine[e];
                const rate = s && s.answersOk ? s.mentionedIn / s.answersOk : 0;
                return (
                  <li key={e} className="text-lg">
                    <div className="flex items-baseline justify-between gap-4">
                      <span className="font-bold">{LABELS[e]}</span>
                      <span className="whitespace-nowrap">{s ? `${s.mentionedIn} of ${s.answersOk}` : result.failedEngines.includes(e) ? "no answers" : "asking…"}</span>
                    </div>
                    <div className="mt-1 h-3 rounded-full border-2 border-[var(--ink)] bg-white">
                      <div className="h-full rounded-full bg-[var(--orange)]" style={{ width: `${Math.round(rate * 100)}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="bubble bubble-right bg-[var(--sky-soft)] p-8">
            <h2 className="text-2xl sm:text-3xl">Named instead of you</h2>
            {result.competitors.length > 0 ? (
              <ol className="mt-5 grid gap-3" data-testid="competitors">
                {result.competitors.map((c, i) => (
                  <li key={c.name} className="flex items-baseline justify-between gap-4 text-xl">
                    <span className="font-bold">
                      {i + 1}. {c.name}
                    </span>
                    <span className="shrink-0 whitespace-nowrap text-base">in {c.mentions} {c.mentions === 1 ? "answer" : "answers"}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-5 text-xl">No one else was named either.</p>
            )}
          </div>
        </section>
      )}

      {result.questions.length > 0 && (
        <section className="mt-16">
          <h2 className="text-3xl sm:text-4xl">Question by question</h2>
          <p className="mt-2 text-lg">Where each assistant put you. A dash means you weren&apos;t named.</p>
          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[40rem] border-separate border-spacing-y-2 text-left text-lg" data-testid="grid">
              <thead>
                <tr>
                  <th scope="col" className="pr-4 font-bold">Question</th>
                  {engines.map((e) => (
                    <th key={e} scope="col" className="px-2 text-center font-bold">{LABELS[e]}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {result.questions.map((q) => (
                  <tr key={q.text} className="bg-white">
                    <th scope="row" className="rounded-l-2xl border-y-[3px] border-l-[3px] border-[var(--ink)] p-4 font-semibold">
                      &ldquo;{q.text}&rdquo;
                      {q.own && <span className="ml-2 text-base text-[var(--orange-deep)]">yours, not in the score</span>}
                    </th>
                    {engines.map((e, i) => (
                      <td key={e} className={`border-y-[3px] border-[var(--ink)] p-4 text-center ${i === engines.length - 1 ? "rounded-r-2xl border-r-[3px]" : ""}`}>
                        {cell(q, e)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {result.done && result.example && (
        <section className="mt-16 max-w-4xl">
          <h2 className="text-3xl sm:text-4xl">What {LABELS[result.example.engine]} actually said</h2>
          <p className="mt-3 text-lg">Asked: &ldquo;{result.example.prompt}&rdquo;</p>
          <blockquote className="mt-4 whitespace-pre-wrap rounded-2xl bg-[var(--muted)] p-6 text-lg">{result.example.text.replace(/\*\*/g, "")}</blockquote>
        </section>
      )}

      {result.done && summary && (
        <section className="mt-20">
          <div className="bubble bubble-right max-w-3xl bg-[var(--butter)] p-7">
            <span className="big text-5xl">+£50</span>
            <span className="mt-5 block text-2xl font-extrabold">What to do about it</span>
            <span className="mt-2 block text-lg leading-snug">Why the assistants pick the others, and the 5 changes that would get you named, in order.</span>
            <span className="label mt-5 block text-lg">Opening soon</span>
          </div>
          {contactEmail && (
            <p className="mt-10 text-xl">
              Questions about your report?{" "}
              <a className="font-bold underline decoration-2 underline-offset-4" href={`mailto:${contactEmail}?subject=${encodeURIComponent(`Full comparison for ${business.name}`)}`}>
                Email us
              </a>
              .
            </p>
          )}
          <p className="mt-10 max-w-3xl text-base text-[var(--muted-foreground)]">
            AI answers vary by person, wording and day. This is {summary.answersOk} answers from {engines.length} assistants, not a guarantee of what every customer sees.
          </p>
        </section>
      )}
    </div>
  );
}

function cell(q: QuestionResult, e: EngineId): string {
  const a = q.byEngine[e];
  if (!a) return "…";
  if (a.status === "error") return "no answer";
  if (a.status === "refused") return "refused";
  return a.position === null ? "–" : a.position === 1 ? "1st" : `#${a.position}`;
}
