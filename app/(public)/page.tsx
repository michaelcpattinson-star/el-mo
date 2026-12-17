import Link from "next/link";
import { PrimaryCta, SecondaryCta } from "@/components/site/cta";
import { LeagueTable } from "@/components/site/league-table";
import { Pricing } from "@/components/site/pricing";
import { VERTICALS } from "@/lib/site/verticals";

export const metadata = {
  title: { absolute: "AskedFor | Is your business the answer when people ask AI?" },
  description:
    "Find out whether ChatGPT, Gemini, Perplexity, Claude and Grok name your business when people ask, then become the answer. Free to start.",
};

const ASKED = [
  "best coffee near Olney",
  "a plumber who can come today",
  "top 10 appointment booking software",
  "niche AI consultancies in Europe",
  "a hairdresser good with curly hair",
  "an employment lawyer for a small business",
];

export default function HomePage() {
  return (
    <>
      <section className="mx-auto max-w-7xl px-5 pt-6 sm:px-6">
        <div className="bg-[var(--ink)] text-white">
          <div className="grid grid-cols-[minmax(0,1fr)] gap-12 px-6 py-12 sm:px-10 sm:py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:items-center lg:gap-14">
            <div>
              <p className="label text-white/75">The new word of mouth</p>
              <h1 className="mt-5 text-[3.2rem] sm:text-7xl lg:text-[5.2rem]">
                People ask ChatGPT who&apos;s best. <em className="italic">Does it say you?</em>
              </h1>
              <p className="mt-7 max-w-xl text-xl leading-relaxed text-white/85">
                It names two or three businesses and moves on. There&apos;s no page two. We ask the questions your
                customers ask, read every answer, and tell you plainly where you stand and what to change.
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-6">
                <PrimaryCta inverse />
                <SecondaryCta href="#how" inverse>
                  How it works
                </SecondaryCta>
              </div>
              <p className="mt-4 text-sm text-white/70">Free to start. No card, no call.</p>
            </div>
            <LeagueTable />
          </div>
        </div>
      </section>

      <section aria-label="Things people ask AI" className="mx-auto max-w-7xl px-5 sm:px-6">
        <p className="serif border-b border-black py-6 text-center text-xl italic leading-relaxed sm:text-2xl">
          {ASKED.map((q, i) => (
            <span key={q}>
              {i > 0 && <span className="px-3 not-italic text-[var(--ink)]">/</span>}
              &ldquo;{q}&rdquo;
            </span>
          ))}
        </p>
      </section>

      <section aria-labelledby="for-heading" className="mx-auto max-w-7xl px-5 py-20 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end">
          <h2 id="for-heading" className="text-5xl sm:text-6xl">
            Whoever you are, someone is asking about you.
          </h2>
          <p className="max-w-md text-lg leading-relaxed text-[var(--muted-foreground)] lg:justify-self-end">
            A café is asked about from the next village. Software is asked about from Sydney. So the questions, and
            where we ask them from, depend on what kind of business you are.
          </p>
        </div>
        <div className="mt-12 grid border-y-4 border-double border-black md:grid-cols-3">
          {VERTICALS.map((v, i) => (
            <Link
              key={v.slug}
              href={`/${v.slug}`}
              className={`group block py-8 md:px-7 ${i > 0 ? "border-t border-black md:border-l md:border-t-0" : "md:pl-0"}`}
            >
              <p className="label text-[var(--ink)]">{v.label}</p>
              <h3 className="mt-3 text-[2.1rem] group-hover:underline">{v.headline}</h3>
              <p className="mt-4 leading-relaxed text-[var(--muted-foreground)]">{v.kicker}.</p>
              <p className="serif mt-5 border-l-4 border-[var(--ink)] pl-3 text-lg italic leading-snug">
                &ldquo;{v.example.question}&rdquo;
              </p>
              <p className="mt-6 font-semibold underline underline-offset-4">Read on</p>
            </Link>
          ))}
        </div>
        <p className="mt-5 text-sm text-[var(--muted-foreground)]">
          A dental or aesthetics clinic? There&apos;s a check built for you on the{" "}
          <Link href="/clinics" className="underline">
            clinics page
          </Link>
          .
        </p>
      </section>

      <section id="how" aria-labelledby="how-heading" className="scroll-mt-10 bg-[var(--muted)]">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-6">
          <h2 id="how-heading" className="max-w-3xl text-5xl sm:text-6xl">
            We ask the questions you&apos;d never think of, then read every answer.
          </h2>
          <ol className="mt-14 grid gap-10 border-t-4 border-black pt-8 md:grid-cols-3 md:gap-10">
            {[
              [
                "We ask, a lot",
                "Hundreds of questions, written the way your customers type them, put to each assistant several times. One answer on your phone tells you very little. A few hundred tell you a lot.",
              ],
              [
                "We read why",
                "Not just who's named, but the reason the assistant gives. \u201cGuaranteed a table.\u201d \u201cOpen on Sundays.\u201d \u201cGood with nervous patients.\u201d That's where the fixes come from.",
              ],
              [
                "You get a to-do list",
                "Five changes, in order, that give the assistants a reason to name you. Do them yourself, or we'll do them and measure what moved.",
              ],
            ].map(([t, d], i) => (
              <li key={t}>
                <p className="serif text-6xl text-[var(--ink)]">{i + 1}.</p>
                <h3 className="mt-3 text-3xl">{t}</h3>
                <p className="mt-3 leading-relaxed text-[var(--muted-foreground)]">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section
        id="pricing"
        aria-labelledby="pricing-heading"
        className="mx-auto grid max-w-7xl scroll-mt-10 gap-12 px-5 py-20 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]"
      >
        <div>
          <h2 id="pricing-heading" className="text-5xl sm:text-6xl">
            Start free. Pay only for the next step.
          </h2>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-[var(--muted-foreground)]">
            Each step stands on its own. Plenty of people stop at the free check, and that&apos;s fine.
          </p>
        </div>
        <Pricing />
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-20 sm:px-6">
        <div className="grid gap-8 border-t-4 border-black pt-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <h2 className="text-5xl sm:text-6xl">
            Nobody can promise ChatGPT will recommend you. <em className="italic text-[var(--ink)]">We won&apos;t either.</em>
          </h2>
          <div className="space-y-6 text-lg leading-relaxed text-[var(--muted-foreground)]">
            <p>
              What we can do is show you, with real answers, where you stand and what the assistants seem to want.
              Then measure, month after month, whether the changes worked.
            </p>
            <PrimaryCta />
          </div>
        </div>
      </section>
    </>
  );
}
