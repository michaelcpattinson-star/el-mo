import { PageSkeleton } from "@/components/page-skeleton";
import Link from "next/link";
import { Suspense } from "react";
import { BarList } from "@/components/dashboard/bar-list";
import { TrendChart } from "@/components/dashboard/trend-chart";
import { dateUK } from "@/components/admin/nav";
import { ENGINE_LABELS } from "@/lib/checks/result";
import { buildTrend, competitorShares, latestByEngine } from "@/lib/dashboard";
import { loadDashboard } from "@/lib/db/dashboard-store";
import type { EngineId } from "@/lib/engines/types";
import { requireClientUser } from "@/lib/supabase/server";

const box = "rounded-card border border-border p-4";
const pct = (v: number) => `${Math.round(v * 100)}%`;
const ENGINES: EngineId[] = ["openai", "gemini", "perplexity"];

async function Dashboard() {
  const { db, clientId } = await requireClientUser();
  const d = await loadDashboard(db, clientId);
  const trend = buildTrend(d.history, d.modelsByRun);
  const byEngine = latestByEngine(d.history);
  const ok = d.latest.filter((a) => a.status === "ok");
  const shares = competitorShares({ name: d.client.business_name, town: d.client.town }, d.competitors, ok);
  const prev = trend.at(-2);
  const now = trend.at(-1);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{d.client.business_name}: your AI visibility</h1>
        <p className="text-muted-foreground">
          {d.client.town} · last checked {dateUK(d.client.last_run_at)}
        </p>
      </div>

      {now && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className={box}>
            <p className="text-sm text-muted-foreground">Mentioned in</p>
            <p className="text-4xl font-semibold">{pct(now.mentionRate)}</p>
            <p className="text-sm text-muted-foreground">
              of {now.answersOk} AI answers this week
              {prev ? ` (${now.mentionRate >= prev.mentionRate ? "up" : "down"} from ${pct(prev.mentionRate)})` : ""}
            </p>
          </div>
          <div className={box}>
            <p className="text-sm text-muted-foreground">Visibility score</p>
            <p className="text-4xl font-semibold">{Math.round(now.score)}<span className="text-lg text-muted-foreground"> / 100</span></p>
            <p className="text-sm text-muted-foreground">Higher when AI names you first, not just anywhere in the answer</p>
          </div>
        </div>
      )}

      <section className={box}>
        <h2 className="font-semibold">How often AI assistants mention you, week by week</h2>
        <div className="mt-3">
          <TrendChart points={trend} />
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          AI answers vary from one ask to the next, so we ask every question on every assistant each week and look at the trend, not one week on its own.
          Moves of a few points are normal noise.
        </p>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section className={box}>
          <h2 className="mb-3 font-semibold">By assistant, latest week</h2>
          <BarList
            max={1}
            rows={ENGINES.map((e) => {
              const r = byEngine[e];
              return { label: ENGINE_LABELS[e], value: r ? Number(r.mention_rate) : 0, display: r ? pct(Number(r.mention_rate)) : "No data", highlight: true };
            })}
          />
        </section>
        <section className={box}>
          <h2 className="mb-3 font-semibold">You and your competitors, latest week</h2>
          {d.competitors.length === 0 ? (
            <p className="text-sm text-muted-foreground">We&apos;ll add the competitors you want to track.</p>
          ) : (
            <BarList
              max={Math.max(1, ...shares.map((s) => s.mentions))}
              rows={shares.map((s) => ({ label: s.isYou ? `${s.name} (you)` : s.name, value: s.mentions, display: `${s.mentions} of ${ok.length} answers`, highlight: s.isYou }))}
            />
          )}
        </section>
      </div>

      <section className={box}>
        <h2 className="font-semibold">The questions we ask</h2>
        <ul className="mt-2 divide-y divide-border text-sm">
          {d.prompts.map((p) => {
            const answers = ok.filter((a) => a.promptId === p.id);
            const named = answers.filter((a) => a.mentions.some((m) => m.isTarget)).length;
            return (
              <li key={p.id} className="flex items-center justify-between gap-4 py-2">
                <Link href={`/app/prompts/${p.id}`} className="hover:underline">
                  {p.template_text.replaceAll("{town}", d.client.town)}
                </Link>
                <span className="shrink-0 text-muted-foreground">{answers.length ? `Named by ${named} of ${answers.length}` : "Not asked yet"}</span>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<PageSkeleton label="Loading your dashboard" />}>
      <Dashboard />
    </Suspense>
  );
}
