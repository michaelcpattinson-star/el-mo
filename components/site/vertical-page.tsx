import { AnswerCard } from "./answer-card";
import { Catchment } from "./catchment";
import { PrimaryCta, SecondaryCta } from "./cta";
import { Pricing } from "./pricing";
import type { Vertical } from "@/lib/site/verticals";

function Fill({ text }: { text: string }) {
  const parts = text.split(/(\{[a-z]+\})/);
  return (
    <>
      {parts.map((p, i) =>
        /^\{[a-z]+\}$/.test(p) ? (
          <span key={i} className="whitespace-nowrap rounded bg-[var(--highlight)] px-1">
            {p === "{place}" ? "your area" : `your ${p.slice(1, -1)}`}
          </span>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

/** One page per kind of business. Same shape, different questions, reach and examples. */
export function VerticalPage({ v }: { v: Vertical }) {
  return (
    <>
      <section className={`border-b-2 border-foreground ${v.tone}`}>
        <div className="mx-auto grid max-w-6xl gap-12 px-5 pb-20 pt-14 sm:pt-20 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-center">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.18em]">{v.kicker}</p>
            <h1 className="mt-6 text-[2.9rem] leading-[0.92] sm:text-[4.2rem]">{v.headline}</h1>
            <p className="mt-7 max-w-xl text-lg leading-relaxed">{v.lede}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <PrimaryCta />
              <SecondaryCta href="#questions">See the questions</SecondaryCta>
            </div>
          </div>
          <AnswerCard {...v.example} className="rotate-[1.5deg]" />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20">
        <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Who this is for</p>
        <ul className="mt-5 flex flex-wrap gap-2.5">
          {v.who.map((w) => (
            <li key={w} className="font-display rounded-full border-2 border-foreground px-4 py-1.5 text-lg">
              {w}
            </li>
          ))}
        </ul>
      </section>

      <section className="border-y border-foreground/10 bg-[#fffef9]">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 lg:grid-cols-2 lg:items-center">
          <div>
            <h2 className="text-4xl leading-[0.98] sm:text-5xl">{v.reach.title}</h2>
            <p className="mt-5 text-lg leading-relaxed text-muted-foreground">{v.reach.body}</p>
          </div>
          {v.slug === "local" ? (
            <Catchment />
          ) : (
            <ReachTable />
          )}
        </div>
      </section>

      <section id="questions" className="mx-auto grid max-w-6xl scroll-mt-20 gap-12 px-5 py-20 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <div>
          <h2 className="text-4xl leading-[0.98] sm:text-5xl">The kind of thing we ask</h2>
          <p className="mt-5 text-lg leading-relaxed text-muted-foreground">
            A few of them. The real list runs to around a hundred, built around what you do and what makes you
            different. You can add your own too.
          </p>
        </div>
        <ul className="divide-y divide-foreground/10 border-y border-foreground/10">
          {v.questions.map((q) => (
            <li key={q} className="font-display py-4 text-xl leading-snug sm:text-2xl">
              &ldquo;<Fill text={q} />&rdquo;
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-[var(--ink-green)] text-[var(--primary-foreground)]">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <h2 className="max-w-2xl text-4xl leading-[0.98] sm:text-5xl">What we look at when you&apos;re not named</h2>
          <ul className="mt-12 grid gap-px overflow-hidden rounded-[1.4rem] bg-[var(--primary-foreground)]/15 sm:grid-cols-2">
            {v.looksAt.map(([t, d]) => (
              <li key={t} className="bg-[var(--ink-green)] p-6">
                <h3 className="text-2xl text-[var(--highlight)]">{t}</h3>
                <p className="mt-2 leading-relaxed text-[var(--primary-foreground)]/75">{d}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20">
        <h2 className="text-4xl leading-[0.98] sm:text-5xl">Start free. Pay only for the next step.</h2>
        <div className="mt-12">
          <Pricing />
        </div>
      </section>
    </>
  );
}

/** For national and global buyers: share of answers by country. Made-up figures. */
function ReachTable() {
  const rows: [string, number][] = [
    ["United Kingdom", 34],
    ["United States", 12],
    ["Germany", 6],
    ["Australia", 21],
  ];
  return (
    <figure className="rounded-[1.4rem] border border-foreground/15 bg-background p-6">
      <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Share of answers naming you · made-up example</p>
      <ul className="mt-5 space-y-4">
        {rows.map(([c, n]) => (
          <li key={c}>
            <div className="flex justify-between text-[0.95rem]">
              <span>{c}</span>
              <span className="font-display text-lg">{n}%</span>
            </div>
            <div className="mt-1.5 h-3 rounded-full bg-muted">
              <div className="h-3 rounded-full border-2 border-foreground bg-[var(--highlight)]" style={{ width: `${Math.max(n * 2, 6)}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </figure>
  );
}
