/** Horizontal bars with direct labels. One hue; `highlight` rows use the series colour, the rest stay neutral. */
export function BarList({ rows, max }: { rows: { label: string; value: number; display: string; highlight?: boolean; note?: string }[]; max: number }) {
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.label} title={`${r.label}: ${r.display}`}>
          <div className="flex justify-between text-sm">
            <span className={r.highlight ? "font-semibold" : ""}>{r.label}</span>
            <span className="tabular-nums">{r.display}</span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-muted">
            <div
              className={`h-2 rounded-full ${r.highlight ? "bg-chart-1" : "bg-muted-foreground/50"}`}
              style={{ width: `${max > 0 ? Math.max(2, (r.value / max) * 100) : 0}%` }}
            />
          </div>
          {r.note && <p className="mt-1 text-xs text-muted-foreground">{r.note}</p>}
        </li>
      ))}
    </ul>
  );
}
