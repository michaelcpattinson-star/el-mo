import { serviceDb } from "@/lib/db/service";
import { sendEmail } from "@/lib/email/resend";
import { env } from "@/lib/env";
import { escapeHtml } from "@/lib/html";
import { buildDigest, digestEmail, ukYesterday, type DigestRun } from "@/lib/ops/digest";
import { inngest } from "./client";

export const BUDGET_HIT = "alerts/free-check-budget-hit";

async function toAdmin(mail: { subject: string; text: string; html: string }) {
  const e = env();
  if (!e.ADMIN_EMAIL) {
    console.warn(JSON.stringify({ msg: "admin email skipped (no ADMIN_EMAIL)", subject: mail.subject }));
    return;
  }
  await sendEmail({ apiKey: e.RESEND_API_KEY, from: e.EMAIL_FROM }, { to: e.ADMIN_EMAIL, ...mail });
}

/** 07:00 UK daily: yesterday's checks, leads, failures and AI spend. */
export const dailyDigest = inngest.createFunction(
  { id: "daily-digest", triggers: [{ cron: "TZ=Europe/London 0 7 * * *" }], retries: 3 },
  async ({ step }) => {
    const digest = await step.run("build", async () => {
      const { day, start, end } = ukYesterday(new Date());
      const db = serviceDb();
      const [runs, leads] = await Promise.all([
        db.from("run").select("type, status, api_cost_pence").gte("created_at", start.toISOString()).lt("created_at", end.toISOString()),
        db.from("lead").select("id", { count: "exact", head: true }).gte("created_at", start.toISOString()).lt("created_at", end.toISOString()),
      ]);
      if (runs.error) throw new Error(runs.error.message);
      if (leads.error) throw new Error(leads.error.message);
      return buildDigest(day, (runs.data ?? []) as DigestRun[], leads.count ?? 0, env().FREE_CHECK_DAILY_BUDGET_PENCE);
    });
    await step.run("send", () => toAdmin(digestEmail(digest, `${env().APP_URL}/admin`)));
    return digest;
  },
);

/** Sent once per UK day (the event id is the date) when free checks start being refused for budget. */
export const budgetAlert = inngest.createFunction(
  { id: "free-check-budget-alert", triggers: [{ event: BUDGET_HIT }], retries: 3 },
  async ({ event, step }) => {
    const e = env();
    const cap = `£${(e.FREE_CHECK_DAILY_BUDGET_PENCE / 100).toFixed(2)}`;
    const text = `Free checks hit today's AI spend cap of ${cap} on ${String(event.data.day)}. New checks are being turned away until midnight. Raise FREE_CHECK_DAILY_BUDGET_PENCE if this is real demand, or look for abuse in the admin panel.`;
    await step.run("email", () => toAdmin({ subject: `Free-check spend cap reached (${cap})`, text, html: `<p>${escapeHtml(text)}</p>` }));
  },
);

/** 02:00 UK daily: delete data past the retention periods in the privacy notice. */
export const dataRetention = inngest.createFunction(
  { id: "data-retention", triggers: [{ cron: "TZ=Europe/London 0 2 * * *" }], retries: 3 },
  async ({ step }) =>
    step.run("purge", async () => {
      const { data, error } = await serviceDb().rpc("purge_expired_data");
      if (error) throw new Error(`purge: ${error.message}`);
      return (data as unknown[])[0];
    }),
);
