import Link from "next/link";
import { BubbleWall } from "@/components/site/bubbles";
import { PrimaryCta, SecondaryCta } from "@/components/site/cta";
import { Lineup } from "@/components/site/lineup";
import { Pricing } from "@/components/site/pricing";
import { VERTICALS, vertical } from "@/lib/site/verticals";

export const metadata = {
  title: { absolute: "AskedFor | Is your business the answer when people ask AI?" },
  description:
    "Find out whether ChatGPT, Gemini, Perplexity, Claude and Grok name your business when people ask. Free to start.",
};

const ASKED = [
  "Best coffee near Olney?",
  "Plumber who can come today?",
  "Top 10 appointment booking software",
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
      <section className="bg-[var(--orange)] px-5 pb-20 pt-12 sm:px-8 sm:pt-20">
        <h1 className="max-w-6xl text-[3rem] sm:text-[5.5rem] lg:text-[7.5rem]">
          Ask AI who&apos;s best. <span className="text-white">Is it you?</span>
        </h1>
        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-end">
          <p className="max-w-3xl text-2xl font-semibold leading-snug sm:text-[1.85rem]">
            People don&apos;t scroll through Google any more. They ask ChatGPT, and it names two or three places. We
            find out if yours is one of them, and how to get on the list if it isn&apos;t.
          </p>
          <div className="flex flex-wrap items-center gap-5 lg:justify-end">
            <PrimaryCta dark />
            <SecondaryCta href="#how">How it works</SecondaryCta>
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
        <p className="mt-8 text-lg text-[var(--muted-foreground)]">
          Dental or aesthetics clinic? Yours has its own{" "}
          <Link href="/clinics" className="font-bold text-[var(--ink)] underline">
            check
          </Link>
          .
        </p>
      </section>

      <section id="how" aria-labelledby="how-heading" className="scroll-mt-20 bg-[var(--sky)] px-5 py-20 sm:px-8">
        <h2 id="how-heading" className="text-4xl sm:text-7xl">
          How it works
        </h2>
        <ol className="mt-14 grid gap-12 lg:grid-cols-3">
          {HOW.map(([t, d], i) => (
            <li key={t}>
              <p className="big text-8xl text-white [-webkit-text-stroke:3px_var(--ink)]">{i + 1}</p>
              <p className="big mt-4 text-3xl sm:text-4xl">{t}</p>
              <p className="mt-4 text-xl leading-snug">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="pricing" aria-labelledby="pricing-heading" className="scroll-mt-20 bg-[var(--ink)] px-5 py-20 text-white sm:px-8">
        <h2 id="pricing-heading" className="text-4xl sm:text-7xl">
          Start free. <span className="text-[var(--orange)]">Pay as you go.</span>
        </h2>
        <p className="mt-6 max-w-2xl text-xl text-white/75">
          Each step stands on its own. Loads of people stop at the free one, and that&apos;s fine.
        </p>
        <div className="mt-14">
          <Pricing />
        </div>
      </section>

      <section className="px-5 py-24 sm:px-8">
        <p className="big max-w-6xl text-3xl sm:text-6xl">
          Nobody can promise ChatGPT will recommend you.{" "}
          <span className="text-[var(--orange)]">Anyone who does is guessing.</span>
        </p>
        <p className="mt-8 max-w-2xl text-xl leading-snug text-[var(--muted-foreground)]">
          What we can do is show you where you stand, and check every month whether the changes worked.
        </p>
      </section>
    </>
  );
}
