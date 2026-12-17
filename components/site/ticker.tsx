/** A full-width band of text scrolling sideways. The words are repeated so the loop has no gap. */
export function Ticker({
  items,
  bg,
  color = "#000",
  size = "text-4xl sm:text-6xl",
}: {
  items: string[];
  bg: string;
  color?: string;
  size?: string;
}) {
  const run = items.map((t) => (
    <span key={t} className="flex items-center">
      <span className="px-6">{t}</span>
      <span aria-hidden>•</span>
    </span>
  ));
  return (
    <div className="overflow-hidden py-4" style={{ background: bg, color }}>
      <p className={`big ticker whitespace-nowrap uppercase ${size}`} aria-label={items.join(", ")}>
        <span className="flex" aria-hidden>
          {run}
        </span>
        <span className="flex" aria-hidden>
          {run}
        </span>
      </p>
    </div>
  );
}
