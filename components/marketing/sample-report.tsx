/**
 * The hero picture: what a finished free check looks like, drawn in HTML with made-up figures.
 * It is labelled as a sample on its face, so nobody reads it as a real clinic's result.
 */
const ENGINES = [
  { name: "ChatGPT", hits: 3 },
  { name: "Gemini", hits: 2 },
  { name: "Perplexity", hits: 1 },
  { name: "Claude", hits: 2 },
  { name: "Grok", hits: 1 },
];

const NAMED = [
  { name: "Competitor A", n: 34 },
  { name: "Competitor B", n: 22 },
  { name: "Competitor C", n: 15 },
  { name: "Your clinic", n: 9, you: true },
];

export function SampleReport() {
  return (
    <figure className="relative">
      <div className="overflow-hidden rounded-xl border border-border bg-background shadow-[0_1px_0_rgb(0_0_0/0.04),0_24px_48px_-24px_rgb(0_0_0/0.25)]">
        <div className="flex items-center justify-between gap-3 border-b border-border bg-muted/60 px-4 py-2.5 font-mono text-xs text-muted-foreground">
          <span className="truncate">Free check · Private dentist · Harrogate</span>
          <span className="shrink-0 rounded-full border border-border bg-background px-2 py-0.5 text-[11px] text-foreground">
            Sample data
          </span>
        </div>

        <div className="grid gap-6 p-5 sm:grid-cols-[auto_minmax(0,1fr)] sm:p-6">
          <div className="sm:border-r sm:border-border sm:pr-6">
            <p className="font-mono text-xs text-muted-foreground">Visibility score</p>
            <p className="mt-1 text-6xl font-semibold tracking-tight text-accent">
              18<span className="text-2xl text-muted-foreground">/100</span>
            </p>
            <p className="mt-1 text-sm text-muted-foreground">Named in 9 of 50 answers</p>
          </div>

          <ul className="space-y-3 self-center">
            {ENGINES.map((e) => (
              <li key={e.name} className="grid grid-cols-[6.5rem_minmax(0,1fr)_3rem] items-center gap-3 text-sm">
                <span>{e.name}</span>
                <span className="h-1.5 rounded-full bg-muted">
                  <span className="block h-1.5 rounded-full bg-foreground" style={{ width: `${e.hits * 10}%` }} />
                </span>
                <span className="text-right font-mono text-xs text-muted-foreground">{e.hits}/10</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="border-t border-border p-5 sm:p-6">
          <p className="font-mono text-xs text-muted-foreground">Named most often in the 50 answers</p>
          <ol className="mt-3 space-y-2.5">
            {NAMED.map((c) => (
              <li key={c.name} className="grid grid-cols-[7.5rem_minmax(0,1fr)_2rem] items-center gap-3 text-sm">
                <span className={c.you ? "font-medium text-accent" : ""}>{c.name}</span>
                <span className="h-1.5 rounded-full bg-muted">
                  <span
                    className={`block h-1.5 rounded-full ${c.you ? "bg-accent" : "bg-stone-400"}`}
                    style={{ width: `${(c.n / 50) * 100}%` }}
                  />
                </span>
                <span className="text-right font-mono text-xs text-muted-foreground">{c.n}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <figcaption className="mt-3 font-mono text-xs text-muted-foreground">
        Illustration of a results page. Figures and names are made up.
      </figcaption>
    </figure>
  );
}
