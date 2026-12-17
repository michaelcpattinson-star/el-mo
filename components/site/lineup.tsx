import { bright } from "./colors";

export interface LineupProps {
  engine: string;
  question: string;
  names: { name: string; note: string; you?: boolean }[];
  /** Show a pink "you?" line at the end when the business isn't named. */
  askYou?: boolean;
}

/**
 * A made-up AI answer, set as a run of huge names in different colours. The business being
 * checked shows in pink with "(you)"; when it isn't named, a pink "You?" closes the list.
 */
export function Lineup({ engine, question, names, askYou = true }: LineupProps) {
  const found = names.some((n) => n.you);
  return (
    <figure>
      <figcaption className="text-xl sm:text-2xl">
        <span className="label text-[var(--muted-foreground)]">{engine}, asked: </span>
        <span className="font-bold">&ldquo;{question}&rdquo;</span>
      </figcaption>
      <ol className="mt-6 space-y-1">
        {names.map((n, i) => (
          <li key={n.name} className="flex flex-wrap items-baseline gap-x-5">
            <span
              className="big text-[2.6rem] uppercase sm:text-7xl lg:text-[7rem]"
              style={{ color: n.you ? "var(--c-pink)" : bright(i) }}
            >
              {n.name}
              {n.you && " (you)"}
            </span>
            <span className="text-lg text-[var(--muted-foreground)]">{n.note}</span>
          </li>
        ))}
        {!found && askYou && (
          <li className="big text-[2.6rem] uppercase text-[var(--c-pink)] sm:text-7xl lg:text-[7rem]">You?</li>
        )}
      </ol>
      <p className="mt-4 text-sm text-[var(--muted-foreground)]">Made-up names. This is how the answers read.</p>
    </figure>
  );
}
