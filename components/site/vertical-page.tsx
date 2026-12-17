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
          <span key={i} className="whitespace-nowrap not-italic text-[var(--ink)] underline decoration-2 underline-offset-4">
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
      <section className="mx-auto max-w-7xl px-5 pt-6 sm:px-6">
        <div className="bg-[var(--ink)] text-white">
          <div className="grid grid-cols-[minmax(0,1fr)] gap-12 px-6 py-12 sm:px-10 sm:py-16 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-center">
            <div>
              <p className="label text-white/75">{v.label}</p>
              <h1 className="mt-5 text-[3rem] sm:text-7xl">{v.headline}</h1>
              <p className="mt-7 max-w-xl text-xl leading-relaxed text-white/85">{v.lede}</p>
              <div className="mt-9 flex flex-wrap items-center gap-6">
                <PrimaryCta inverse />
                <SecondaryCta href="#questions" inverse>
                  See the questions
                </SecondaryCta>
              </div>
            </div>
            <div className="bg-white p-5 shadow-[8px_8px_0_#000] sm:p-7">
              <AnswerCard {...v.example} />
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 sm:px-6">
        <p className="serif border-b border-black py-6 text-xl leading-relaxed sm:text-2xl">
          <span className="label mr-3 align-middle not-italic">Who this is for</span>
          {v.who.join(" · ")}
        </p>
      </section>

      <section className="mx-auto grid max-w-7xl gap-12 px-5 py-20 sm:px-6 lg:grid-cols-2 lg:items-center">
        <div>
          <h2 className="text-5xl sm:text-6xl">{v.reach.title}</h2>
          <p className="mt-5 text-lg leading-relaxed text-[var(--muted-foreground)]">{v.reach.body}</p>
        </div>
        {v.slug === "local" ? <Catchment /> : <ReachTable />}
      </section>

      <section id="questions" className="scroll-mt-10 bg-[var(--muted)]">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-20 sm:px-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <div>
            <h2 className="text-5xl sm:text-6xl">The kind of thing we ask</h2>
            <p className="mt-5 text-lg leading-relaxed text-[var(--muted-foreground)]">
              A few of them. The real list runs to around a hundred, built around what you do and what makes you
              different. You can add your own too.
            </p>
          </div>
          <ol className="border-t-4 border-black">
            {v.questions.map((q, i) => (
              <li key={q} className="grid grid-cols-[2.5rem_minmax(0,1fr)] border-b border-black py-4">
                <span className="serif text-xl text-[var(--ink)]">{i + 1}.</span>
                <span className="serif text-2xl italic leading-snug">
                  &ldquo;<Fill text={q} />&rdquo;
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-6">
        <h2 className="max-w-3xl text-5xl sm:text-6xl">What we look at when you&apos;re not named</h2>
        <ul className="mt-12 grid border-t-4 border-black sm:grid-cols-2">
          {v.looksAt.map(([t, d], i) => (
            <li key={t} className={`border-b border-black py-6 ${i % 2 === 1 ? "sm:border-l sm:pl-8" : "sm:pr-8"}`}>
              <h3 className="text-3xl">{t}</h3>
              <p className="mt-2 leading-relaxed text-[var(--muted-foreground)]">{d}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto grid max-w-7xl gap-12 px-5 pb-20 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <h2 className="text-5xl sm:text-6xl">Start free. Pay only for the next step.</h2>
        <Pricing />
      </section>
    </>
  );
}

/** For national and global buyers: share of answers by country. Made-up figures. */
function ReachTable() {
  const rows: [string, number][] = [
    ["United Kingdom", 34],
    ["Australia", 21],
    ["United States", 12],
    ["Germany", 6],
  ];
  return (
    <figure className="border-t-4 border-black">
      <figcaption className="flex justify-between border-b border-black py-2.5">
        <span className="label">Share of answers that name you</span>
        <span className="label text-[var(--muted-foreground)]">Made-up example</span>
      </figcaption>
      <ul>
        {rows.map(([c, n]) => (
          <li key={c} className="grid grid-cols-[9rem_minmax(0,1fr)_3.5rem] items-center gap-4 border-b border-[var(--border)] py-4">
            <span>{c}</span>
            <span className="h-4 bg-[var(--muted)]">
              <span className="block h-4 bg-[var(--ink)]" style={{ width: `${n * 2}%` }} />
            </span>
            <span className="serif text-right text-2xl">{n}%</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
