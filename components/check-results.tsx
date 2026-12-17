"use client";

import { useEffect, useState } from "react";
import type { CheckResult } from "@/lib/checks/result";
import { ENGINE_IDS, ENGINE_LABELS as LABELS } from "@/lib/engines/types";
import { naturalList } from "@/lib/text";
import { EmailGate } from "./email-gate";
import { FullCheckResults } from "./full-check-results";
import { GeneralCheckResults } from "./general-check-results";

const POLL_MS = 2000;
const GIVE_UP_MS = 10 * 60 * 1000;

export function CheckResults({
  runId,
  showEmailGate = true,
  contactEmail = null,
  fullCheckPrice = null,
}: {
  runId: string;
  showEmailGate?: boolean;
  /** Shown on general checks as "email us for the full report". */
  contactEmail?: string | null;
  /** Price of the full check when payments are on, e.g. "£50". */
  fullCheckPrice?: string | null;
}) {
  const [result, setResult] = useState<CheckResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const startedAt = Date.now();
    async function poll() {
      try {
        const res = await fetch(`/api/check/${runId}`, { cache: "no-store" });
        if (res.status === 404) {
          if (!stopped) setError("We couldn't find this check.");
          return;
        }
        if (!res.ok) throw new Error("Something went wrong loading your results.");
        const json = (await res.json()) as CheckResult;
        if (stopped) return;
        setResult(json);
        setError(null);
        if (json.done) return;
      } catch (err) {
        if (!stopped) setError(err instanceof Error ? err.message : "Something went wrong.");
      }
      if (Date.now() - startedAt > GIVE_UP_MS) {
        setError("This is taking longer than usual. Refresh the page in a minute to see your results.");
        return;
      }
      if (!stopped) timer = setTimeout(poll, POLL_MS);
    }
    poll();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [runId]);

  if (!result) {
    return error ? <Alert>{error}</Alert> : <p className="text-muted-foreground">Loading…</p>;
  }

  if (result.kind) {
    return (
      <>
        {result.paid ? (
          <FullCheckResults result={result} contactEmail={contactEmail} />
        ) : (
          <GeneralCheckResults result={result} contactEmail={contactEmail} fullCheckPrice={fullCheckPrice} />
        )}
        {error && <Alert>{error}</Alert>}
      </>
    );
  }

  const { business, summary } = result;
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <header>
        <p className="font-mono text-xs text-muted-foreground">AI visibility check</p>
        <h1 className="text-3xl sm:text-4xl">
          {business.name}, {business.town}
        </h1>
      </header>

      {!result.done && <Progress result={result} />}
      {error && <Alert>{error}</Alert>}

      {result.done && result.status === "failed" && (
        <Alert>We couldn&apos;t get answers from the AI tools just now. Please try again in a few minutes.</Alert>
      )}

      {result.done && summary && (
        <>
          <section className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-border bg-background p-6 text-center">
              <p className="font-mono text-xs text-muted-foreground">Visibility score</p>
              <p className="text-7xl font-semibold tracking-tight text-accent" data-testid="score">
                {Math.round(summary.score)}
              </p>
              <p className="text-sm text-muted-foreground">out of 100</p>
            </div>
            <div className="rounded-xl border border-border bg-background p-6">
              <p className="text-lg font-semibold" data-testid="mentioned">
                Mentioned in {summary.mentionedIn} of {summary.answersOk} answers
              </p>
              <ul className="mt-3 space-y-1 text-sm">
                {engineList(result).map((e) => {
                  const s = result.byEngine[e];
                  return (
                    <li key={e} className="grid grid-cols-[5.5rem_minmax(0,1fr)_auto] items-center gap-3">
                      <span>{LABELS[e]}</span>
                      <span aria-hidden className="h-1.5 rounded-full bg-muted">
                        <span
                          className="block h-1.5 rounded-full bg-foreground"
                          style={{ width: s && s.answersOk ? `${(s.mentionedIn / s.answersOk) * 100}%` : "0%" }}
                        />
                      </span>
                      <span className="font-mono text-xs text-muted-foreground">{s ? `${s.mentionedIn} of ${s.answersOk}` : "no answer"}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>

          {result.competitors.length > 0 && (
            <section>
              <h2 className="text-xl font-semibold">Recommended instead of you</h2>
              <ol className="mt-3 divide-y divide-border rounded-xl border border-border" data-testid="competitors">
                {result.competitors.map((c, i) => (
                  <li key={c.name} className="flex items-baseline justify-between gap-3 px-4 py-3">
                    <span>
                      {i + 1}. {c.name}
                    </span>
                    <span className="shrink-0 whitespace-nowrap font-mono text-xs text-muted-foreground">named in {c.mentions} answers</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {result.example && (
            <section>
              <h2 className="text-xl font-semibold">What {LABELS[result.example.engine]} said</h2>
              <p className="mt-2 text-sm text-muted-foreground">Asked: &ldquo;{result.example.prompt}&rdquo;</p>
              <blockquote className="mt-3 whitespace-pre-wrap rounded-r-xl border-l-2 border-accent bg-muted p-4 text-sm">
                {result.example.text.replace(/\*\*/g, "")}
              </blockquote>
            </section>
          )}

          {result.failedEngines.length > 0 && (
            <p className="text-sm text-warning">
              {naturalList(result.failedEngines.map((e) => LABELS[e]))} didn&apos;t answer this time, so the score uses
              the other tools only.
            </p>
          )}

          {showEmailGate && <EmailGate runId={runId} />}

          <p className="text-xs text-muted-foreground">
            AI answers vary by person, wording and day. This is a sample of {summary.answersOk} answers, not a guarantee
            of what every patient sees.
          </p>
        </>
      )}
    </div>
  );
}

function Progress({ result }: { result: CheckResult }) {
  return (
    <section aria-live="polite" className="rounded-xl border border-border p-6">
      <p className="font-medium">
        Asking {naturalList(engineList(result).map((e) => LABELS[e]))} the questions your patients ask…
      </p>
      <ul className="mt-4 space-y-3">
        {engineList(result).map((e) => {
          const p = result.progress[e]!;
          const done = p.answered + p.failed;
          const pct = p.total ? Math.min(100, Math.round((done / p.total) * 100)) : 0;
          return (
            <li key={e}>
              <div className="flex justify-between text-sm">
                <span>{LABELS[e]}</span>
                <span className="text-muted-foreground">
                  {done} of {p.total}
                </span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-muted">
                <div className="h-2 rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Alert({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="rounded-card border border-danger/30 bg-danger/5 p-4 text-sm text-danger">
      {children}
    </p>
  );
}

/** The engines asked in this run, in a fixed order. */
function engineList(result: CheckResult) {
  return ENGINE_IDS.filter((e) => e in result.progress);
}
