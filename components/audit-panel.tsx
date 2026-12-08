"use client";

import { useEffect, useState } from "react";
import type { AuditResult } from "@/lib/audit/types";

const BADGE = {
  pass: "bg-success/10 text-success",
  warn: "bg-warning/10 text-warning",
  fail: "bg-danger/10 text-danger",
  skipped: "bg-muted text-muted-foreground",
} as const;
const LABEL = { pass: "OK", warn: "Improve", fail: "Missing", skipped: "Not checked" } as const;

export function AuditPanel({ runId, bookingUrl }: { runId: string; bookingUrl: string }) {
  const [audit, setAudit] = useState<AuditResult | null>(null);
  const [gaveUp, setGaveUp] = useState(false);

  useEffect(() => {
    let stopped = false;
    let tries = 0;
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      const res = await fetch(`/api/check/${runId}/report`, { cache: "no-store" }).catch(() => null);
      const json = res?.ok ? ((await res.json()) as { audit: AuditResult | null }) : null;
      if (stopped) return;
      if (json?.audit) return setAudit(json.audit);
      if (++tries > 40) return setGaveUp(true);
      timer = setTimeout(poll, 3000);
    }
    poll();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [runId]);

  if (!audit) {
    return (
      <p className="rounded-card bg-muted p-4 text-sm text-muted-foreground">
        {gaveUp ? "Your fix list is taking a while. We'll email it to you." : "Checking your Google profile and website…"}
      </p>
    );
  }

  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-xl font-semibold">Your top fixes</h2>
        <ol className="mt-3 space-y-3" data-testid="fixes">
          {audit.fixes.map((f, i) => (
            <li key={f.key} className="rounded-card border border-border p-4">
              <p className="font-semibold">
                {i + 1}. {f.title}
              </p>
              <p className="mt-1 text-sm">{f.why}</p>
              <p className="mt-1 text-sm text-muted-foreground">{f.how}</p>
            </li>
          ))}
        </ol>
      </section>
      <section>
        <h2 className="text-xl font-semibold">What we checked</h2>
        <table className="mt-3 w-full text-left text-sm">
          <tbody>
            {audit.checks.map((c) => (
              <tr key={c.key} className="border-b border-border align-top">
                <th scope="row" className="py-2 pr-3 font-medium">
                  {c.label}
                </th>
                <td className="py-2 pr-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${BADGE[c.status]}`}>{LABEL[c.status]}</span>
                </td>
                <td className="py-2 text-muted-foreground">{c.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="flex flex-col gap-3 sm:flex-row">
        <a href={bookingUrl} className="rounded-md bg-primary px-4 py-3 text-center font-medium text-primary-foreground hover:bg-primary/85">
          Book a free 15-minute call
        </a>
        <a href={`/report/${runId}/pdf`} className="rounded-md border border-border px-4 py-3 text-center font-semibold hover:border-primary">
          Download PDF
        </a>
      </section>
    </div>
  );
}
