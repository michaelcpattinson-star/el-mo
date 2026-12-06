import Link from "next/link";
import { CheckForm } from "@/components/check-form";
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
      <span className="whitespace-nowrap border-b border-dashed border-foreground/50">your town</span>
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
    a: "Because the answers move about. They depend on the exact wording, the day, whether the assistant searched the web that time, and sometimes on who is asking and where. One answer on your phone tells you very little. That's why the check asks 30 times and counts.",
  },
  {
    q: "Which AI assistants do you check?",
    a: "ChatGPT, Gemini and Perplexity. We ask each one through its maker's own API with web search turned on, which is the nearest we can get to what a patient sees in the app.",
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

export default function HomePage() {
  return (
    <>
      <section className="mx-auto grid max-w-6xl gap-10 px-5 pb-14 pt-10 sm:pt-14 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-16">
        <div>
          <p className="text-sm font-medium text-primary">
            For private dental practices and aesthetics clinics in the UK
          </p>
          <h1 className="mt-3 text-4xl leading-[1.08] sm:text-6xl">Does ChatGPT recommend your clinic?</h1>
          <div className="mt-6 max-w-xl space-y-4 text-lg leading-relaxed">
            <p>
              Some patients have stopped scrolling through Google results. They ask ChatGPT which dentist in town is
              good with nervous patients, or where to get Invisalign, and it gives them two or three names.
            </p>
            <p className="text-muted-foreground">
              The free check puts 10 of those questions to ChatGPT, Gemini and Perplexity with your town filled in, then
              counts how often you come up and who gets named instead.
            </p>
          </div>
        </div>

        <div
          id="check"
          className="scroll-mt-6 self-start border border-foreground/80 bg-background p-5 shadow-[6px_6px_0_0_var(--border)] sm:p-7"
        >
          <h2 className="text-2xl">Run the free check</h2>
          <p className="mt-1 text-sm text-muted-foreground">Takes about 2 minutes. No sign-up to see your score.</p>
          <CheckForm turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY} />
        </div>
      </section>

      <section aria-labelledby="example-heading" className="border-y border-border bg-muted/70">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:gap-16">
          <div>
            <h2 id="example-heading" className="text-3xl">
              What the patient sees
            </h2>
            <p className="mt-4 leading-relaxed">
              There&apos;s no page two. The assistant picks a handful of clinics, says a line about each and moves on.
              If you&apos;re not in that handful, the patient never hears of you.
            </p>
            <p className="mt-4 text-sm text-muted-foreground">
              Illustration only. We&apos;ve blanked out the clinic names, but this is roughly how these answers read.
            </p>
          </div>

          <figure className="space-y-4 text-[0.95rem] leading-relaxed">
            <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-foreground px-4 py-2.5 text-background">
              Who is the best private dentist in Harrogate?
            </p>
            <div className="max-w-[92%] rounded-2xl rounded-bl-sm border border-border bg-background px-4 py-3">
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
            <figcaption className="sr-only">
              An example AI assistant answer naming three clinics, with the names hidden.
            </figcaption>
          </figure>
        </div>
      </section>

      <section id="how" aria-labelledby="how-heading" className="mx-auto max-w-6xl scroll-mt-6 px-5 py-14">
        <h2 id="how-heading" className="text-3xl">
          How the check works
        </h2>
        <div className="mt-8 grid gap-12 lg:grid-cols-2">
          <ol className="space-y-6">
            <Step n={1}>
              You give us the clinic&apos;s name and town. We look it up on Google Maps first, so we&apos;re checking
              your practice and not one with a similar name two counties away.
            </Step>
            <Step n={2}>We ask ChatGPT, Gemini and Perplexity each of the 10 questions listed here.</Step>
            <Step n={3}>
              Every answer gets read for whether your clinic is named, and which clinics are named instead. 30 answers,
              so one odd reply can&apos;t skew the result much.
            </Step>
            <Step n={4}>
              Your score out of 100 shows on screen. If you want the full report, with the answers and a short list of
              changes to make, leave an email and we&apos;ll send it.
            </Step>
          </ol>

          <div>
            <h3 className="text-lg">The 10 questions</h3>
            <p className="mt-1 text-sm text-muted-foreground">Written the way a patient would type them.</p>
            <ol className="mt-4 list-decimal space-y-2 pl-6 marker:text-muted-foreground">
              {QUESTIONS.map((q) => (
                <li key={q}>
                  <Question text={q} />
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section aria-labelledby="after-heading" className="mx-auto max-w-6xl px-5 py-6">
        <div className="max-w-2xl border-l-2 border-primary pl-6">
          <h2 id="after-heading" className="text-3xl">
            If the result isn&apos;t what you hoped
          </h2>
          <div className="mt-4 space-y-4 leading-relaxed">
            <p>
              {company().BRAND_NAME} also runs as a monthly service. We do the groundwork that makes an assistant more
              likely to mention you: sorting out your Google Business Profile, getting your listings right on the
              directories these tools read, adding pages to your site that answer what patients ask, and helping you
              collect more reviews.
            </p>
            <p>
              We can&apos;t promise ChatGPT will recommend you. Nobody honestly can. What you do get is the same
              questions asked the same way every month, so you can see for yourself whether anything has moved.
            </p>
          </div>
          <Link
            href="#check"
            className="mt-6 inline-flex min-h-11 items-center bg-primary px-5 font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Start with the free check
          </Link>
        </div>
      </section>

      <section aria-labelledby="faq-heading" className="mx-auto max-w-6xl px-5 py-14">
        <h2 id="faq-heading" className="text-3xl">
          Questions clinic owners ask us
        </h2>
        <div className="mt-6 max-w-3xl divide-y divide-border border-y border-border">
          {FAQ.map(({ q, a }) => (
            <details key={q} className="group py-1">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 py-3 font-medium [&::-webkit-details-marker]:hidden">
                {q}
                <span
                  aria-hidden
                  className="shrink-0 font-serif text-xl text-primary group-open:rotate-45 motion-safe:transition-transform"
                >
                  +
                </span>
              </summary>
              <p className="pb-4 leading-relaxed text-muted-foreground">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="grid grid-cols-[2.5rem_1fr] gap-3">
      <span aria-hidden className="font-serif text-3xl leading-none text-primary">
        {n}
      </span>
      <p className="leading-relaxed">{children}</p>
    </li>
  );
}

/** A blacked-out clinic name. Screen readers hear "a clinic" instead of a blank. */
function Redacted() {
  return (
    <>
      <span aria-hidden className="inline-block h-[0.95em] w-28 rounded-[2px] bg-foreground align-[-0.1em]" />
      <span className="sr-only">A clinic</span>
    </>
  );
}
