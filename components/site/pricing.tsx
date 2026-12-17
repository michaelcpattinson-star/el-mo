import { PrimaryCta } from "./cta";
import { company } from "@/lib/company";

/** The £50 check can be bought once both Stripe keys are set; until then it says "Opening soon". */
const fullCheckOn = () => Boolean(process.env.STRIPE_SECRET_KEY?.trim() && process.env.STRIPE_WEBHOOK_SECRET?.trim());

/**
 * The two ways to use AskedFor, side by side: do it yourself with the reports, or we do it for you
 * every month. Report prices Michael set on 17 Dec 2026. The monthly plan has no published price yet.
 */
export function Pricing() {
  const soon = !fullCheckOn();
  const email = company().CONTACT_EMAIL;
  const hasEmail = !email.startsWith("[");
  const diy: [string, string, string, boolean][] = [
    ["Free", "Are you in the answer?", "One quick check on ChatGPT or Gemini. You see straight away whether you're named.", false],
    ["£50", "How you compare", "Every assistant you pick, asked from where your customers are. Who gets named instead of you.", soon],
    ["+£50", "What to do about it", "Why the assistants pick the others, and 5 changes to make, in order. Yours to keep.", true],
  ];
  const monthly = [
    "We make the changes for you: your Google profile, your website, the listings and review sites AI reads.",
    "Every month we ask the same questions again, on every assistant, and show you what moved.",
    "When an assistant changes its mind or a rival gets ahead, we see it and act on it.",
    "A real person to talk to, not a dashboard.",
  ];
  return (
    <div className="grid gap-x-8 gap-y-14 lg:grid-cols-2">
      <div className="flex flex-col">
        <p className="label text-lg opacity-70">Route 1</p>
        <h3 className="big mt-2 text-3xl sm:text-5xl">You do it</h3>
        <p className="mt-3 max-w-xl text-xl leading-snug opacity-80">
          Pay once for each report and make the changes yourself. Stop whenever you like.
        </p>
        <ul className="mt-9 space-y-8">
          {diy.map(([p, t, d, isSoon], i) => (
            <li
              key={t}
              className={`bubble ${i % 2 ? "bubble-right" : ""} grid grid-cols-[6.5rem_minmax(0,1fr)] gap-4 p-6 text-[var(--ink)] sm:grid-cols-[9.5rem_minmax(0,1fr)] ${
                i === 0 ? "bg-[var(--peach)]" : i === 1 ? "bg-white" : "bg-[var(--sky-soft)]"
              }`}
            >
              <span className="big whitespace-nowrap text-3xl sm:text-5xl">{p}</span>
              <span>
                <span className="block text-2xl font-extrabold leading-tight">{t}</span>
                <span className="mt-1 block text-lg leading-snug">{d}</span>
                {isSoon && <span className="label mt-3 inline-block rounded-full border-2 border-[var(--ink)] px-3 py-0.5 text-sm">Opening soon</span>}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-12">
          <PrimaryCta>Start free</PrimaryCta>
        </div>
      </div>

      <div className="flex flex-col">
        <p className="label text-lg opacity-70">Route 2</p>
        <h3 className="big mt-2 text-3xl sm:text-5xl">We do it for you</h3>
        <p className="mt-3 max-w-xl text-xl leading-snug opacity-80">
          A monthly plan. We do the work and keep checking, because AI answers don&apos;t stay put.
        </p>
        <div className="bubble bubble-right mt-9 flex-1 bg-[var(--butter)] p-7 text-[var(--ink)] sm:p-9">
          <p className="big text-4xl sm:text-5xl">Monthly</p>
          <ul className="mt-6 space-y-4">
            {monthly.map((m) => (
              <li key={m} className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-3 text-lg leading-snug sm:text-xl">
                <span aria-hidden className="big text-[var(--orange-deep)]">
                  ✓
                </span>
                <span>{m}</span>
              </li>
            ))}
          </ul>
          <p className="mt-7 text-lg font-bold">Price depends on what needs doing. Start with the free check, then talk to us.</p>
        </div>
        {hasEmail && (
          <div className="mt-12">
            <a
              href={`mailto:${email}?subject=${encodeURIComponent("The monthly plan")}`}
              className="bubble label inline-flex min-h-14 items-center bg-white px-7 text-xl text-[var(--ink)] transition-transform hover:-translate-y-1"
            >
              Talk to us about monthly
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
