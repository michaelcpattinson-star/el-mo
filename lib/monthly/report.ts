import type { TrendPoint } from "@/lib/dashboard";
import { company } from "@/lib/company";
import { escapeHtml } from "@/lib/html";

export interface MonthlyData {
  businessName: string;
  /** First day of the reported month, YYYY-MM-DD. */
  month: string;
  monthLabel: string;
  current: { score: number; mentionRate: number; answersOk: number } | null;
  previous: { score: number; mentionRate: number } | null;
  runs: number;
  fixes: string[];
}

/** First day of the month before `now`, in UK time, as YYYY-MM-DD. */
export function previousMonth(now: Date): string {
  const [y, m] = now.toLocaleDateString("en-CA", { timeZone: "Europe/London" }).split("-").map(Number);
  const py = m === 1 ? y - 1 : y;
  const pm = m === 1 ? 12 : m - 1;
  return `${py}-${String(pm).padStart(2, "0")}-01`;
}

/** [start, end) of a month as ISO dates. Runs and fixes are compared by UK calendar date. */
export function monthRange(month: string): { start: string; end: string } {
  const [y, m] = month.split("-").map(Number);
  const ny = m === 12 ? y + 1 : y;
  const nm = m === 12 ? 1 : m + 1;
  return { start: month, end: `${ny}-${String(nm).padStart(2, "0")}-01` };
}

const ukDate = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "Europe/London" });

export function buildMonthlyData(input: {
  businessName: string;
  month: string;
  trend: TrendPoint[];
  fixes: { title: string; done_at: string }[];
}): MonthlyData {
  const { start, end } = monthRange(input.month);
  const inMonth = (iso: string) => ukDate(iso) >= start && ukDate(iso) < end;
  const during = input.trend.filter((p) => inMonth(p.at));
  const before = input.trend.filter((p) => ukDate(p.at) < start);
  const last = during.at(-1);
  const prev = before.at(-1);
  const [y, m] = input.month.split("-").map(Number);
  return {
    businessName: input.businessName,
    month: input.month,
    monthLabel: new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }),
    current: last ? { score: last.score, mentionRate: last.mentionRate, answersOk: last.answersOk } : null,
    previous: prev ? { score: prev.score, mentionRate: prev.mentionRate } : null,
    runs: during.length,
    fixes: input.fixes.filter((f) => inMonth(f.done_at)).map((f) => f.title),
  };
}

/** Up to 3 things the clinic can do: audit fixes we haven't logged as done, then sensible defaults. */
export function suggestActions(auditFixes: { key: string; title: string }[], doneKeys: string[]): string[] {
  const fromAudit = auditFixes.filter((f) => !doneKeys.includes(f.key)).map((f) => f.title);
  const defaults = [
    "Ask five happy patients this month to leave a Google review that mentions the treatment they had.",
    "Send us any new treatments, prices or team members so we can add them to your website and listings.",
    "Reply to every new Google review within a week, good or bad.",
  ];
  return [...new Set([...fromAudit, ...defaults])].slice(0, 3);
}

const pct = (v: number) => `${Math.round(v * 100)}%`;

/** Change in whole points. `scale` turns a 0-1 rate into percentage points. */
function change(now: number, before: number, fmt: (v: number) => string, scale = 1) {
  const diff = Math.round(now * scale) - Math.round(before * scale);
  if (diff === 0) return `no change from ${fmt(before)}`;
  return `${diff > 0 ? "up" : "down"} ${Math.abs(diff)} point${Math.abs(diff) === 1 ? "" : "s"} from ${fmt(before)}`;
}

export function headline(d: MonthlyData): string[] {
  if (!d.current) return [`We didn't complete a tracking run for ${d.businessName} in ${d.monthLabel}.`];
  const c = d.current;
  const p = d.previous;
  return [
    `AI assistants mentioned ${d.businessName} in ${pct(c.mentionRate)} of answers${p ? ` (${change(c.mentionRate, p.mentionRate, pct, 100)})` : ""}.`,
    `Your visibility score is ${Math.round(c.score)} out of 100${p ? ` (${change(c.score, p.score, (v) => String(Math.round(v)))})` : ""}.`,
  ];
}

/** The monthly email. `intro` and `actions` are what the admin edited. */
export function monthlyEmail(d: MonthlyData, opts: { intro: string; actions: string[]; dashboardUrl: string }) {
  const lines = headline(d);
  const actions = opts.actions.map((a) => a.trim()).filter(Boolean).slice(0, 3);
  const subject = `${d.businessName}: your AI visibility for ${d.monthLabel}`;
  const actionsHeading = actions.length === 1 ? "One thing you can do" : `${actions.length === 2 ? "Two" : "Three"} things you can do`;
  const text = [
    opts.intro.trim(),
    ...lines,
    "",
    d.fixes.length ? "What we did this month:" : "",
    ...d.fixes.map((f) => `- ${f}`),
    "",
    actions.length ? `${actionsHeading}:` : "",
    ...actions.map((a, i) => `${i + 1}. ${a}`),
    "",
    `See your dashboard: ${opts.dashboardUrl}`,
    "AI answers vary by person, wording and day, so we track the trend over weeks rather than any single answer.",
    "",
    `The ${company().BRAND_NAME} team`,
  ]
    .filter((l, i, a) => l !== "" || (i > 0 && a[i - 1] !== ""))
    .join("\n")
    .trim();
  const p = (s: string) => `<p>${escapeHtml(s)}</p>`;
  const html = `<!doctype html><html><body style="font-family:Arial,sans-serif;color:#14161a;max-width:560px">
${opts.intro.trim() ? opts.intro.trim().split(/\n{2,}/).map(p).join("") : ""}
<p style="font-size:18px"><strong>${escapeHtml(lines[0])}</strong></p>
${lines.slice(1).map(p).join("")}
${d.fixes.length ? `<p><strong>What we did this month</strong></p><ul>${d.fixes.map((f) => `<li>${escapeHtml(f)}</li>`).join("")}</ul>` : ""}
${actions.length ? `<p><strong>${actionsHeading}</strong></p><ol>${actions.map((a) => `<li>${escapeHtml(a)}</li>`).join("")}</ol>` : ""}
<p><a href="${escapeHtml(opts.dashboardUrl)}" style="background:#0f6e6e;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none">See your dashboard</a></p>
<p>The ${escapeHtml(company().BRAND_NAME)} team</p>
<p style="color:#5b6270;font-size:12px">AI answers vary by person, wording and day, so we track the trend over weeks rather than any single answer.</p>
</body></html>`;
  return { subject, text, html };
}
