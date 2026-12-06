import { fetchProfile } from "@/lib/audit/profile";
import { runAuditRules } from "@/lib/audit/rules";
import { crawlSite } from "@/lib/audit/site";
import type { AuditResult, ProfileData, SiteData } from "@/lib/audit/types";
import { buildCheckResult } from "@/lib/checks/result";
import { loadCheckRun } from "@/lib/db/check-store";
import { businessForAudit, loadAudit, saveAudit } from "@/lib/db/report-store";
import { serviceDb } from "@/lib/db/service";
import { sendEmail } from "@/lib/email/resend";
import { env } from "@/lib/env";
import { searchPlaces } from "@/lib/places";
import { reportEmail } from "@/lib/report/email";
import { renderReportPdf } from "@/lib/report/pdf";
import { inngest } from "./client";

export const REPORT_REQUESTED = "report/requested";

/** Build the audit for a free check (once per run) and email the report to the lead. */
export const reportSend = inngest.createFunction(
  { id: "report-send", triggers: [{ event: REPORT_REQUESTED }], retries: 3 },
  async ({ event, step }) => {
    const runId = String(event.data.runId);
    const email = String(event.data.email);
    const e = env();
    const db = serviceDb();

    // The visitor normally asks once results are in; wait briefly if the run is still going.
    for (let i = 0; i < 10; i++) {
      const status = await step.run(`run-status-${i}`, async () => (await loadCheckRun(db, runId))?.status ?? null);
      if (status === null) return { skipped: "run not found" };
      if (["completed", "partial", "failed"].includes(status)) break;
      await step.sleep(`wait-${i}`, "20s");
    }

    const audit: AuditResult = await step.run("audit", async () => {
      const existing = await loadAudit(db, runId);
      if (existing) return existing;
      const view = await loadCheckRun(db, runId);
      if (!view) throw new Error("run disappeared");
      const result = buildCheckResult(view);
      const run = await db.from("run").select("business_id").eq("id", runId).single();
      if (run.error) throw new Error(run.error.message);
      const business = await businessForAudit(db, run.data.business_id as string);

      const live = !e.MOCK_ENGINES && Boolean(e.GOOGLE_PLACES_API_KEY);
      const profile: ProfileData | null = live && business.place_id ? await fetchProfile(e.GOOGLE_PLACES_API_KEY!, business.place_id) : null;
      const website = business.website ?? profile?.website ?? null;
      const site: SiteData | null = website ? await crawlSite(website, business.phone) : null;

      let competitor: { name: string; rating: number | null; reviewCount: number | null } | null = null;
      const top = result.competitors[0];
      if (top && live) {
        const found = await searchPlaces(e.GOOGLE_PLACES_API_KEY!, top.name, business.town).catch(() => []);
        if (found[0]) competitor = { name: top.name, rating: found[0].rating, reviewCount: found[0].reviewCount };
      }

      const audit = runAuditRules({ profile, site, competitor, mentionRate: result.summary?.mentionRate ?? null });
      await saveAudit(db, business.id, runId, audit);
      return audit;
    });

    const sent = await step.run("email", async () => {
      const view = await loadCheckRun(db, runId);
      if (!view) throw new Error("run disappeared");
      const result = buildCheckResult(view);
      const reportUrl = `${e.APP_URL}/report/${runId}`;
      const pdf = await renderReportPdf(result, audit, new Date());
      const msg = reportEmail({ result, fixes: audit.fixes, reportUrl, bookingUrl: e.BOOKING_URL });
      return sendEmail(
        { apiKey: e.RESEND_API_KEY, from: e.EMAIL_FROM },
        { to: email, ...msg, attachments: [{ filename: "ai-visibility-report.pdf", content: pdf }] },
      );
    });

    return { runId, fixes: audit.fixes.length, emailId: sent.id };
  },
);
