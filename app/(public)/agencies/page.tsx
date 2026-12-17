import { PrimaryCta } from "@/components/site/cta";
import { Stale } from "@/components/site/stale";
import { company } from "@/lib/company";

export const metadata = {
  title: "For marketing agencies",
  description:
    "Your clients will ask whether ChatGPT and Gemini recommend them. Work with AskedFor to give them the answer and do the work that follows.",
};

const TOGETHER: [string, string, string | null][] = [
  [
    "Check any client",
    "Run the free check on a client today and see whether the assistants name them, and who they name instead. It's a good way to start the conversation.",
    null,
  ],
  [
    "Reports in your client's colours",
    "The fuller reports are being built to look like the business they're about, not like us, so they sit well in your own client work.",
    "In the works",
  ],
  [
    "You do the work, or we do",
    "Some agencies will want to make the changes themselves. Others will want us to do it alongside them. We'll fit around how you work.",
    null,
  ],
];

export default function AgenciesPage() {
  const email = company().CONTACT_EMAIL;
  const hasEmail = !email.startsWith("[");
  return (
    <>
      <section className="bg-[var(--sky-soft)] px-5 pb-20 pt-12 sm:px-8 sm:pt-20">
        <p className="label text-xl">For marketing agencies</p>
        <h1 className="mt-4 max-w-6xl text-[2.6rem] sm:text-[4.4rem] lg:text-[5.6rem]">
          Your clients are about to ask you about AI.
        </h1>
        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-end">
          <p className="max-w-3xl text-2xl font-semibold leading-snug sm:text-[1.75rem]">
            Their customers are asking ChatGPT and Gemini who to buy from, and sooner or later a client will ask you
            whether they come up. We can help you answer that, and do something about it.
          </p>
          <div className="flex flex-wrap items-center gap-5 lg:justify-end">
            {hasEmail ? (
              <a
                href={`mailto:${email}?subject=${encodeURIComponent("Working together (agency)")}`}
                className="bubble label inline-flex min-h-14 items-center bg-[var(--orange)] px-7 text-xl text-[var(--ink)] transition-transform hover:-translate-y-1"
              >
                Talk to us
              </a>
            ) : null}
            <PrimaryCta dark={hasEmail}>Check a client free</PrimaryCta>
          </div>
        </div>
      </section>

      <section aria-labelledby="together-heading" className="px-5 py-20 sm:px-8">
        <h2 id="together-heading" className="text-4xl sm:text-7xl">
          What we can do together
        </h2>
        <ul className="mt-12 grid gap-x-5 gap-y-10 lg:grid-cols-3">
          {TOGETHER.map(([t, d, tag], i) => (
            <li key={t} className={`bubble ${i % 2 ? "bubble-right" : ""} flex flex-col p-8 ${i === 1 ? "bg-[var(--butter)]" : "bg-[var(--peach)]"}`}>
              <span className="big text-2xl sm:text-3xl">{t}</span>
              <span className="mt-4 text-lg leading-snug sm:text-xl">{d}</span>
              {tag && <span className="label mt-5 w-fit rounded-full border-2 border-[var(--ink)] px-3 py-0.5 text-sm">{tag}</span>}
            </li>
          ))}
        </ul>
      </section>

      <Stale />

      <section className="bg-[var(--ink)] px-5 py-20 text-white sm:px-8">
        <h2 className="max-w-5xl text-4xl sm:text-6xl">
          We&apos;re working this out with the first few agencies.{" "}
          <span className="text-[var(--orange)]">Want to be one?</span>
        </h2>
        <p className="mt-6 max-w-3xl text-xl leading-snug text-white/80 sm:text-2xl">
          The agency side is new, so nothing&apos;s fixed yet. Tell us about your clients and how you like to work, and
          we&apos;ll put something together that makes sense for both of us.
        </p>
        <div className="mt-12 flex flex-wrap items-center gap-5">
          {hasEmail && (
            <a
              href={`mailto:${email}?subject=${encodeURIComponent("Working together (agency)")}`}
              className="bubble label inline-flex min-h-14 items-center bg-[var(--orange)] px-7 text-xl text-[var(--ink)] transition-transform hover:-translate-y-1"
            >
              Email us
            </a>
          )}
          <PrimaryCta dark={false}>Check a client free</PrimaryCta>
        </div>
      </section>
    </>
  );
}
