import Link from "next/link";
import { CheckForm } from "@/components/check-form";
import { SampleReport } from "@/components/marketing/sample-report";
import { company } from "@/lib/company";

/** The free check's questions, as seeded in supabase/seed.sql (free_check, dental_aesthetics). Keep in step. */
const QUESTIONS = [
  "Who is the best private dentist in {town}?",
  "Can you recommend a good dental practice in {town} that is taking new private patients?",
  "Where can I get Invisalign in {town}?",
  "Which clinic in {town} is best for teeth whitening?",
  "I need dental implants. Which clinics in {town} have good reviews?",
  "Is there an emergency dentist in {town} I can see today?",
  "Best place for Botox in {town}?",
  "Recommend a reputable aesthetics clinic in {town} for lip filler",
  "Which dentist in {town} is good for nervous patients?",
  "Where can I get composite bonding near {town} and roughly how much does it cost?",
];

function Question({ text }: { text: string }) {
  const [before, after] = text.split("{town}");
  return (
    <>
      {before}
      <span className="whitespace-nowrap rounded bg-accent-soft px-1 text-accent">your town</span>
      {after}
    </>
  );
}

const FAQ: { q: string; a: React.ReactNode }[] = [
  {
    q: "Is the check really free?",
    a: "Yes. Each check costs us a little in AI fees, so there's a cap on how many one person can run in a day, but you won't be asked to pay or sign up to see your score.",
  },
  {
    q: "Why might my result differ from what I see when I ask ChatGPT myself?",
    a: "Because the answers move about. They depend on the exact wording, the day, whether the assistant searched the web that time, and sometimes on who is asking and where. One answer on your phone tells you very little. That's why the check asks 50 times and counts.",
  },
  {
    q: "Which AI assistants do you check?",
    a: "ChatGPT, Gemini, Perplexity, Claude and Grok. We ask each one through its maker's own API with web search turned on, which is the nearest we can get to what a patient sees in the app. Meta AI and Microsoft Copilot don't yet offer a way to ask them like that from the UK, so they're not in the check. We'll add them when they do.",
  },
  {
    q: "We're an aesthetics clinic, not a dental practice. Is it still worth running?",
    a: "Yes, though be aware the free check uses one set of questions for both, and most of them are dental. If you become a client, the questions we track each month are written around the treatments you actually offer.",
  },
  {
    q: "Do you need access to patient records?",
    a: (
      <>
        No. We only look at public information: your Google listing, your website and what the AI assistants say about
        you. We never see patient data. The{" "}
        <Link href="/privacy" className="underline">
          privacy notice
        </Link>{" "}
        has the detail.
      </>
    ),
  },
];

export const metadata = { title: "Dental and aesthetics clinics" };

export default function HomePage() {
  const brand = company().BRAND_NAME;
  return (
    <>
      <section className="bg-grid border-b border-border">
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-12 px-5 pb-16 pt-12 sm:pt-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-14 lg:pb-20">
          <div>
            <p className="inline-flex max-w-full items-center gap-2 rounded-full border border-border bg-background px-3 py-1 font-mono text-xs text-muted-foreground">
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-accent" />
              AI search visibility for UK dental and aesthetics clinics
            </p>
            <h1 className="mt-5 text-[2.6rem] leading-[1.02] sm:text-6xl lg:text-[4.1rem]">
              Does ChatGPT recommend your clinic?
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">
              Patients ask ChatGPT which dentist is good with nervous patients, or where to get Invisalign, and it
              answers with two or three names. The free check puts 10 of those questions to ChatGPT, Gemini, Perplexity,
              Claude and Grok, all about your town and shows you who gets named.
            </p>

            <div
              id="check"
              className="mt-8 scroll-mt-24 rounded-xl border border-border bg-background p-5 shadow-[0_1px_2px_rgb(0_0_0/0.04)] sm:p-6"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h2 className="text-lg">Run the free check</h2>
                <p className="font-mono text-xs text-muted-foreground">About 2 minutes · no sign-up</p>
              </div>
              <CheckForm turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY} />
            </div>
          </div>

          <div className="lg:pt-14">
            <SampleReport />
          </div>
        </div>
      </section>

      <section aria-label="What each check covers" className="border-b border-border">
        <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-px bg-border sm:grid-cols-4">
          {[
            ["Assistants asked", "ChatGPT, Gemini, Perplexity, Claude, Grok"],
            ["Patient questions", "10 per check"],
            ["Answers read", "50 per check"],
            ["Patient data needed", "None"],
          ].map(([k, v]) => (
            <div key={k} className="bg-background px-5 py-6">
              <dt className="font-mono text-xs text-muted-foreground">{k}</dt>
              <dd className="mt-1 font-medium">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section
        aria-labelledby="example-heading"
        className="mx-auto grid max-w-6xl gap-10 px-5 py-20 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16"
      >
        <div className="lg:pt-4">
          <p className="font-mono text-xs text-accent">The problem</p>
          <h2 id="example-heading" className="mt-3 text-3xl sm:text-4xl">
            There&apos;s no page two in an AI answer
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
            The assistant picks a handful of clinics, says a line about each and moves on. If you&apos;re not in that
            handful, the patient never hears of you, however good your reviews are.
          </p>
          <p className="mt-4 text-sm text-muted-foreground">
            The answer on the right is an illustration. We&apos;ve hidden the clinic names, but this is roughly how
            these answers read.
          </p>
        </div>

        <figure className="rounded-xl border border-border bg-muted/50 p-4 sm:p-6">
          <div className="space-y-4 text-[0.95rem] leading-relaxed">
            <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-foreground px-4 py-2.5 text-background">
              Who is the best private dentist in Harrogate?
            </p>
            <div className="max-w-[94%] rounded-2xl rounded-bl-md border border-border bg-background px-4 py-3 shadow-sm">
              <p>A few private practices in Harrogate are well reviewed:</p>
              <ol className="mt-2 list-decimal space-y-1.5 pl-5">
                <li>
                  <Redacted />, near the town centre. Patients mention Invisalign and cosmetic work.
                </li>
                <li>
                  <Redacted />. Reviews often say they&apos;re patient with nervous visitors.
                </li>
                <li>
                  <Redacted />, which offers evening appointments.
                </li>
              </ol>
              <p className="mt-2">It&apos;s worth checking each practice&apos;s website for current fees.</p>
            </div>
          </div>
          <figcaption className="sr-only">
            An example AI assistant answer naming three clinics, with the names hidden.
          </figcaption>
        </figure>
      </section>

      <section id="how" aria-labelledby="how-heading" className="scroll-mt-20 border-y border-border bg-muted/40">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <p className="font-mono text-xs text-accent">How the check works</p>
          <h2 id="how-heading" className="mt-3 max-w-2xl text-3xl sm:text-4xl">
            50 real answers, read and counted
          </h2>
          <ol className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            <Step n={1} title="Find the right clinic">
              We look you up on Google Maps first, so we check your practice and not one with a similar name two
              counties away.
            </Step>
            <Step n={2} title="Ask the assistants">
              ChatGPT, Gemini, Perplexity, Claude and Grok each get the same 10 questions, with your town filled in.
            </Step>
            <Step n={3} title="Read every answer">
              Each one is checked for whether you&apos;re named and who is named instead. 50 answers means one odd reply
              can&apos;t skew the result much.
            </Step>
            <Step n={4} title="Score and report">
              Your score out of 100 shows straight away. Leave an email for the full report and a short list of fixes.
            </Step>
          </ol>
        </div>
      </section>

      <section
        id="questions"
        aria-labelledby="questions-heading"
        className="mx-auto grid max-w-6xl scroll-mt-20 gap-10 px-5 py-20 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16"
      >
        <div>
          <p className="font-mono text-xs text-accent">The questions</p>
          <h2 id="questions-heading" className="mt-3 text-3xl sm:text-4xl">
            What we ask, word for word
          </h2>
          <p className="mt-4 leading-relaxed text-muted-foreground">
            Written the way a patient would type them. No tricks, no leading questions, and your clinic&apos;s name is
            never in the question.
          </p>
        </div>
        <ol className="divide-y divide-border rounded-xl border border-border">
          {QUESTIONS.map((q, i) => (
            <li key={q} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-3 px-4 py-3 text-[0.95rem]">
              <span className="pt-0.5 font-mono text-xs text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
              <span>
                <Question text={q} />
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="after-heading" className="border-y border-border bg-muted/40">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 lg:grid-cols-2 lg:gap-16">
          <div>
            <p className="font-mono text-xs text-accent">After the check</p>
            <h2 id="after-heading" className="mt-3 text-3xl sm:text-4xl">
              If the result isn&apos;t what you hoped, we fix it
            </h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              {brand} also runs as a monthly service. We do the groundwork that makes an assistant more likely to
              mention you, then ask the same questions the same way every month so you can see whether anything moved.
            </p>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              We can&apos;t promise ChatGPT will recommend you. Nobody honestly can, whatever they tell you.
            </p>
          </div>
          <ul className="divide-y divide-border self-start rounded-xl border border-border bg-background">
            {[
              ["Google Business Profile", "Categories, services, description and photos sorted out properly."],
              ["Directory listings", "Your details right and consistent on the sites these assistants read."],
              ["Website pages", "Pages and FAQs that answer what patients actually ask, with the right schema markup."],
              ["Reviews", "Simple request emails and texts so happy patients leave one."],
              ["Monthly tracking", "The same questions every month, and a short report on what changed."],
            ].map(([t, d]) => (
              <li key={t} className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-3 px-5 py-4">
                <svg viewBox="0 0 20 20" aria-hidden className="mt-0.5 h-4 w-4 text-accent">
                  <path
                    d="m4.5 10.5 3.5 3.5 7.5-8"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <div>
                  <p className="font-medium">{t}</p>
                  <p className="mt-0.5 text-sm text-muted-foreground">{d}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="faq" aria-labelledby="faq-heading" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
          <div>
            <p className="font-mono text-xs text-accent">FAQ</p>
            <h2 id="faq-heading" className="mt-3 text-3xl sm:text-4xl">
              Questions clinic owners ask us
            </h2>
          </div>
          <div className="divide-y divide-border border-y border-border">
            {FAQ.map(({ q, a }) => (
              <details key={q} className="group">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium [&::-webkit-details-marker]:hidden">
                  {q}
                  <span
                    aria-hidden
                    className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-border text-muted-foreground group-open:rotate-45 motion-safe:transition-transform"
                  >
                    +
                  </span>
                </summary>
                <p className="pb-5 leading-relaxed text-muted-foreground">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="px-5 pb-20">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 rounded-2xl border border-border bg-grid px-6 py-10 sm:flex-row sm:items-center sm:px-10">
          <div>
            <h2 className="text-2xl sm:text-3xl">See what the assistants say about you</h2>
            <p className="mt-2 text-muted-foreground">
              Free, about 2 minutes, and you see the score before we ask for anything.
            </p>
          </div>
          <Link
            href="#check"
            className="inline-flex min-h-11 shrink-0 items-center rounded-md bg-primary px-5 font-medium text-primary-foreground hover:bg-primary/85"
          >
            Run the free check
          </Link>
        </div>
      </section>
    </>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="border-t border-foreground pt-4">
      <p className="font-mono text-xs text-muted-foreground">Step {n}</p>
      <h3 className="mt-2 text-lg">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{children}</p>
    </li>
  );
}

/** A blacked-out clinic name. Screen readers hear "a clinic" instead of a blank. */
function Redacted() {
  return (
    <>
      <span aria-hidden className="inline-block h-[0.95em] w-28 rounded-[3px] bg-foreground/85 align-[-0.1em]" />
      <span className="sr-only">A clinic</span>
    </>
  );
}
