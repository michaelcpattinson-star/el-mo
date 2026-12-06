import { loadMonthlyReport, draftMonthlyReport, markMonthlySent } from "@/lib/db/monthly-store";
import { serviceDb } from "@/lib/db/service";
import { sendEmail } from "@/lib/email/resend";
import { env } from "@/lib/env";
import { escapeHtml } from "@/lib/html";
import { monthlyEmail, previousMonth } from "@/lib/monthly/report";
import { inngest } from "./client";

export const MONTHLY_SEND = "report/monthly.send";

/** 1st of each month, 06:00 UK: draft last month's report for every active client and tell the admin. */
export const monthlyDrafts = inngest.createFunction(
  { id: "monthly-drafts", triggers: [{ cron: "TZ=Europe/London 0 6 1 * *" }], retries: 3 },
  async ({ step }) => {
    const month = previousMonth(new Date());
    const clientIds = await step.run("active-clients", async () => {
      const r = await serviceDb().from("client").select("id").eq("status", "active");
      if (r.error) throw new Error(r.error.message);
      return (r.data ?? []).map((c) => c.id as string);
    });
    for (const id of clientIds) {
      await step.run(`draft-${id}`, () => draftMonthlyReport(serviceDb(), id, month));
    }
    await step.run("notify-admin", async () => {
      const e = env();
      if (!e.ADMIN_EMAIL || clientIds.length === 0) return;
      const url = `${e.APP_URL}/admin/reports`;
      await sendEmail(
        { apiKey: e.RESEND_API_KEY, from: e.EMAIL_FROM },
        {
          to: e.ADMIN_EMAIL,
          subject: `${clientIds.length} monthly report${clientIds.length === 1 ? "" : "s"} ready to review`,
          text: `Monthly reports for ${month} are drafted. Review and send: ${url}`,
          html: `<p>Monthly reports for ${escapeHtml(month)} are drafted.</p><p><a href="${escapeHtml(url)}">Review and send</a></p>`,
        },
      );
    });
    return { month, drafted: clientIds.length };
  },
);

/** Send one approved monthly report to every login on the client's account. */
export const monthlySend = inngest.createFunction(
  { id: "monthly-send", triggers: [{ event: MONTHLY_SEND }], retries: 3, idempotency: "event.data.reportId" },
  async ({ event, step }) => {
    const reportId = String(event.data.reportId);
    const report = await step.run("load", () => loadMonthlyReport(serviceDb(), reportId));
    if (!report) return { skipped: "not found" };
    if (report.status === "sent") return { skipped: "already sent" };
    if (report.recipients.length === 0) return { skipped: "no logins on this client" };
    const e = env();
    const mail = monthlyEmail(report.data, { intro: report.intro, actions: report.actions, dashboardUrl: `${e.APP_URL}/app` });
    for (const to of report.recipients) {
      await step.run(`send-${to}`, () => sendEmail({ apiKey: e.RESEND_API_KEY, from: e.EMAIL_FROM }, { to, ...mail }));
    }
    await step.run("mark-sent", () => markMonthlySent(serviceDb(), reportId));
    return { sent: report.recipients.length };
  },
);
