"use client";

import { useEffect, useState } from "react";
import type { CheckResult } from "@/lib/checks/result";
import { ENGINE_IDS, type EngineId } from "@/lib/engines/types";
import { EmailGate } from "./email-gate";

const LABELS: Record<EngineId, string> = { openai: "ChatGPT", gemini: "Gemini", perplexity: "Perplexity" };
const POLL_MS = 2000;
const GIVE_UP_MS = 4 * 60 * 1000;

export function CheckResults({ runId, showEmailGate = true }: { runId: string; showEmailGate?: boolean }) {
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

  const { business, summary } = result;
  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm text-muted-foreground">AI visibility check</p>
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
            <div className="rounded-card border border-foreground/30 bg-background p-6 text-center">
              <p className="text-sm text-muted-foreground">Visibility score</p>
              <p className="font-serif text-7xl font-semibold text-primary" data-testid="score">
                {Math.round(summary.score)}
              </p>
              <p className="text-sm text-muted-foreground">out of 100</p>
            </div>
            <div className="rounded-card border border-foreground/30 bg-background p-6">
              <p className="text-lg font-semibold" data-testid="mentioned">
                Mentioned in {summary.mentionedIn} of {summary.answersOk} answers
              </p>
              <ul className="mt-3 space-y-1 text-sm">
                {ENGINE_IDS.map((e) => {
                  const s = result.byEngine[e];
                  return (
                    <li key={e} className="flex justify-between">
                      <span>{LABELS[e]}</span>
                      <span className="text-muted-foreground">{s ? `${s.mentionedIn} of ${s.answersOk}` : "no answer"}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>

          {result.competitors.length > 0 && (
            <section>
              <h2 className="text-xl font-semibold">Recommended instead of you</h2>
              <ol className="mt-3 space-y-2" data-testid="competitors">
                {result.competitors.map((c, i) => (
                  <li key={c.name} className="flex items-baseline justify-between gap-3 rounded-card bg-muted px-4 py-3">
                    <span>
                      {i + 1}. {c.name}
                    </span>
                    <span className="shrink-0 whitespace-nowrap text-sm text-muted-foreground">named in {c.mentions} answers</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {result.example && (
            <section>
              <h2 className="text-xl font-semibold">What {LABELS[result.example.engine]} said</h2>
              <p className="mt-2 text-sm text-muted-foreground">Asked: &ldquo;{result.example.prompt}&rdquo;</p>
              <blockquote className="mt-3 whitespace-pre-wrap rounded-card border-l-4 border-primary bg-muted p-4 text-sm">
                {result.example.text.replace(/\*\*/g, "")}
              </blockquote>
            </section>
          )}

          {result.failedEngines.length > 0 && (
            <p className="text-sm text-warning">
              {result.failedEngines.map((e) => LABELS[e]).join(" and ")} didn&apos;t answer this time, so the score uses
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
    <section aria-live="polite" className="rounded-card border border-foreground/30 bg-background p-6">
      <p className="font-medium">Asking ChatGPT, Gemini and Perplexity the questions your patients ask…</p>
      <ul className="mt-4 space-y-3">
        {ENGINE_IDS.map((e) => {
          const p = result.progress[e];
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
