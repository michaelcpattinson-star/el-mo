import Link from "next/link";
import { BubbleWall } from "@/components/site/bubbles";
import { PrimaryCta, SecondaryCta } from "@/components/site/cta";
import { Lineup } from "@/components/site/lineup";
import { Pricing } from "@/components/site/pricing";
import { Stale } from "@/components/site/stale";
import { VERTICALS, vertical } from "@/lib/site/verticals";

export const metadata = {
  title: { absolute: "AskedFor | Is your business the answer when people ask AI?" },
  description:
    "Find out whether ChatGPT, Gemini, Perplexity, Claude and Grok name your business when people ask. Free to start.",
};

const ASKED = [
  "Best coffee near Olney?",
  "Plumber who can come today?",
  "Top 10 project management tools",
  "Hairdresser who's good with curly hair",
  "Niche AI consultancies in Europe?",
  "Employment lawyer for a small business",
  "Best curry in Newport Pagnell?",
  "Mobile mechanic near me",
];

const HOW: [string, string][] = [
  [
    "We ask. A lot.",
    "Hundreds of questions, typed the way your customers type them, put to each assistant over and over. One answer on your phone tells you very little.",
  ],
  [
    "We read why.",
    "Who gets named, and the reason the assistant gives. \u201cYou can always get a table.\u201d \u201cOpen Sundays.\u201d That's where your fixes come from.",
  ],
  [
    "You get 5 fixes.",
    "Changes to make, in order, so the assistants have a reason to name you. Do them yourself, or we'll do them and keep checking.",
  ],
];

export default function HomePage() {
  const local = vertical("local");
  return (
    <>
      <section className="bg-[var(--peach)] px-5 pb-20 pt-12 sm:px-8 sm:pt-20">
        <h1 className="max-w-6xl text-[2.8rem] sm:text-[4.8rem] lg:text-[6.4rem]">
          Ask AI who&apos;s best. <span className="text-[var(--orange-deep)]">Is it you?</span>
        </h1>
        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-end">
          <p className="max-w-3xl text-2xl font-semibold leading-snug sm:text-[1.85rem]">
            People don&apos;t just Google any more. They ask ChatGPT who&apos;s best, and it names a handful. We find
            out whether you&apos;re one of them, who it names instead, and what to change so it names you. Then you
            make those changes yourself, or we make them for you and check every month that they&apos;re working.
          </p>
          <div className="flex flex-wrap items-center gap-5 lg:justify-end">
            <PrimaryCta />
            <SecondaryCta href="#pricing">The two ways to use it</SecondaryCta>
          </div>
        </div>
        <div className="mt-20">
          <BubbleWall items={ASKED} />
        </div>
      </section>

      <section className="bg-[var(--ink)] px-5 py-20 text-white sm:px-8">
        <Lineup {...local.example} />
      </section>

      <section aria-labelledby="for-heading" className="px-5 py-20 sm:px-8">
        <h2 id="for-heading" className="text-4xl sm:text-7xl">
          Who&apos;s it for?
        </h2>
        <ul className="mt-12 grid gap-x-5 gap-y-10 lg:grid-cols-3">
          {VERTICALS.map((v, i) => (
            <li key={v.slug}>
              <Link
                href={`/${v.slug}`}
                className={`bubble ${i === 1 ? "bubble-right" : ""} group flex h-full flex-col p-8 transition-transform hover:-translate-y-1`}
                style={{ background: v.color }}
              >
                <span className="big text-3xl sm:text-4xl">{v.label}</span>
                <span className="mt-4 text-lg font-semibold">{v.kicker}.</span>
                <span className="mt-6 flex-1 text-xl leading-snug">&ldquo;{v.example.question}&rdquo;</span>
                <span className="label mt-8 text-lg underline decoration-2 underline-offset-4">See how it works for you</span>
              </Link>
            </li>
          ))}
        </ul>
        <Link
          href="/agencies"
          className="bubble bubble-right mt-12 flex flex-col gap-3 bg-[var(--ink)] p-8 text-white transition-transform hover:-translate-y-1 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>
            <span className="big block text-2xl sm:text-4xl">Run a marketing agency?</span>
            <span className="mt-2 block text-lg text-white/80 sm:text-xl">
              Your clients will start asking about AI search. Here&apos;s how we can work together.
            </span>
          </span>
          <span className="label shrink-0 text-lg text-[var(--orange)] underline decoration-2 underline-offset-4">For agencies</span>
        </Link>
        <p className="mt-8 text-lg text-[var(--muted-foreground)]">
          Dental or aesthetics clinic? Yours has its own{" "}
          <Link href="/clinics" className="font-bold text-[var(--ink)] underline">
            check
          </Link>
          .
        </p>
      </section>

      <section id="how" aria-labelledby="how-heading" className="scroll-mt-20 bg-[var(--sky-soft)] px-5 py-20 sm:px-8">
        <h2 id="how-heading" className="text-4xl sm:text-7xl">
          How it works
        </h2>
        <ol className="mt-14 grid gap-12 lg:grid-cols-3">
          {HOW.map(([t, d], i) => (
            <li key={t}>
              <p className="big text-7xl text-[var(--orange-deep)]">{i + 1}</p>
              <p className="big mt-4 text-3xl sm:text-4xl">{t}</p>
              <p className="mt-4 text-xl leading-snug">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="pricing" aria-labelledby="pricing-heading" className="scroll-mt-20 bg-[var(--ink)] px-5 py-20 text-white sm:px-8">
        <h2 id="pricing-heading" className="text-4xl sm:text-7xl">
          Two ways to use it. <span className="text-[var(--orange)]">Both start free.</span>
        </h2>
        <p className="mt-6 max-w-2xl text-xl text-white/75">
          Everyone starts with the free check. After that, do the work yourself with our reports, or hand it to us.
        </p>
        <div className="mt-14">
          <Pricing />
        </div>
      </section>

      <Stale />

      <section className="px-5 py-24 sm:px-8">
        <p className="big max-w-6xl text-3xl sm:text-6xl">
          Nobody can promise ChatGPT will recommend you.{" "}
          <span className="text-[var(--orange-deep)]">Anyone who does is guessing.</span>
        </p>
        <p className="mt-8 max-w-2xl text-xl leading-snug text-[var(--muted-foreground)]">
          What we can do is show you where you stand, and check every month whether the changes worked.
        </p>
        <p className="mt-6 max-w-2xl text-xl leading-snug text-[var(--muted-foreground)]">
          AskedFor is a small UK business. Email us and a real person reads it and writes back.
        </p>
      </section>
    </>
  );
}
