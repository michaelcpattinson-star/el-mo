import Link from "next/link";
import { AnswerCard } from "@/components/site/answer-card";
import { PrimaryCta, SecondaryCta } from "@/components/site/cta";
import { Pricing } from "@/components/site/pricing";
import { Arrow } from "@/components/site/scribble";
import { VERTICALS } from "@/lib/site/verticals";

export const metadata = {
  title: { absolute: "AskedFor | Is your business the answer when people ask AI?" },
  description:
    "Find out whether ChatGPT, Gemini, Perplexity, Claude and Grok name your business when people ask, then become the answer. Free to start.",
};

const ASKED = [
  "best coffee near Olney",
  "plumber who can come today",
  "top 10 appointment booking software",
  "niche AI consultancies in Europe",
  "hairdresser good with curly hair",
  "Bookwise alternatives",
  "employment lawyer for a small business",
  "takeaway open late in Newport Pagnell",
];

export default function HomePage() {
  const [local, brands, pro] = VERTICALS;
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl gap-14 px-5 pb-20 pt-14 sm:pt-20 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-10">
          <div className="relative">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">
              AI search, checked by people who read the answers
            </p>
            <h1 className="mt-6 text-[3.1rem] leading-[0.92] sm:text-[4.6rem] lg:text-[5.4rem]">
              When someone asks AI who&apos;s best, <span className="marker">is it you?</span>
            </h1>
            <p className="mt-7 max-w-xl text-lg leading-relaxed text-muted-foreground sm:text-xl">
              More and more people skip Google and just ask ChatGPT. It gives them two or three names, not ten blue
              links. We find out whether yours is one of them, why or why not, and what to change.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <PrimaryCta />
              <SecondaryCta href="#how">How it works</SecondaryCta>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">Free to start. No card, no call.</p>
            <Arrow className="absolute -right-4 bottom-10 hidden h-16 w-20 rotate-[-8deg] text-[var(--coral)] lg:block" />
          </div>

          <div className="relative mx-auto h-[37rem] w-full max-w-md">
            <AnswerCard
              {...brands.example}
              className="absolute left-0 right-8 top-0 rotate-[-3deg] opacity-95"
            />
            <AnswerCard {...local.example} className="absolute left-6 right-0 top-[17.5rem] rotate-[1.6deg]" />
          </div>
        </div>
      </section>

      {/* What people ask */}
      <section aria-label="Things people ask AI" className="overflow-hidden bg-[var(--ink-green)] py-7 text-[var(--primary-foreground)]">
        <p className="font-display flex flex-wrap justify-center gap-x-8 gap-y-2 px-5 text-center text-2xl leading-tight sm:text-3xl">
          {ASKED.map((q, i) => (
            <span key={q} className={i % 3 === 1 ? "text-[var(--highlight)]" : ""}>
              &ldquo;{q}&rdquo;
            </span>
          ))}
        </p>
      </section>

      {/* Who it's for */}
      <section aria-labelledby="for-heading" className="mx-auto max-w-6xl px-5 py-24">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end">
          <h2 id="for-heading" className="text-4xl leading-[0.98] sm:text-6xl">
            Whoever you are, someone is asking about you.
          </h2>
          <p className="max-w-md text-lg leading-relaxed text-muted-foreground lg:justify-self-end">
            The questions change with the business. A café is asked about from the next village. Software is asked
            about from Sydney. So we start with what kind of business you are.
          </p>
        </div>
        <ul className="mt-14 grid gap-5 md:grid-cols-3">
          {[local, brands, pro].map((v, i) => (
            <li key={v.slug}>
              <Link
                href={`/${v.slug}`}
                className={`group flex h-full flex-col rounded-[1.4rem] border-2 border-foreground p-6 shadow-[0_5px_0_var(--foreground)] transition-transform hover:-translate-y-1 ${v.tone}`}
              >
                <p className="font-mono text-xs uppercase tracking-wider">0{i + 1}</p>
                <h3 className="mt-10 text-3xl leading-none">{v.label}</h3>
                <p className="mt-3 text-[0.95rem] leading-relaxed">{v.kicker}.</p>
                <p className="font-display mt-6 flex-1 text-xl leading-snug">
                  &ldquo;{v.example.question}&rdquo;
                </p>
                <p className="mt-8 font-semibold">
                  See how it works for you <span className="inline-block transition-transform group-hover:translate-x-1">→</span>
                </p>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-sm text-muted-foreground">
          Run a dental or aesthetics clinic? There&apos;s a check built just for you on the{" "}
          <Link href="/clinics" className="underline">
            clinics page
          </Link>
          .
        </p>
      </section>

      {/* How */}
      <section id="how" aria-labelledby="how-heading" className="scroll-mt-20 border-y border-foreground/10 bg-[#fffef9]">
        <div className="mx-auto max-w-6xl px-5 py-24">
          <h2 id="how-heading" className="max-w-3xl text-4xl leading-[0.98] sm:text-6xl">
            We ask the questions you&apos;d never think of, then read every answer.
          </h2>
          <ol className="mt-16 grid gap-12 md:grid-cols-3 md:gap-8">
            {[
              [
                "We ask, a lot",
                "Hundreds of real questions, written the way your customers type them, put to each assistant several times. One answer on your phone tells you very little; a few hundred tell you a lot.",
              ],
              [
                "We read why",
                "Not just who's named, but the reason the assistant gives. \u201cGuaranteed a table.\u201d \u201cOpen Sundays.\u201d \u201cGood with nervous patients.\u201d That's where the fixes come from.",
              ],
              [
                "You get a to-do list",
                "Five changes, in order, that give the assistants a reason to name you. Do them yourself, or we'll do them and measure what moved.",
              ],
            ].map(([t, d], i) => (
              <li key={t}>
                <p className="font-display text-7xl leading-none text-[var(--coral)]">{i + 1}</p>
                <h3 className="mt-4 text-2xl">{t}</h3>
                <p className="mt-3 leading-relaxed text-muted-foreground">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" aria-labelledby="pricing-heading" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-24">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end">
          <h2 id="pricing-heading" className="text-4xl leading-[0.98] sm:text-6xl">
            Start free. Pay only for the next step.
          </h2>
          <p className="max-w-md text-lg leading-relaxed text-muted-foreground lg:justify-self-end">
            Each step stands on its own. Plenty of people stop at the free check, and that&apos;s fine.
          </p>
        </div>
        <div className="mt-14">
          <Pricing />
        </div>
      </section>

      {/* Honesty */}
      <section className="px-5 pb-24">
        <div className="mx-auto grid max-w-6xl gap-10 rounded-[1.8rem] bg-[var(--ink-green)] px-6 py-14 text-[var(--primary-foreground)] sm:px-12 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-center">
          <div>
            <h2 className="text-4xl leading-[0.98] sm:text-5xl">
              Nobody can promise ChatGPT will recommend you.{" "}
              <span className="text-[var(--highlight)]">We won&apos;t either.</span>
            </h2>
          </div>
          <div className="space-y-4 text-lg leading-relaxed text-[var(--primary-foreground)]/80">
            <p>
              What we can do is show you, with real answers, where you stand and what the assistants seem to want.
              Then measure, month after month, whether the changes worked.
            </p>
            <div className="pt-2">
              <Link
                href="/start"
                className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[var(--highlight)] px-6 font-semibold text-[var(--ink-green)] hover:bg-white"
              >
                Get your free check →
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
