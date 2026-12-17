import type { EngineId } from "@/lib/engines/types";
import { engineLabel, type BrandSummary, type ShareRow } from "./summary";

/** Self-contained HTML report for a brand study (no external assets, prints cleanly). */

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const pct = (n: number) => `${Math.round(n * 100)}%`;
const range = (r: ShareRow) => `${pct(r.low)} to ${pct(r.high)}`;
const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/London" });

/** Escaped answer text with **bold** kept and line breaks shown. */
function inlineMd(text: string): string {
  return esc(text)
    .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
    .replace(/\n+/g, "<br>");
}

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/London" });

function bar(share: number, opts: { brand?: boolean; low?: number; high?: number } = {}) {
  const w = Math.round(share * 1000) / 10;
  const ci =
    opts.low !== undefined && opts.high !== undefined
      ? `<span class="ci" style="left:${opts.low * 100}%;width:${Math.max(0.5, (opts.high - opts.low) * 100)}%"></span>`
      : "";
  return `<span class="bar"><span class="fill${opts.brand ? " brand" : ""}" style="width:${w}%"></span>${ci}</span>`;
}

function engineCells(row: Partial<Record<EngineId, { named: number; answers: number }>>, engines: EngineId[]) {
  return engines
    .map((e) => {
      const c = row[e];
      if (!c) return `<td class="num muted">–</td>`;
      const cls = c.named === 0 ? "zero" : c.named === c.answers ? "all" : "some";
      return `<td class="num"><span class="pill ${cls}">${c.named}/${c.answers}</span></td>`;
    })
    .join("");
}

export function renderBrandReportHtml(s: BrandSummary): string {
  const eng = s.engines;
  const headlineShare = s.killTest ?? s.headline;
  const ktLine = s.killTest
    ? `Target: named in at least <b>${pct(s.killTest.target)}</b> of answers on ${s.killTest.engines.map(engineLabel).join(", ")}${s.killTest.byMonth ? ` by month ${s.killTest.byMonth}` : ""}. ${
        s.killTest.share >= s.killTest.target
          ? "Already met."
          : `Now ${Math.round((s.killTest.target - s.killTest.share) * 100)} points short.`
      }`
    : "";

  const byEngineRows = eng
    .map((e) => {
      const r = s.byEngine[e];
      if (!r) return "";
      return `<tr><td>${esc(engineLabel(e))}</td><td class="wide">${bar(r.share, { brand: true, low: r.low, high: r.high })}</td><td class="num"><b>${pct(r.share)}</b></td><td class="num muted">${range(r)}</td><td class="num muted">${r.named}/${r.answers}</td></tr>`;
    })
    .join("");

  const setRows = s.bySet
    .map(
      (b) =>
        `<tr><td>${esc(b.label)}${b.scored ? "" : ' <span class="tag">tracked, not scored</span>'}</td><td class="num"><b>${pct(b.overall.share)}</b></td><td class="num muted">${range(b.overall)}</td>${eng
          .map((e) => `<td class="num">${b.byEngine[e] && b.byEngine[e]!.answers ? pct(b.byEngine[e]!.share) : "–"}</td>`)
          .join("")}</tr>`,
    )
    .join("");

  const companyRows = s.companies
    .map(
      (c) =>
        `<tr class="${c.isBrand ? "is-brand" : ""}"><td>${esc(c.name)}${c.listed ? "" : ' <span class="tag">not on our list</span>'}</td><td class="wide">${bar(c.share, { brand: c.isBrand })}</td><td class="num"><b>${pct(c.share)}</b></td><td class="num muted">${c.answers ? c.avgPosition.toFixed(1) : "–"}</td></tr>`,
    )
    .join("");

  const setLabel = new Map(s.bySet.map((b) => [b.id, b.label]));
  let lastSet = "";
  const questionRows = s.questions
    .map((q) => {
      const head =
        q.setId !== lastSet ? `<tr class="group"><td colspan="${4 + eng.length}">${esc(setLabel.get(q.setId) ?? q.setId)}</td></tr>` : "";
      lastSet = q.setId;
      return `${head}<tr><td>${esc(q.question)}</td><td class="num"><b>${q.overall.answers ? pct(q.overall.share) : "–"}</b></td>${engineCells(q.byEngine, eng)}<td class="num muted">${q.avgPosition ?? "–"}</td><td class="small">${q.leaders.map((l) => esc(l.name)).join(", ") || "–"}</td></tr>`;
    })
    .join("");

  const domainRows = s.citedDomains
    .map((d) => `<tr><td>${esc(d.domain)}</td><td class="wide">${bar(d.share)}</td><td class="num">${pct(d.share)}</td></tr>`)
    .join("");

  const queryList = s.searchQueries.map((q) => `<li>${esc(q.query)} <span class="muted">(${q.count})</span></li>`).join("");

  const facts = s.brandFacts
    .map(
      (f) =>
        `<h3>${esc(f.question)}</h3>${f.answers.length ? f.answers.map((a) => `<blockquote><cite>${esc(engineLabel(a.engine))}</cite>${inlineMd(a.text)}</blockquote>`).join("") : '<p class="muted">No usable answers.</p>'}`,
    )
    .join("");

  const errs = Object.entries(s.errorsByEngine)
    .map(([e, n]) => `${engineLabel(e as EngineId)}: ${n}`)
    .join(", ");

  return `<!DOCTYPE html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>AI visibility baseline: ${esc(s.brand)}</title>
<style>
:root{--ink:#0a0a0a;--muted:#6b7280;--line:#e5e7eb;--soft:#f9fafb;--accent:#c2410c;--accent-soft:#fff7ed}
*{box-sizing:border-box}body{margin:0;font:15px/1.55 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--ink);background:#fff}
main{max-width:1040px;margin:0 auto;padding:48px 24px 80px}
h1{font-size:34px;line-height:1.15;letter-spacing:-.02em;margin:8px 0 6px}h2{font-size:20px;letter-spacing:-.01em;margin:48px 0 8px;padding-top:24px;border-top:1px solid var(--line)}h3{font-size:15px;margin:24px 0 8px}
.eyebrow{font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--accent)}
.lede{color:var(--muted);margin:0 0 24px}.muted{color:var(--muted)}.small{font-size:13px}
.mock{background:#fef2f2;border:1px solid #fecaca;color:#991b1b;padding:12px 16px;border-radius:8px;margin:16px 0}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin:24px 0}
.card{border:1px solid var(--line);border-radius:12px;padding:18px}.card .big{font-size:40px;font-weight:650;letter-spacing:-.03em;line-height:1}.card .label{font-size:13px;color:var(--muted);margin-top:6px}
.card.hero{background:var(--accent-soft);border-color:#fed7aa}.card.hero .big{color:var(--accent)}
table{width:100%;border-collapse:collapse;margin:12px 0}th,td{text-align:left;padding:8px 10px;border-bottom:1px solid var(--line);vertical-align:top}th{font-size:12px;color:var(--muted);font-weight:600;text-transform:uppercase;letter-spacing:.04em}
td.num,th.num{text-align:right;white-space:nowrap}td.wide{width:38%}tr.group td{background:var(--soft);font-weight:600;font-size:13px}tr.is-brand td{background:var(--accent-soft);font-weight:600}
.bar{position:relative;display:block;height:10px;background:#f3f4f6;border-radius:5px;margin-top:6px}.fill{position:absolute;left:0;top:0;bottom:0;background:#9ca3af;border-radius:5px}.fill.brand{background:var(--accent)}
.ci{position:absolute;top:-3px;bottom:-3px;border:1.5px solid var(--ink);border-radius:3px;opacity:.35}
.pill{display:inline-block;min-width:38px;text-align:center;font-size:12px;padding:1px 6px;border-radius:10px}.pill.zero{background:#f3f4f6;color:var(--muted)}.pill.some{background:#ffedd5;color:#9a3412}.pill.all{background:var(--accent);color:#fff}
.tag{font-size:11px;color:var(--muted);border:1px solid var(--line);border-radius:4px;padding:0 4px;font-weight:400;white-space:nowrap}
blockquote{margin:8px 0 16px;padding:12px 16px;border-left:3px solid var(--line);background:var(--soft);font-size:14px}cite{display:block;font-style:normal;font-weight:600;font-size:12px;color:var(--muted);margin-bottom:4px}
ol.queries{columns:2;font-size:14px;padding-left:20px}@media(max-width:700px){ol.queries{columns:1}td.wide{width:30%}}
@media print{main{padding:0}h2{break-after:avoid}tr{break-inside:avoid}}
</style></head><body><main>
<div class="eyebrow">AI visibility baseline</div>
<h1>${esc(s.brand)}</h1>
<p class="lede">${esc(s.category)} · ${day(s.dates.finished)} · ${eng.map(engineLabel).join(", ")} · each question asked ${s.samples} time${s.samples === 1 ? "" : "s"} on each assistant</p>
${s.mock ? '<div class="mock"><b>Sample data.</b> This report was made with simulated AI answers to show the format. None of these numbers are real.</div>' : ""}

<div class="cards">
<div class="card hero"><div class="big">${pct(headlineShare.share)}</div><div class="label">of answers to the core questions name ${esc(s.brand)}${s.killTest ? ` on ${s.killTest.engines.map(engineLabel).join(", ")}` : ""}. Likely range ${range(headlineShare)}.</div></div>
<div class="card"><div class="big">${pct(s.headline.share)}</div><div class="label">across all ${eng.length} assistants (${s.headline.named} of ${s.headline.answers} answers)</div></div>
<div class="card"><div class="big">${s.avgPositionWhenNamed === null ? "–" : s.avgPositionWhenNamed.toFixed(1)}</div><div class="label">average position when named (1 = named first)</div></div>
</div>
${ktLine ? `<p>${ktLine}</p>` : ""}

<h2>By assistant</h2>
<p class="muted small">Share of answers to the core questions that name ${esc(s.brand)}. The outlined box is the likely range.</p>
<table><thead><tr><th>Assistant</th><th></th><th class="num">Share</th><th class="num">Likely range</th><th class="num">Answers</th></tr></thead><tbody>${byEngineRows}</tbody></table>

<h2>By question group</h2>
<table><thead><tr><th>Group</th><th class="num">Share</th><th class="num">Likely range</th>${eng.map((e) => `<th class="num">${esc(engineLabel(e))}</th>`).join("")}</tr></thead><tbody>${setRows}</tbody></table>

<h2>Who gets named instead</h2>
<p class="muted small">Share of answers to the core questions that name each company, and its average position when named.</p>
<table><thead><tr><th>Company</th><th></th><th class="num">Share</th><th class="num">Avg position</th></tr></thead><tbody>${companyRows}</tbody></table>

<h2>Every question</h2>
<p class="muted small">How many answers named ${esc(s.brand)} on each assistant, out of the answers received.</p>
<table><thead><tr><th>Question</th><th class="num">Share</th>${eng.map((e) => `<th class="num">${esc(engineLabel(e))}</th>`).join("")}<th class="num">Avg pos</th><th>Named most instead</th></tr></thead><tbody>${questionRows}</tbody></table>

<h2>Sites the assistants quote</h2>
<p class="muted small">Share of answers that cite each site. Getting onto these pages is usually the fastest way to be named more often.</p>
<table><tbody>${domainRows || '<tr><td class="muted">No sources were cited.</td></tr>'}</tbody></table>

${queryList ? `<h2>What the assistants searched for</h2><p class="muted small">Web searches the assistants ran before answering (where their API reports them), with how many answers ran each. Pages that answer these searches are more likely to be quoted.</p><ol class="queries">${queryList}</ol>` : ""}

${facts ? `<h2>How the assistants describe ${esc(s.brand)}</h2><p class="muted small">One answer per assistant, to check for wrong or out-of-date facts.</p>${facts}` : ""}

<h2>How this was measured</h2>
<ul class="small">
<li>${askedTimes(s)} through its developer API with web search switched on, located in the UK. ${s.totals.ok} usable answers out of ${s.totals.tasks} asked${s.totals.error ? `; ${s.totals.error} failed (${esc(errs)})` : ""}${s.totals.refused ? `; ${s.totals.refused} refused` : ""}${s.totals.skipped ? `; ${s.totals.skipped} not asked because the budget ran out` : ""}. Failed answers are left out, never counted as "not named".</li>
<li>AI answers change from one ask to the next, so the measure is <b>share of answers</b>: the percentage of answers that name the company. The likely range is a 95% interval worked out by resampling questions, so it allows for some questions being easier than others.</li>
<li>Companies were picked out of each answer by a separate AI reader and matched to names and websites on our list.</li>
<li>Developer APIs are a good guide to trends but do not exactly match what people see in the consumer apps, which also use account history and location.</li>
<li>Asked between ${esc(when(s.dates.started))} and ${esc(when(s.dates.finished))} (UK time). ${costLine(s)}</li>
</ul>
</main></body></html>
`;
}

function times(n: number) {
  return n === 1 ? "once" : n === 2 ? "twice" : `${n} times`;
}

/** "Each question was asked 3 times on each assistant", or per assistant when that differs. */
function askedTimes(s: BrandSummary): string {
  const per = s.samplesByEngine ?? {};
  const counts = s.engines.map((e) => per[e] ?? s.samples);
  if (counts.every((n) => n === counts[0])) return `Each question was asked ${times(counts[0])} on each assistant`;
  const parts = s.engines.map((e, i) => `${times(counts[i])} on ${engineLabel(e)}`);
  return `Each question was asked ${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

function costLine(s: BrandSummary): string {
  const pounds = `£${(s.totals.costPence / 100).toFixed(2)}`;
  const answered = s.totals.tasks - s.totals.skipped;
  const measured = s.totals.costMeasured ?? 0;
  if (measured && measured >= answered - s.totals.error - s.totals.refused)
    return `API cost ${pounds}, worked out from the usage each provider reported.`;
  if (measured) return `API cost about ${pounds} (measured for ${measured} answers, estimated for the rest).`;
  return `Estimated API cost ${pounds}.`;
}
