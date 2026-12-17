import { escapeHtml } from "@/lib/html";

export interface DigestRun {
  type: "free_check" | "full_check" | "baseline" | "weekly";
  status: "queued" | "running" | "completed" | "partial" | "failed";
  api_cost_pence: number;
}

export interface Digest {
  day: string;
  freeChecks: number;
  trackingRuns: number;
  failed: number;
  partial: number;
  stuck: number;
  freeCheckSpendPence: number;
  totalSpendPence: number;
  newLeads: number;
  budgetPence: number;
}

export function buildDigest(day: string, runs: DigestRun[], newLeads: number, budgetPence: number): Digest {
  const free = runs.filter((r) => r.type === "free_check");
  return {
    day,
    freeChecks: free.length,
    trackingRuns: runs.length - free.length,
    failed: runs.filter((r) => r.status === "failed").length,
    partial: runs.filter((r) => r.status === "partial").length,
    stuck: runs.filter((r) => r.status === "queued" || r.status === "running").length,
    freeCheckSpendPence: free.reduce((s, r) => s + r.api_cost_pence, 0),
    totalSpendPence: runs.reduce((s, r) => s + r.api_cost_pence, 0),
    newLeads,
    budgetPence,
  };
}

const pounds = (p: number) => `£${(p / 100).toFixed(2)}`;

/** Problems worth flagging in the subject line, most serious first. */
export function digestWarnings(d: Digest): string[] {
  const w: string[] = [];
  if (d.failed) w.push(`${d.failed} failed run${d.failed === 1 ? "" : "s"}`);
  if (d.stuck) w.push(`${d.stuck} run${d.stuck === 1 ? "" : "s"} still not finished`);
  if (d.freeCheckSpendPence >= d.budgetPence * 0.8) w.push(`free-check spend at ${Math.round((d.freeCheckSpendPence / d.budgetPence) * 100)}% of the daily cap`);
  return w;
}

export function digestEmail(d: Digest, adminUrl: string) {
  const warnings = digestWarnings(d);
  const subject = warnings.length ? `Daily summary ${d.day}: ${warnings.join(", ")}` : `Daily summary ${d.day}: all fine`;
  const lines = [
    `Free checks: ${d.freeChecks} (AI spend ${pounds(d.freeCheckSpendPence)} of ${pounds(d.budgetPence)} cap)`,
    `New leads: ${d.newLeads}`,
    `Client tracking runs: ${d.trackingRuns}`,
    `Failed: ${d.failed} · Partial: ${d.partial} · Not finished: ${d.stuck}`,
    `Total AI spend: ${pounds(d.totalSpendPence)}`,
  ];
  return {
    subject,
    text: [...lines, "", adminUrl].join("\n"),
    html: `<ul>${lines.map((l) => `<li>${escapeHtml(l)}</li>`).join("")}</ul><p><a href="${escapeHtml(adminUrl)}">Open admin</a></p>`,
  };
}

/** UK calendar day before `now`, as YYYY-MM-DD, with its start and end instants in UTC. */
export function ukYesterday(now: Date): { day: string; start: Date; end: Date } {
  const today = now.toLocaleDateString("en-CA", { timeZone: "Europe/London" });
  const startOfUkDay = (ymd: string) => {
    // Midnight UK = midnight UTC minus the UK offset on that date (0 or 1 hour).
    const noon = new Date(`${ymd}T12:00:00Z`);
    const ukNoonHour = Number(noon.toLocaleString("en-GB", { timeZone: "Europe/London", hour: "2-digit", hour12: false }));
    return new Date(Date.parse(`${ymd}T00:00:00Z`) - (ukNoonHour - 12) * 3_600_000);
  };
  const end = startOfUkDay(today);
  const day = new Date(end.getTime() - 12 * 3_600_000).toLocaleDateString("en-CA", { timeZone: "Europe/London" });
  return { day, start: startOfUkDay(day), end };
}
