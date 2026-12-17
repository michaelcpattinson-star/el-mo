import "@fontsource-variable/newsreader/standard.css";
import "@fontsource-variable/newsreader/standard-italic.css";

export const metadata = { title: "Design round 4 (draft)", robots: { index: false } };

/** A grey box standing in for one of Michael's own photos. */
function Photo({ label, className = "" }: { label: string; className?: string }) {
  return (
    <div className={`grid place-items-center bg-neutral-200 p-4 text-center font-sans text-sm text-neutral-500 ${className}`}>
      [PHOTO: {label}]
    </div>
  );
}

/**
 * Round 4 draft: a letter from Michael, not a product page. One column, his photos, his voice,
 * one ask. Square-bracket placeholders are things only he can supply.
 */
export default function Page() {
  return (
    <div
      className="min-h-screen bg-white text-[#1a1a1a]"
      style={{ fontFamily: "'Newsreader Variable', Georgia, serif" }}
    >
      <header className="mx-auto flex max-w-[40rem] items-baseline justify-between px-5 pt-8 font-sans text-sm">
        <span className="text-lg font-semibold">AskedFor</span>
        <span className="text-neutral-500">Michael [MICHAEL: surname?], Olney</span>
      </header>

      <main className="mx-auto max-w-[40rem] px-5 pb-24 pt-12 text-[1.3rem] leading-[1.6]">
        <Photo label="Michael, outside on the Market Place, not posed" className="aspect-[4/3] w-full" />

        <h1 className="mt-10 text-[2.6rem] font-medium leading-[1.1] tracking-[-0.02em]">
          I asked ChatGPT where to get a coffee in Olney. It sent me to [MICHAEL: what it actually said].
        </h1>

        <div className="mt-8 space-y-6">
          <p>Hello. I&apos;m Michael. I live [MICHAEL: where exactly].</p>
          <p>
            A lot of people have stopped googling things. They just ask ChatGPT, or Gemini, or Copilot at work, and it
            gives them two or three names. Not a page of links. Two or three names. And they go with one of them.
          </p>
          <p>
            So I started asking it the stuff people round here ask. Best brunch. A plumber who can come today. A
            hairdresser who&apos;s good with curly hair. And then the bigger stuff - top 10 appointment booking
            software, the best niche AI consultancies in the world (I used to work at Network Rail, and [MICHAEL: what
            you saw there about how suppliers got picked]).
          </p>
          <p>
            The answers were a bit nuts. [MICHAEL: one thing that surprised you, e.g. a place that closed years ago,
            or a brilliant one it never mentions.]
          </p>
          <p>So that&apos;s what AskedFor does. I ask the questions your customers ask, lots of times, and read every answer. Then I tell you:</p>
          <ul className="list-disc space-y-2 pl-6">
            <li>whether you get named (free, one go on ChatGPT or Gemini)</li>
            <li>who gets named instead, and how often (£50)</li>
            <li>why they get picked and you don&apos;t, and 5 things to change (another £50)</li>
          </ul>
          <p>
            If you&apos;d rather I just did the changes, I can do that too and check every month whether it worked. I
            can&apos;t promise ChatGPT will pick you. Nobody can, whatever they tell you.
          </p>
        </div>

        <div className="my-12 grid grid-cols-2 gap-3">
          <Photo label="a shop front in Olney" className="aspect-square" />
          <Photo label="a printed report on a café table" className="aspect-square" />
        </div>

        <h2 className="text-[1.9rem] font-medium leading-tight">Who it&apos;s for</h2>
        <div className="mt-4 space-y-6">
          <p>
            <a href="/local" className="underline">Local places</a> - cafés, hairdressers, plumbers, the mobile
            mechanic. I ask from the villages round you, because someone in Sherington wants a coffee too, and right
            now AI might be sending them to Milton Keynes.
          </p>
          <p>
            <a href="/brands" className="underline">Brands and software</a> that sell across the country or the
            world. The buyer asks Copilot for a top 10. You want to be on it.
          </p>
          <p>
            <a href="/professional-services" className="underline">Consultancies, firms, specialists.</a> Same idea,
            asked from wherever your clients are.
          </p>
        </div>

        <div className="mt-14 border-t-2 border-[#1a1a1a] pt-8">
          <p className="text-[1.9rem] font-medium leading-tight">Want me to check yours?</p>
          <p className="mt-3">
            Tell me the business and the town. I&apos;ll run the free one and email you what came back. No sales call
            (I hate them too).
          </p>
          <a
            href="/start"
            className="mt-6 inline-block bg-[#1a1a1a] px-6 py-3.5 font-sans text-lg font-semibold text-white hover:bg-black"
          >
            Check my business
          </a>
          <p className="mt-10">Cheers,</p>
          <p className="text-[2rem] italic">Michael</p>
        </div>
      </main>
    </div>
  );
}
