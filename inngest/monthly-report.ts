import { loadMonthlyReport, draftMonthlyReport, markMonthlySent } from "@/lib/db/monthly-store";
import { serviceDb } from "@/lib/db/service";
import { sendEmail } from "@/lib/email/resend";
import { env } from "@/lib/env";
import { escapeHtml } from "@/lib/html";
import { reportsToAutoSend } from "@/lib/monthly/auto-send";
import { monthlyEmail, previousMonth } from "@/lib/monthly/report";
import { inngest } from "./client";

export const MONTHLY_SEND = "report/monthly.send";

/**
 * 1st of each month, 06:00 UK: draft last month's report for every active client and tell the admin.
 * Then, unless MONTHLY_REVIEW_HOURS is 0, wait that long and send every draft nobody has held.
 */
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
    const reviewHours = env().MONTHLY_REVIEW_HOURS;
    const sendAt = new Date(Date.now() + reviewHours * 3_600_000);
    if (reviewHours > 0 && clientIds.length) {
      await step.run("set-send-time", async () => {
        const r = await serviceDb()
          .from("monthly_report")
          .update({ auto_send_at: sendAt.toISOString() })
          .eq("month", month)
          .eq("status", "draft");
        if (r.error) throw new Error(r.error.message);
      });
    }
    await step.run("notify-admin", async () => {
      const e = env();
      if (!e.ADMIN_EMAIL || clientIds.length === 0) return;
      const url = `${e.APP_URL}/admin/reports`;
      const when = sendAt.toLocaleString("en-GB", { weekday: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" });
      const auto = reviewHours > 0 ? ` They send themselves on ${when} unless you press Hold.` : "";
      const drafts = `${e.APP_URL}/admin/drafts`;
      await sendEmail(
        { apiKey: e.RESEND_API_KEY, from: e.EMAIL_FROM },
        {
          to: e.ADMIN_EMAIL,
          subject: `${clientIds.length} monthly report${clientIds.length === 1 ? "" : "s"} ready to review`,
          text: `Monthly reports for ${month} are drafted.${auto} Review: ${url}\nThis month's fix drafts are waiting for approval: ${drafts}`,
          html: `<p>Monthly reports for ${escapeHtml(month)} are drafted.${escapeHtml(auto)}</p><p><a href="${escapeHtml(url)}">Review reports</a> · <a href="${escapeHtml(drafts)}">Approve fix drafts</a></p>`,
        },
      );
    });
    if (reviewHours === 0 || clientIds.length === 0) return { month, drafted: clientIds.length, autoSent: 0 };

    await step.sleep("review-window", `${reviewHours}h`);
    const toSend = await step.run("pick-unheld", async () => {
      const r = await serviceDb().from("monthly_report").select("id, status, hold").eq("month", month);
      if (r.error) throw new Error(r.error.message);
      return reportsToAutoSend(r.data ?? []);
    });
    if (toSend.length) await step.sendEvent("auto-send", toSend.map((reportId) => ({ name: MONTHLY_SEND, data: { reportId } })));
    return { month, drafted: clientIds.length, autoSent: toSend.length };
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
