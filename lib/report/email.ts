import type { CheckResult } from "@/lib/checks/result";
import type { Fix } from "@/lib/audit/types";
import { company } from "@/lib/company";
import { escapeHtml } from "@/lib/html";

/** The report email. Plain and short: the full report is behind the link and in the PDF. */
export function reportEmail(opts: { result: CheckResult; fixes: Fix[]; reportUrl: string; bookingUrl: string }) {
  const { result, fixes, reportUrl, bookingUrl } = opts;
  const s = result.summary;
  const name = result.business.name;
  const headline = s
    ? `${name} was named in ${s.mentionedIn} of ${s.answersOk} AI answers (score ${Math.round(s.score)}/100).`
    : `Here is your AI visibility report for ${name}.`;
  const competitors = result.competitors.map((c) => c.name).join(", ");
  const top = fixes.slice(0, 3);
  const text = [
    headline,
    competitors ? `Recommended instead: ${competitors}.` : "",
    "",
    "Your top fixes:",
    ...top.map((f, i) => `${i + 1}. ${f.title}`),
    "",
    `Full report: ${reportUrl}`,
    `Book a free 15-minute call: ${bookingUrl}`,
    "",
    `The ${company().BRAND_NAME} team`,
  ]
    .filter((l, i, a) => l !== "" || a[i - 1] !== "")
    .join("\n");
  const html = `<!doctype html><html><body style="font-family:Arial,sans-serif;color:#14161a;max-width:560px">
<p style="font-size:18px"><strong>${escapeHtml(headline)}</strong></p>
${competitors ? `<p>Recommended instead: ${escapeHtml(competitors)}.</p>` : ""}
<p><strong>Your top fixes</strong></p>
<ol>${top.map((f) => `<li>${escapeHtml(f.title)}</li>`).join("")}</ol>
<p><a href="${escapeHtml(reportUrl)}" style="background:#0f6e6e;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none">See the full report</a></p>
<p>Want help fixing it? <a href="${escapeHtml(bookingUrl)}">Book a free 15-minute call</a>.</p>
<p>The ${escapeHtml(company().BRAND_NAME)} team</p>
<p style="color:#5b6270;font-size:12px">AI answers vary by person, wording and day. Results are a sample, not a guarantee.</p>
</body></html>`;
  return { subject: `Your AI visibility report: ${name}`, text, html };
}
