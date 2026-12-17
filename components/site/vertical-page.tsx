import { BubbleWall } from "./bubbles";
import { Catchment } from "./catchment";
import { PrimaryCta, SecondaryCta } from "./cta";
import { Lineup } from "./lineup";
import { Pricing } from "./pricing";
import { Stale } from "./stale";
import type { Vertical } from "@/lib/site/verticals";

/** Swap {place}, {brand} and friends for plain words, so the bubbles read as real questions. */
const fill = (q: string) =>
  q.replace(/\{([a-z]+)\}/g, (_, k: string) => (k === "place" ? "Olney" : k === "brand" ? "you" : `your ${k}`));

/** One page per kind of business. Same shape, different questions, reach and examples. */
export function VerticalPage({ v }: { v: Vertical }) {
  return (
    <>
      <section className="px-5 pb-20 pt-12 sm:px-8 sm:pt-20" style={{ background: v.color }}>
        <p className="label text-xl">{v.label}</p>
        <h1 className="mt-4 max-w-6xl text-[2.6rem] sm:text-[4.4rem] lg:text-[5.6rem]">{v.headline}</h1>
        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-end">
          <p className="max-w-3xl text-2xl font-semibold leading-snug sm:text-[1.75rem]">{v.lede}</p>
          <div className="flex flex-wrap items-center gap-5 lg:justify-end">
            <PrimaryCta href={`/start?for=${v.slug}`} />
            <SecondaryCta href="#questions">The questions</SecondaryCta>
          </div>
        </div>
        <div className="mt-16 flex flex-wrap gap-3">
          {v.who.map((w) => (
            <span key={w} className="rounded-full border-[3px] border-[var(--ink)] px-5 py-2 text-lg font-bold">
              {w}
            </span>
          ))}
        </div>
      </section>

      <section className="bg-[var(--ink)] px-5 py-20 text-white sm:px-8">
        <Lineup {...v.example} />
      </section>

      <section className="grid gap-12 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:items-center">
        <div>
          <h2 className="text-4xl sm:text-6xl">{v.reach.title}</h2>
          <p className="mt-6 text-xl leading-snug text-[var(--muted-foreground)] sm:text-2xl">{v.reach.body}</p>
        </div>
        {v.slug === "local" ? <Catchment /> : <ReachTable />}
      </section>

      <section id="questions" className="scroll-mt-20 bg-[var(--peach)] px-5 py-20 sm:px-8">
        <h2 className="text-4xl sm:text-7xl">What we ask. A few of them.</h2>
        <p className="mt-6 max-w-2xl text-xl font-semibold">
          The real list runs to about a hundred, built around what you do and what&apos;s different about you. You can
          add your own.
        </p>
        <div className="mt-14">
          <BubbleWall items={v.questions.map(fill)} />
        </div>
      </section>

      <section className="px-5 py-20 sm:px-8">
        <h2 className="text-4xl sm:text-6xl">If you&apos;re not named, we look at</h2>
        <ul className="mt-12 grid gap-x-12 gap-y-10 md:grid-cols-2">
          {v.looksAt.map(([t, d], i) => (
            <li key={t} className="grid grid-cols-[3.5rem_minmax(0,1fr)] gap-4">
              <span className="big grid aspect-square place-items-center rounded-full bg-[var(--sky-soft)] text-xl">{i + 1}</span>
              <span>
                <span className="big block text-2xl sm:text-3xl">{t}</span>
                <span className="mt-2 block text-xl leading-snug text-[var(--muted-foreground)]">{d}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section id="pricing" className="scroll-mt-20 bg-[var(--ink)] px-5 py-20 text-white sm:px-8">
        <h2 className="text-4xl sm:text-7xl">
          Two ways to use it. <span className="text-[var(--orange)]">Both start free.</span>
        </h2>
        <div className="mt-14">
          <Pricing />
        </div>
      </section>

      <Stale />
    </>
  );
}

/** For national and global buyers: share of answers by country. Made-up figures. */
function ReachTable() {
  const rows: [string, number][] = [
    ["UK", 34],
    ["Australia", 21],
    ["USA", 12],
    ["Germany", 6],
  ];
  return (
    <figure className="bubble bubble-right bg-[var(--sky-soft)] p-7 sm:p-9">
      <figcaption className="label text-lg">How often you&apos;re named, by country (made up)</figcaption>
      <ul className="mt-6 space-y-5">
        {rows.map(([c, n]) => (
          <li key={c}>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-extrabold">{c}</span>
              <span className="big text-3xl">{n}%</span>
            </div>
            <div className="mt-2 h-5 rounded-full border-[3px] border-[var(--ink)] bg-white">
              <div className="h-full rounded-full bg-[var(--orange)]" style={{ width: `${n * 2}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </figure>
  );
}
