"use client";

import { useEffect, useRef, useState } from "react";
import type { TrendPoint } from "@/lib/dashboard";

const H = 240;
const PAD = { top: 16, right: 16, bottom: 32, left: 44 };
const pct = (v: number) => `${Math.round(v * 100)}%`;
const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Europe/London" });

/** Mention rate over time: one series, crosshair tooltip, model-change markers, table view. */
export function TrendChart({ points }: { points: TrendPoint[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const [W, setW] = useState(640);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  if (points.length === 0) return <p className="text-sm text-muted-foreground">Your first tracking run hasn&apos;t finished yet.</p>;

  const max = Math.max(0.5, ...points.map((p) => p.mentionRate));
  const top = Math.ceil(max * 4) / 4; // round up to 25% steps
  const iw = W - PAD.left - PAD.right;
  const ih = H - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (points.length === 1 ? iw / 2 : (i / (points.length - 1)) * iw);
  const y = (v: number) => PAD.top + ih - (v / top) * ih;
  const ticks = [0, 0.25, 0.5, 0.75, 1].filter((t) => t <= top + 1e-9);
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p.mentionRate)}`).join(" ");
  const h = hover === null ? null : points[hover];
  const labelEvery = Math.ceil(points.length / Math.max(2, Math.floor(W / 90)));

  const nearest = (clientX: number, rect: DOMRect) => {
    const sx = ((clientX - rect.left) / rect.width) * W;
    let best = 0;
    points.forEach((_, i) => {
      if (Math.abs(x(i) - sx) < Math.abs(x(best) - sx)) best = i;
    });
    return best;
  };

  return (
    <figure>
      <div ref={box} className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          width={W}
          height={H}
          className="block touch-none"
          role="img"
          aria-label={`Mention rate over ${points.length} runs, latest ${pct(points.at(-1)!.mentionRate)}`}
          onPointerMove={(e) => setHover(nearest(e.clientX, e.currentTarget.getBoundingClientRect()))}
          onPointerLeave={() => setHover(null)}
        >
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} stroke="var(--border)" strokeWidth={1} />
              <text x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize={11} fill="var(--muted-foreground)">
                {pct(t)}
              </text>
            </g>
          ))}
          {points.map((p, i) =>
            p.modelChanged ? (
              <g key={`m${p.runId}`}>
                <line x1={x(i)} x2={x(i)} y1={PAD.top} y2={PAD.top + ih} stroke="var(--muted-foreground)" strokeDasharray="3 3" strokeWidth={1} />
                <text x={x(i) + 4} y={PAD.top + 10} fontSize={10} fill="var(--muted-foreground)">
                  AI model updated
                </text>
              </g>
            ) : null,
          )}
          {points.map((p, i) =>
            i % labelEvery === 0 || i === points.length - 1 ? (
              <text key={`x${p.runId}`} x={x(i)} y={H - 10} textAnchor={points.length > 1 && i === points.length - 1 ? "end" : points.length > 1 && i === 0 ? "start" : "middle"} fontSize={11} fill="var(--muted-foreground)">
                {day(p.at)}
              </text>
            ) : null,
          )}
          <path d={path} fill="none" stroke="var(--chart-1)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          {h && <line x1={x(hover!)} x2={x(hover!)} y1={PAD.top} y2={PAD.top + ih} stroke="var(--foreground)" strokeOpacity={0.3} strokeWidth={1} />}
          {points.map((p, i) => (
            <circle key={p.runId} cx={x(i)} cy={y(p.mentionRate)} r={hover === i ? 5 : 4} fill="var(--chart-1)" stroke="var(--background)" strokeWidth={2} />
          ))}
          <text x={x(points.length - 1)} y={y(points.at(-1)!.mentionRate) - 10} textAnchor="end" fontSize={12} fontWeight={600} fill="var(--foreground)">
            {pct(points.at(-1)!.mentionRate)}
          </text>
        </svg>
        {h && (
          <div
            role="status"
            className="pointer-events-none absolute top-0 whitespace-nowrap rounded-lg border border-border bg-background px-3 py-2 text-sm shadow-sm"
            style={{ left: `${(x(hover!) / W) * 100}%`, transform: hover! > points.length / 2 ? "translateX(-105%)" : "translateX(5%)" }}
          >
            <p className="font-semibold">{day(h.at)}</p>
            <p>Mentioned in {pct(h.mentionRate)} of answers</p>
            <p className="text-muted-foreground">Score {Math.round(h.score)} · {h.answersOk} answers</p>
            {h.modelChanged && <p className="text-muted-foreground">An AI model changed this week</p>}
          </div>
        )}
      </div>
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-muted-foreground">Show as a table</summary>
        <table className="mt-2 w-full text-left">
          <thead>
            <tr className="text-muted-foreground">
              <th className="py-1 font-medium">Week</th>
              <th className="py-1 font-medium">Mention rate</th>
              <th className="py-1 font-medium">Score</th>
              <th className="py-1 font-medium">Answers</th>
            </tr>
          </thead>
          <tbody>
            {points.map((p) => (
              <tr key={p.runId} className="border-t border-border">
                <td className="py-1">{day(p.at)}{p.modelChanged ? " (model updated)" : ""}</td>
                <td className="py-1">{pct(p.mentionRate)}</td>
                <td className="py-1">{Math.round(p.score)}</td>
                <td className="py-1">{p.answersOk}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
