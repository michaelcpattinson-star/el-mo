import { VERTICALS } from "@/lib/site/verticals";

const BLUE = "#1d35c9";

/** Round 1: a poster. Full-bleed colour, very narrow capitals, square edges, ruled lists. */
export function DesignOne() {
  const [local, brands, pro] = VERTICALS;
  return (
    <div className="d1">
      <header className="border-b-2 border-black">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <span className="cond text-3xl">AskedFor</span>
          <nav className="flex items-center gap-7 text-sm font-semibold uppercase tracking-wide">
            <span className="hidden md:inline">Local</span>
            <span className="hidden md:inline">Brands</span>
            <span className="hidden md:inline">Professional services</span>
            <span className="hidden md:inline">Pricing</span>
            <span className="bg-black px-4 py-2.5 text-white">Free check</span>
          </nav>
        </div>
      </header>

      <section style={{ background: BLUE }} className="text-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-6 py-16 lg:grid-cols-[1.25fr_1fr] lg:py-24">
          <div>
            <h1 className="cond text-[5.5rem] sm:text-[8.5rem] lg:text-[10.5rem]">
              Ask AI
              <br />
              who&apos;s best.
              <br />
              <span className="text-black">Hear your name.</span>
            </h1>
          </div>
          <div className="flex flex-col justify-end">
            <p className="text-xl leading-snug">
              People don&apos;t scroll ten blue links any more. They ask ChatGPT, and it names two or three businesses.
              We find out if you&apos;re one of them, and what it takes to be.
            </p>
            <div className="mt-8 flex gap-3">
              <span className="bg-white px-6 py-4 font-bold uppercase tracking-wide text-black">Get your free check</span>
              <span className="border-2 border-white px-6 py-4 font-bold uppercase tracking-wide">How it works</span>
            </div>
          </div>
        </div>
        <div className="border-t-2 border-white/30">
          <div className="mx-auto max-w-7xl px-6 py-8">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/70">
              ChatGPT, asked: &ldquo;{local.example.question}&rdquo;
            </p>
            <ol className="mt-4 grid border-t border-white/40">
              {local.example.names.map((n, i) => (
                <li
                  key={n.name}
                  className={`grid grid-cols-[4rem_1fr] items-baseline border-b border-white/40 py-3 sm:grid-cols-[6rem_18rem_1fr] ${n.you ? "bg-black px-3" : ""}`}
                >
                  <span className="cond text-5xl">{i + 1}</span>
                  <span className="cond text-4xl">{n.name}</span>
                  <span className="col-span-2 text-white/80 sm:col-span-1">{n.note}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="border-b-2 border-black bg-black py-5 text-white">
        <p className="cond overflow-hidden whitespace-nowrap px-6 text-4xl">
          Best coffee near Olney / Plumber who can come today / Top 10 booking software / Niche AI consultancies in
          Europe / Hairdresser good with curly hair
        </p>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-20">
        <h2 className="cond max-w-4xl text-7xl sm:text-8xl">Someone is asking about you</h2>
        <div className="mt-14 grid border-t-2 border-black md:grid-cols-3">
          {[local, brands, pro].map((v, i) => (
            <div key={v.slug} className={`py-8 md:px-8 ${i > 0 ? "border-t-2 border-black md:border-l-2 md:border-t-0" : "md:pl-0"}`}>
              <p className="cond text-8xl" style={{ color: BLUE }}>
                0{i + 1}
              </p>
              <h3 className="cond mt-4 text-5xl">{v.label}</h3>
              <p className="mt-3 text-lg">{v.kicker}.</p>
              <p className="mt-6 border-l-4 pl-4 text-lg italic" style={{ borderColor: BLUE }}>
                &ldquo;{v.example.question}&rdquo;
              </p>
              <p className="mt-6 font-bold uppercase tracking-wide underline underline-offset-4">Read more</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t-2 border-black">
        <div className="mx-auto grid max-w-7xl px-6 py-20 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
          <h2 className="cond text-7xl sm:text-8xl">Start free. Pay for the next step.</h2>
          <table className="mt-10 w-full border-t-2 border-black text-left lg:mt-0">
            <tbody>
              {[
                ["Free", "Are you in the answer?", "One quick check on ChatGPT or Gemini."],
                ["£50", "How you compare", "Every assistant, many questions, who's named instead."],
                ["+£50", "What to do about it", "Why they pick others, and five fixes in order."],
                ["Monthly", "We do it for you", "We make the changes and measure what moved."],
              ].map(([p, t, d]) => (
                <tr key={t} className="border-b-2 border-black align-baseline">
                  <td className="cond py-5 pr-6 text-6xl" style={{ color: BLUE }}>
                    {p}
                  </td>
                  <td className="py-5">
                    <p className="text-xl font-bold">{t}</p>
                    <p className="mt-1">{d}</p>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <footer className="bg-black px-6 py-14 text-white">
        <div className="mx-auto max-w-7xl">
          <p className="cond text-[7rem] sm:text-[12rem]">AskedFor</p>
        </div>
      </footer>
    </div>
  );
}
