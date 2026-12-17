import { VERTICALS } from "@/lib/site/verticals";

const INK = "#1d35c9";

const TABLE: { name: string; you?: boolean; hits: boolean[] }[] = [
  { name: "The Corner Kitchen", hits: [true, true, true, false, true] },
  { name: "Mill House Café", hits: [true, false, true, true, false] },
  { name: "Copper Pot", you: true, hits: [true, false, false, false, false] },
  { name: "Costa, Newport Pagnell", hits: [false, true, true, true, true] },
];
const ENGINES = ["ChatGPT", "Gemini", "Perplexity", "Claude", "Grok"];

/** Round 2: a newspaper. Serif headlines in sentence case, a league table as the hero, a café-menu price list. */
export function DesignTwo() {
  const [local, brands, pro] = VERTICALS;
  return (
    <div className="d2">
      <header className="mx-auto max-w-7xl px-6">
        <div className="flex items-center justify-between border-b border-black py-2">
          <span className="label">Thursday 17 December 2026</span>
          <span className="label hidden sm:inline">What the AI assistants said today</span>
          <span className="label">Log in</span>
        </div>
        <div className="flex items-end justify-between border-b-4 border-double border-black py-4">
          <span className="serif text-5xl">AskedFor</span>
          <nav className="flex items-center gap-6 pb-1 text-[0.95rem]">
            <span className="hidden md:inline">Local businesses</span>
            <span className="hidden md:inline">Brands</span>
            <span className="hidden md:inline">Professional services</span>
            <span className="text-white" style={{ background: INK, padding: "0.6rem 1rem" }}>
              Free check
            </span>
          </nav>
        </div>
      </header>

      <section className="mx-auto grid max-w-7xl gap-12 px-6 py-14 lg:grid-cols-[1fr_1.05fr]">
        <div>
          <p className="label" style={{ color: INK }}>
            The new word of mouth
          </p>
          <h1 className="serif mt-4 text-6xl sm:text-7xl lg:text-[5.6rem]">
            People ask ChatGPT who&apos;s best. Does it say you?
          </h1>
          <p className="mt-6 max-w-xl text-xl leading-relaxed text-neutral-700">
            It names two or three businesses and moves on. There&apos;s no page two. We ask the questions your
            customers ask, read every answer, and tell you plainly where you stand and what to change.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-5">
            <span className="px-6 py-4 text-lg font-semibold text-white" style={{ background: INK }}>
              Get your free check
            </span>
            <span className="text-lg underline underline-offset-4">See a sample report</span>
          </div>
        </div>

        <figure className="self-start border-t-4 border-black">
          <figcaption className="flex items-baseline justify-between border-b border-black py-3">
            <span className="serif text-2xl">&ldquo;Best brunch near Olney for a big group?&rdquo;</span>
            <span className="label text-neutral-500">Sample</span>
          </figcaption>
          <table className="w-full text-left text-[0.95rem]">
            <thead>
              <tr className="border-b border-black">
                <th className="label py-2 font-bold">Named by</th>
                {ENGINES.map((e) => (
                  <th key={e} className="label w-16 py-2 text-center">
                    {e}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {TABLE.map((r) => (
                <tr
                  key={r.name}
                  className="border-b border-neutral-300"
                  style={r.you ? { background: INK, color: "#fff" } : undefined}
                >
                  <td className="py-3 pl-1 font-semibold">{r.you ? `${r.name} (you)` : r.name}</td>
                  {r.hits.map((h, i) => (
                    <td key={i} className="text-center text-lg">
                      {h ? "●" : <span className="opacity-30">○</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-sm text-neutral-600">
            ChatGPT mentions your upstairs room. The others don&apos;t know it exists. That&apos;s fix number one.
          </p>
        </figure>
      </section>

      <section className="mx-auto max-w-7xl px-6">
        <div className="grid border-y-4 border-double border-black md:grid-cols-3">
          {[local, brands, pro].map((v, i) => (
            <article key={v.slug} className={`py-8 md:px-7 ${i > 0 ? "border-t border-black md:border-l md:border-t-0" : "md:pl-0"}`}>
              <p className="label" style={{ color: INK }}>
                {v.label}
              </p>
              <h3 className="serif mt-3 text-[2.1rem]">{v.headline}</h3>
              <p className="mt-3 leading-relaxed text-neutral-700">{v.lede.split(". ").slice(0, 2).join(". ")}.</p>
              <p className="mt-5 font-semibold underline underline-offset-4">Read on</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-12 px-6 py-20 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <h2 className="serif text-5xl sm:text-6xl">Start free. Pay only for the next step.</h2>
          <p className="mt-5 max-w-md text-lg text-neutral-700">
            Each step stands on its own. Plenty of people stop at the free check, and that&apos;s fine.
          </p>
        </div>
        <ul className="space-y-6 border-t-4 border-black pt-6">
          {[
            ["Are you in the answer?", "Free", "One quick check on ChatGPT or Gemini."],
            ["How you compare", "£50", "Every assistant, many questions, who's named instead."],
            ["What to do about it", "+£50", "Why they pick others, and five fixes in order."],
            ["We do it for you", "Monthly", "We make the changes and measure what moved."],
          ].map(([t, p, d]) => (
            <li key={t}>
              <p className="flex items-baseline">
                <span className="serif text-3xl">{t}</span>
                <span className="leader" />
                <span className="serif text-3xl" style={{ color: INK }}>
                  {p}
                </span>
              </p>
              <p className="mt-1 text-neutral-600">{d}</p>
            </li>
          ))}
        </ul>
      </section>

      <footer className="border-t-4 border-double border-black">
        <div className="mx-auto flex max-w-7xl items-baseline justify-between px-6 py-10">
          <span className="serif text-4xl">AskedFor</span>
          <span className="text-sm text-neutral-600">AI answers vary. Our results are a sample, never a guarantee.</span>
        </div>
      </footer>
    </div>
  );
}
