import { Catchment } from "./catchment";
import { bright } from "./colors";
import { PrimaryCta, SecondaryCta } from "./cta";
import { Lineup } from "./lineup";
import { Pricing } from "./pricing";
import { Ticker } from "./ticker";
import type { Vertical } from "@/lib/site/verticals";

function Fill({ text }: { text: string }) {
  const parts = text.split(/(\{[a-z]+\})/);
  return (
    <>
      {parts.map((p, i) =>
        /^\{[a-z]+\}$/.test(p) ? (
          <span key={i} className="text-[var(--c-pink)]">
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
      <section className="px-5 pb-16 pt-10 sm:px-8 sm:pt-16">
        <p className="label text-xl" style={{ color: v.color }}>
          {v.label}
        </p>
        <h1 className="mt-4 text-[3.2rem] uppercase sm:text-[6.5rem] lg:text-[8.5rem]">{v.headline}</h1>
        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-end">
          <p className="max-w-3xl text-2xl font-bold leading-snug sm:text-[1.9rem]">{v.lede}</p>
          <div className="flex flex-wrap gap-3 lg:justify-end">
            <PrimaryCta />
            <SecondaryCta href="#questions">The questions</SecondaryCta>
          </div>
        </div>
      </section>

      <Ticker items={v.who} bg={v.color} />

      <section className="px-5 py-20 sm:px-8">
        <Lineup {...v.example} />
      </section>

      <section className="grid gap-12 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:items-center">
        <div>
          <h2 className="text-5xl uppercase sm:text-7xl">{v.reach.title}</h2>
          <p className="mt-6 text-xl leading-snug text-[var(--muted-foreground)] sm:text-2xl">{v.reach.body}</p>
        </div>
        {v.slug === "local" ? <Catchment /> : <ReachTable />}
      </section>

      <section id="questions" className="scroll-mt-20 px-5 py-20 sm:px-8">
        <h2 className="text-5xl uppercase sm:text-8xl">
          What we ask. <span style={{ color: v.color }}>A few of them.</span>
        </h2>
        <p className="mt-6 max-w-2xl text-xl text-[var(--muted-foreground)]">
          The real list runs to about a hundred, built around what you do and what&apos;s different about you. You can
          add your own.
        </p>
        <ol className="mt-12 space-y-5">
          {v.questions.map((q) => (
            <li key={q} className="big text-3xl leading-[1.05] sm:text-5xl">
              &ldquo;<Fill text={q} />&rdquo;
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-white px-5 py-20 text-black sm:px-8">
        <h2 className="text-5xl uppercase sm:text-8xl">If you&apos;re not named, we look at</h2>
        <ul className="mt-12 grid gap-x-12 gap-y-10 md:grid-cols-2">
          {v.looksAt.map(([t, d], i) => (
            <li key={t}>
              <p className="big text-4xl uppercase sm:text-5xl" style={{ color: bright(i) === "var(--c-yellow)" ? "#000" : bright(i) }}>
                {t}
              </p>
              <p className="mt-3 text-xl font-semibold leading-snug">{d}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="px-5 py-20 sm:px-8">
        <h2 className="text-5xl uppercase sm:text-8xl">
          Start free.
          <br />
          <span className="text-[var(--c-green)]">Pay as you go.</span>
        </h2>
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
    ["UK", 34],
    ["Australia", 21],
    ["USA", 12],
    ["Germany", 6],
  ];
  return (
    <figure className="rounded-[2rem] bg-[#111] p-6 sm:p-8">
      <figcaption className="label text-[var(--muted-foreground)]">How often you&apos;re named, by country · made up</figcaption>
      <ul className="mt-6 space-y-5">
        {rows.map(([c, n], i) => (
          <li key={c}>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-extrabold">{c}</span>
              <span className="big text-4xl" style={{ color: bright(i + 1) }}>
                {n}%
              </span>
            </div>
            <div className="mt-2 h-4 rounded-full bg-[#2a2a2a]">
              <div className="h-4 rounded-full" style={{ width: `${n * 2}%`, background: bright(i + 1) }} />
            </div>
          </li>
        ))}
      </ul>
    </figure>
  );
}
