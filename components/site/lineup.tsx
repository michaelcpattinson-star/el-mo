export interface LineupProps {
  engine: string;
  question: string;
  names: { name: string; note: string; you?: boolean }[];
}

/**
 * A made-up AI answer. The question is a speech bubble; the answer is a numbered list of big
 * names. The business being checked is in sky blue; when it isn't named, a last line says so.
 */
export function Lineup({ engine, question, names }: LineupProps) {
  const found = names.some((n) => n.you);
  return (
    <figure>
      <p className="label text-lg opacity-70">Someone asks {engine}</p>
      <p className="bubble big mt-3 w-fit max-w-3xl bg-[var(--peach)] px-6 py-4 text-xl text-[var(--ink)] sm:text-3xl">{question}</p>
      <ol className="mt-12 space-y-4">
        {names.map((n, i) => (
          <li key={n.name} className="grid grid-cols-[3.2rem_minmax(0,1fr)] items-start gap-4 sm:grid-cols-[5rem_minmax(0,1fr)]">
            <span
              className={`big grid aspect-square place-items-center rounded-full text-xl sm:text-3xl ${
                n.you ? "bg-[var(--sky)] text-[var(--ink)]" : "border-[3px] border-current"
              }`}
            >
              {i + 1}
            </span>
            <span>
              <span className={`big block text-3xl sm:text-6xl ${n.you ? "text-[var(--sky)]" : ""}`}>
                {n.name}
                {n.you && <span className="ml-3 align-middle text-lg sm:text-2xl">← you</span>}
              </span>
              <span className="mt-1 block text-lg opacity-75">{n.note}</span>
            </span>
          </li>
        ))}
      </ol>
      {!found && <p className="big mt-8 text-3xl text-[var(--sky)] sm:text-5xl">And you? Not mentioned.</p>}
      <figcaption className="mt-6 text-sm opacity-60">Made-up names. This is roughly how the answers read.</figcaption>
    </figure>
  );
}
