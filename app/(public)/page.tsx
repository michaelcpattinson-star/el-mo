import Link from "next/link";
import { bright } from "@/components/site/colors";
import { PrimaryCta, SecondaryCta } from "@/components/site/cta";
import { Lineup } from "@/components/site/lineup";
import { Pricing } from "@/components/site/pricing";
import { Ticker } from "@/components/site/ticker";
import { VERTICALS, vertical } from "@/lib/site/verticals";

export const metadata = {
  title: { absolute: "AskedFor | Is your business the answer when people ask AI?" },
  description:
    "Find out whether ChatGPT, Gemini, Perplexity, Claude and Grok name your business when people ask. Free to start.",
};

const ASKED = [
  "Best coffee near Olney",
  "Plumber who can come today",
  "Top 10 booking software",
  "Niche AI consultancies",
  "Hairdresser for curly hair",
  "Employment lawyer near me",
  "Curry in Newport Pagnell",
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
      <section className="px-5 pb-16 pt-10 sm:px-8 sm:pt-16">
        <h1 className="text-[3.4rem] uppercase sm:text-[7rem] lg:text-[11rem]">
          Ask AI who&apos;s best.
          <br />
          <span className="text-[var(--c-violet)]">Is it you?</span>
        </h1>
        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-end">
          <p className="max-w-3xl text-2xl font-bold leading-snug sm:text-[2rem]">
            People don&apos;t scroll through Google any more. They ask ChatGPT, and it names two or three places.
            We find out if yours is one of them, and how to get on the list if it isn&apos;t.
          </p>
          <div className="flex flex-wrap gap-3 lg:justify-end">
            <PrimaryCta />
            <SecondaryCta href="#how">How it works</SecondaryCta>
          </div>
        </div>
      </section>

      <Ticker items={ASKED} bg="var(--c-green)" color="#000" />

      <section className="px-5 py-20 sm:px-8">
        <Lineup {...local.example} />
      </section>

      <section aria-labelledby="for-heading" className="px-5 py-20 sm:px-8">
        <h2 id="for-heading" className="text-5xl uppercase sm:text-8xl">
          Who&apos;s it for?
        </h2>
        <ul className="mt-12 border-t border-[var(--border)]">
          {VERTICALS.map((v) => (
            <li key={v.slug} className="border-b border-[var(--border)]">
              <Link href={`/${v.slug}`} className="group grid gap-3 py-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-center">
                <span className="big text-[2.8rem] uppercase transition-transform group-hover:translate-x-3 sm:text-7xl lg:text-8xl" style={{ color: v.color }}>
                  {v.label}
                </span>
                <span className="text-xl leading-snug">
                  <span className="font-bold">{v.kicker}.</span>{" "}
                  <span className="text-[var(--muted-foreground)]">Like &ldquo;{v.example.question}&rdquo;</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-lg text-[var(--muted-foreground)]">
          Dental or aesthetics clinic? Yours has its own{" "}
          <Link href="/clinics" className="text-white underline">
            check
          </Link>
          .
        </p>
      </section>

      <section id="how" aria-labelledby="how-heading" className="scroll-mt-20 bg-[var(--c-violet)] px-5 py-20 sm:px-8">
        <h2 id="how-heading" className="sr-only">
          How it works
        </h2>
        <ol className="space-y-14">
          {HOW.map(([t, d], i) => (
            <li key={t} className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-end">
              <p className="big text-6xl uppercase sm:text-8xl" style={{ color: i === 1 ? "var(--c-yellow)" : "#fff" }}>
                {t}
              </p>
              <p className="max-w-xl text-xl font-semibold leading-snug sm:text-2xl">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="pricing" aria-labelledby="pricing-heading" className="scroll-mt-20 px-5 py-20 sm:px-8">
        <h2 id="pricing-heading" className="text-5xl uppercase sm:text-8xl">
          Start free.
          <br />
          <span className="text-[var(--c-green)]">Pay as you go.</span>
        </h2>
        <p className="mt-6 max-w-2xl text-xl text-[var(--muted-foreground)]">
          Each step stands on its own. Loads of people stop at the free one, and that&apos;s fine.
        </p>
        <div className="mt-12">
          <Pricing />
        </div>
      </section>

      <section className="px-5 py-20 sm:px-8">
        <blockquote className="big max-w-6xl text-4xl italic text-[var(--c-yellow)] sm:text-7xl">
          &ldquo;Nobody can promise ChatGPT will recommend you. Anyone who does is guessing.&rdquo;
        </blockquote>
        <p className="mt-6 text-xl font-bold" style={{ color: bright(5) }}>
          What we can do is show you where you stand, and check every month whether the changes worked.
        </p>
      </section>

      <Ticker items={["Free check", "No card", "No sales call", "About 2 minutes"]} bg="var(--c-yellow)" />
    </>
  );
}
