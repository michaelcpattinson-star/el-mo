import { escapeHtml } from "@/lib/html";
import type { DraftKind } from "./generate";

/** Where each kind of draft goes, in the client's words. */
export const DRAFT_WHERE: Record<DraftKind, string> = {
  faq_page:
    "Add this as a page on your website (for example /faq) and link it from your main menu. Fill in every [BRACKETED] part with real details first: AI assistants quote plain, specific answers.",
  gbp_description:
    "Paste this into Google Business Profile > Edit profile > Description, after filling in any [BRACKETED] parts.",
  gbp_post: "Post this as an update on your Google Business Profile (Add update), with a photo if you have one.",
  review_request:
    "Send this to every patient 1 to 3 days after their visit, from your own email or practice software. Ask everyone, not just the ones you think were happy, and never offer anything in return: both are against UK consumer law.",
  outreach:
    "Send this from your clinic email. Getting listed on the sites AI assistants already quote is one of the most reliable ways to start being named.",
};

export function approvedDraftEmail(d: {
  title: string;
  kind: DraftKind;
  content: string;
  reason: string;
  businessName: string;
  dashboardUrl: string;
}) {
  const where = DRAFT_WHERE[d.kind];
  const subject = `Ready to use: ${d.title}`;
  const text = `Hi,

We've prepared this for ${d.businessName}.

Why: ${d.reason}

What to do: ${where}

----
${d.content}
----

Your dashboard: ${d.dashboardUrl}
`;
  const html = `<p>Hi,</p>
<p>We've prepared this for ${escapeHtml(d.businessName)}.</p>
<p><strong>Why:</strong> ${escapeHtml(d.reason)}</p>
<p><strong>What to do:</strong> ${escapeHtml(where)}</p>
<pre style="white-space:pre-wrap;font-family:ui-monospace,Menlo,monospace;font-size:13px;background:#f5f5f4;padding:12px;border-radius:8px">${escapeHtml(d.content)}</pre>
<p><a href="${escapeHtml(d.dashboardUrl)}">Open your dashboard</a></p>`;
  return { subject, text, html };
}
