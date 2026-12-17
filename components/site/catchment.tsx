/**
 * A sketch map of the Olney area: the villages people ask from, and which town each one is sent to.
 * Positions are roughly right but not to scale. Illustrative results, not real data.
 */
const TOWNS = [
  { name: "Olney", x: 210, y: 92, you: true },
  { name: "Newport Pagnell", x: 236, y: 258 },
  { name: "Milton Keynes", x: 160, y: 352 },
];
const VILLAGES = [
  { name: "Sherington", x: 270, y: 186, to: 0 },
  { name: "Stoke Goldington", x: 150, y: 168, to: 0 },
  { name: "Lavendon", x: 330, y: 70, to: 0 },
  { name: "Emberton", x: 262, y: 128, to: 0 },
  { name: "Haversham", x: 120, y: 262, to: 2 },
  { name: "Lathbury", x: 300, y: 300, to: 1 },
  { name: "Hanslope", x: 70, y: 200, to: 2 },
];

export function Catchment() {
  return (
    <figure className="rounded-[1.4rem] border border-foreground/15 bg-[#fffef9] p-4">
      <svg viewBox="0 0 400 400" role="img" aria-label="Sketch map: from most villages around Olney, AI sends people to Olney; from Haversham and Hanslope it sends them to Milton Keynes." className="h-auto w-full">
        <path d="M0 232 C 80 214, 140 246, 200 226 S 330 206, 400 218" fill="none" stroke="#c9e3ff" strokeWidth="14" strokeLinecap="round" />
        {VILLAGES.map((v) => {
          const t = TOWNS[v.to];
          const mx = (v.x + t.x) / 2 + 14;
          const my = (v.y + t.y) / 2 - 10;
          return (
            <path
              key={v.name}
              d={`M${v.x} ${v.y} Q ${mx} ${my} ${t.x} ${t.y}`}
              fill="none"
              stroke={t.you ? "var(--ink-green)" : "var(--coral)"}
              strokeWidth="2"
              strokeDasharray="5 5"
            />
          );
        })}
        {VILLAGES.map((v) => (
          <g key={v.name}>
            <circle cx={v.x} cy={v.y} r="5" fill="#fffef9" stroke="var(--foreground)" strokeWidth="2" />
            <text x={v.x + 9} y={v.y + 4} fontSize="12" fill="var(--muted-foreground)">
              {v.name}
            </text>
          </g>
        ))}
        {TOWNS.map((t) => (
          <g key={t.name}>
            <circle cx={t.x} cy={t.y} r={t.you ? 16 : 11} fill={t.you ? "var(--highlight)" : "var(--coral)"} stroke="var(--foreground)" strokeWidth="2" />
            <text x={t.x + (t.you ? 22 : 16)} y={t.y + 5} fontSize="15" fontWeight="700" fill="var(--foreground)" style={{ fontFamily: "var(--font-display)" }}>
              {t.name}
            </text>
          </g>
        ))}
      </svg>
      <figcaption className="flex flex-wrap gap-x-5 gap-y-1 px-2 pb-1 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-2"><span className="h-3 w-3 rounded-full border-2 border-foreground bg-[var(--highlight)]" /> AI sends them to you</span>
        <span className="inline-flex items-center gap-2"><span className="h-3 w-3 rounded-full border-2 border-foreground bg-[var(--coral)]" /> AI sends them elsewhere</span>
        <span>Illustration, not real results.</span>
      </figcaption>
    </figure>
  );
}
