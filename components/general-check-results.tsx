import type { CheckResult } from "@/lib/checks/result";
import { ENGINE_IDS, ENGINE_LABELS as LABELS } from "@/lib/engines/types";
import { BuyFullCheck } from "./buy-full-check";

const NEXT_STEPS = [
  ["£50", "How you compare", "These questions asked on every assistant: ChatGPT, Gemini, Perplexity, Claude and more. Who gets named instead of you, and how often, assistant by assistant."],
  ["+£50", "What to do about it", "Why the assistants pick the others, and the 5 changes that would get you named, in order."],
] as const;

/**
 * Results of the free check for any business: one assistant, about ten questions. The tease is the
 * verdict, the names picked instead, and every question with its answer; comparing and fixing are
 * the paid steps shown locked underneath.
 */
export function GeneralCheckResults({
  result,
  contactEmail,
  fullCheckPrice = null,
}: {
  result: CheckResult;
  contactEmail: string | null;
  /** "£50" when payments are switched on, so the first paid step can be bought here. */
  fullCheckPrice?: string | null;
}) {
  const engine = ENGINE_IDS.find((e) => e in result.progress) ?? "gemini";
  const label = LABELS[engine];
  const { business, summary } = result;
  const p = result.progress[engine];
  const done = p ? p.answered + p.failed : 0;

  return (
    <div>
      <p className="label text-xl">
        Free check · {label} · {business.town === "the world" ? "asked worldwide" : `asked from ${business.town}`}
      </p>
      <h1 className="mt-4 text-[2.4rem] sm:text-[4.2rem]">
        Does {label} name <span className="text-[var(--orange-deep)]">{business.name}?</span>
      </h1>

      {!result.done && (
        <div aria-live="polite" className="mt-10 max-w-3xl">
          <p className="text-2xl font-bold">
            Asking {label} {p?.total ?? result.questions.length} questions your customers ask… {done} done
          </p>
          <div className="mt-4 h-4 rounded-full border-[3px] border-[var(--ink)] bg-white">
            <div className="h-full rounded-full bg-[var(--orange)] transition-all" style={{ width: `${p?.total ? Math.round((done / p.total) * 100) : 0}%` }} />
          </div>
        </div>
      )}

      {result.done && result.status === "failed" && (
        <p role="alert" className="mt-10 max-w-3xl rounded-2xl border-[3px] border-[var(--danger)] p-5 text-xl font-semibold text-[var(--danger)]">
          We couldn&apos;t get answers from {label} just now. Please try again in a few minutes.
        </p>
      )}

      {result.done && summary && (
        <section className="mt-10 grid gap-x-6 gap-y-10 lg:grid-cols-2">
          <div className="bubble bg-[var(--peach)] p-8">
            <p className="big text-[4.5rem] leading-none sm:text-[6rem]" data-testid="mentioned">
              {summary.mentionedIn}
              <span className="text-[2.2rem] sm:text-[3rem]"> of {summary.answersOk}</span>
            </p>
            <p className="mt-4 text-2xl font-bold leading-snug">
              {summary.mentionedIn === 0
                ? `${label} didn't name you once.`
                : summary.mentionedIn === summary.answersOk
                  ? `${label} named you every time. Nice.`
                  : `answers from ${label} named you.`}
            </p>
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
              <p className="mt-5 text-xl">{label} didn&apos;t name anyone else either.</p>
            )}
          </div>
        </section>
      )}

      {result.questions.length > 0 && (
        <section className="mt-16 max-w-4xl">
          <h2 className="text-3xl sm:text-4xl">Question by question</h2>
          <ul className="mt-6 grid gap-3" data-testid="questions">
            {result.questions.map((q) => (
              <li key={q.text} className="rounded-2xl border-[3px] border-[var(--ink)] bg-white p-5">
                <p className="text-lg font-bold">
                  &ldquo;{q.text}&rdquo;
                  {q.own && <span className="ml-2 text-base text-[var(--orange-deep)]">yours, not in the score</span>}
                </p>
                <p className="mt-2 text-lg">{questionLine(q)}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {result.done && result.example && (
        <section className="mt-16 max-w-4xl">
          <h2 className="text-3xl sm:text-4xl">What {label} actually said</h2>
          <p className="mt-3 text-lg">Asked: &ldquo;{result.example.prompt}&rdquo;</p>
          <blockquote className="mt-4 whitespace-pre-wrap rounded-2xl bg-[var(--muted)] p-6 text-lg">
            {result.example.text.replace(/\*\*/g, "")}
          </blockquote>
        </section>
      )}

      {result.done && summary && (
        <section className="mt-20">
          <h2 className="text-3xl sm:text-5xl">
            That&apos;s one assistant. <span className="text-[var(--orange-deep)]">Want the rest?</span>
          </h2>
          <ul className="mt-10 grid max-w-5xl gap-x-6 gap-y-9 sm:grid-cols-2">
            {NEXT_STEPS.map(([price, title, body], i) => (
              <li key={title} className={`bubble ${i ? "bubble-right bg-[var(--butter)]" : "bg-white outline outline-[3px] outline-[var(--ink)]"} p-7`}>
                <span className="big text-5xl">{price}</span>
                <span className="mt-5 block text-2xl font-extrabold">{title}</span>
                <span className="mt-2 block text-lg leading-snug">{body}</span>
                {i === 0 && fullCheckPrice ? (
                  <BuyFullCheck runId={result.runId} price={fullCheckPrice} />
                ) : (
                  <span className="label mt-5 block text-lg">Opening soon</span>
                )}
              </li>
            ))}
          </ul>
          {contactEmail && !fullCheckPrice && (
            <p className="mt-10 text-xl">
              Want it now?{" "}
              <a
                className="font-bold underline decoration-2 underline-offset-4"
                href={`mailto:${contactEmail}?subject=${encodeURIComponent(`Full report for ${business.name}`)}`}
              >
                Email us
              </a>{" "}
              and we&apos;ll run it by hand.
            </p>
          )}
          <p className="mt-10 max-w-3xl text-base text-[var(--muted-foreground)]">
            AI answers vary by person, wording and day. This is {summary.answersOk} answers from {label}, not a guarantee of
            what every customer sees.
          </p>
        </section>
      )}
    </div>
  );
}

function questionLine(q: CheckResult["questions"][number]): string {
  if (q.status === "pending") return "Asking…";
  if (q.status === "error") return "No answer this time.";
  if (q.status === "refused") return "The assistant wouldn't answer this one.";
  const others = q.others.length ? q.others.join(", ") : null;
  if (q.position !== null) return `Named you${q.position === 1 ? " first" : ` at number ${q.position}`}.${others ? ` Also named: ${others}.` : ""}`;
  return others ? `Not you. Named: ${others}.` : "Not you, and no one else either.";
}
