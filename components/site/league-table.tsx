const ENGINES = ["ChatGPT", "Gemini", "Perplexity", "Claude", "Grok"];
const ROWS: { name: string; you?: boolean; hits: boolean[] }[] = [
  { name: "The Corner Kitchen", hits: [true, true, true, false, true] },
  { name: "Costa, Newport Pagnell", hits: [false, true, true, true, true] },
  { name: "Mill House Café", hits: [true, false, true, true, false] },
  { name: "Copper Pot", you: true, hits: [true, false, false, false, false] },
];

/** The home page's hero: who five assistants name for one question. Made-up businesses and results. */
export function LeagueTable() {
  return (
    <figure className="bg-white p-5 text-[var(--foreground)] shadow-[8px_8px_0_#000] sm:p-7">
      <figcaption className="flex items-baseline justify-between gap-4 border-b-4 border-black pb-3">
        <span className="serif text-[1.7rem] leading-tight">&ldquo;Best brunch near Olney for a big group?&rdquo;</span>
        <span className="label shrink-0 text-[var(--muted-foreground)]">Sample</span>
      </figcaption>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[28rem] text-left text-[0.95rem]">
          <thead>
            <tr className="border-b border-black">
              <th className="label py-2.5">Named by</th>
              {ENGINES.map((e) => (
                <th key={e} className="label w-[4.2rem] py-2.5 text-center">
                  {e}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r) => (
              <tr key={r.name} className={`border-b border-[var(--border)] ${r.you ? "bg-[var(--ink)] text-white" : ""}`}>
                <td className="py-3 pl-1.5 font-semibold">
                  {r.name}
                  {r.you && <span className="label ml-2">You</span>}
                </td>
                {r.hits.map((h, i) => (
                  <td key={i} className="text-center text-lg" aria-label={h ? "named" : "not named"}>
                    {h ? "●" : <span className="opacity-30">○</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4 border-l-4 border-[var(--ink)] pl-3 text-[0.95rem] leading-relaxed">
        <span className="font-semibold">Why:</span> ChatGPT knows about your big upstairs room. The other four
        don&apos;t. Telling them is fix number one.
      </p>
    </figure>
  );
}
