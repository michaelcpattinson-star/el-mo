import { Circled } from "./scribble";

export interface AnswerCardProps {
  engine: string;
  question: string;
  intro: string;
  names: { name: string; note: string; you?: boolean }[];
  className?: string;
}

/**
 * A made-up AI answer, laid out like a chat. The business we're looking for is circled by hand
 * when it's there; when it isn't, a margin note says so.
 */
export function AnswerCard({ engine, question, intro, names, className = "" }: AnswerCardProps) {
  const found = names.some((n) => n.you);
  return (
    <figure
      className={`rounded-[1.4rem] border border-foreground/15 bg-[#fffef9] p-5 shadow-[0_2px_0_rgb(16_20_17/0.06),0_30px_60px_-30px_rgb(16_20_17/0.35)] ${className}`}
    >
      <div className="flex items-center justify-between text-xs">
        <span className="font-mono uppercase tracking-wider text-muted-foreground">{engine}</span>
        <span className="rounded-full bg-muted px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          Made-up example
        </span>
      </div>
      <p className="mt-3 ml-auto w-fit max-w-[90%] rounded-2xl rounded-br-sm bg-[var(--ink-green)] px-3.5 py-2 text-[0.92rem] leading-snug text-[var(--primary-foreground)]">
        {question}
      </p>
      <div className="mt-3 text-[0.92rem] leading-relaxed">
        <p>{intro}</p>
        <ol className="mt-2 space-y-1.5">
          {names.map((n, i) => (
            <li key={n.name} className="grid grid-cols-[1.4rem_minmax(0,1fr)]">
              <span className="font-mono text-xs leading-6 text-muted-foreground">{i + 1}.</span>
              <span>
                <strong className="font-semibold">{n.you ? <Circled>{n.name}</Circled> : n.name}</strong>
                <span className="text-muted-foreground"> {n.note}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
      {!found && (
        <figcaption className="mt-3 -rotate-1 font-display text-lg text-[var(--coral)]">…and you&apos;re not on it.</figcaption>
      )}
    </figure>
  );
}
