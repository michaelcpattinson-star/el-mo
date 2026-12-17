export interface AnswerCardProps {
  engine: string;
  question: string;
  intro: string;
  names: { name: string; note: string; you?: boolean }[];
  className?: string;
}

/**
 * A made-up AI answer, set like a newspaper clipping. The business we're checking for gets the
 * blue bar when it's named; when it isn't, the last line says so.
 */
export function AnswerCard({ engine, question, intro, names, className = "" }: AnswerCardProps) {
  const found = names.some((n) => n.you);
  return (
    <figure className={`border-t-4 border-black bg-white text-[var(--foreground)] ${className}`}>
      <div className="flex items-baseline justify-between border-b border-black py-2.5">
        <span className="label">Asked {engine}</span>
        <span className="label text-[var(--muted-foreground)]">Made-up example</span>
      </div>
      <p className="serif py-4 text-[1.7rem] leading-tight">&ldquo;{question}&rdquo;</p>
      <p className="text-[var(--muted-foreground)]">{intro}</p>
      <ol className="mt-3 border-t border-black">
        {names.map((n, i) => (
          <li
            key={n.name}
            className={`grid grid-cols-[2rem_minmax(0,1fr)] gap-1 border-b border-[var(--border)] px-1 py-3 ${
              n.you ? "bg-[var(--ink)] text-white" : ""
            }`}
          >
            <span className="serif text-xl leading-6">{i + 1}</span>
            <span>
              <strong className="font-semibold">{n.name}</strong>
              {n.you && <span className="label ml-2 align-middle">You</span>}
              <span className={n.you ? "text-white/80" : "text-[var(--muted-foreground)]"}> {n.note}</span>
            </span>
          </li>
        ))}
      </ol>
      {!found && <figcaption className="serif mt-3 text-xl italic">Your name isn&apos;t on the list.</figcaption>}
    </figure>
  );
}
