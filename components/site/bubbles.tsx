/** A wall of the questions people ask, as speech bubbles of different colours, slightly offset. */
const STYLES = [
  "bg-[var(--ink)] text-white",
  "bg-white text-[var(--ink)]",
  "bg-[var(--sky-soft)] text-[var(--ink)]",
];

export function BubbleWall({ items, tone = "orange" }: { items: string[]; tone?: "orange" | "white" }) {
  return (
    <ul className={`flex flex-wrap gap-x-4 gap-y-7 ${tone === "white" ? "" : ""}`}>
      {items.map((q, i) => (
        <li
          key={q}
          className={`bubble ${i % 2 ? "bubble-right" : ""} big px-6 py-4 text-lg sm:text-2xl ${
            tone === "white" && i % 3 === 1 ? "bg-[var(--orange)] text-[var(--ink)]" : STYLES[i % 3]
          }`}
          style={{ transform: `translateY(${(i % 3) * 6}px)` }}
        >
          {q}
        </li>
      ))}
    </ul>
  );
}
