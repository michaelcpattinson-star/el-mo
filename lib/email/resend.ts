import "server-only";

export interface EmailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
  attachments?: { filename: string; content: Buffer }[];
}

/**
 * Send with Resend's REST API. Without RESEND_API_KEY the email is logged instead (local dev),
 * so flows can be exercised without sending anything.
 */
export async function sendEmail(cfg: { apiKey?: string; from: string }, input: EmailInput): Promise<{ id: string | null }> {
  if (!cfg.apiKey) {
    console.info(JSON.stringify({ msg: "email (not sent, no RESEND_API_KEY)", to: input.to, subject: input.subject }));
    return { id: null };
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${cfg.apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: cfg.from,
      to: [input.to],
      subject: input.subject,
      html: input.html,
      text: input.text,
      attachments: input.attachments?.map((a) => ({ filename: a.filename, content: a.content.toString("base64") })),
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Resend failed: HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
  const json = (await res.json()) as { id?: string };
  return { id: json.id ?? null };
}

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
