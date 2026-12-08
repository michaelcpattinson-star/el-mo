import { createClaudeDrafter, createTemplateDrafter } from "@/lib/drafts/generate";
import { approvedDraftEmail } from "@/lib/drafts/email";
import { loadApprovedDraft, loadDraftContext, markDraftEmailed, saveDrafts } from "@/lib/db/draft-store";
import { serviceDb } from "@/lib/db/service";
import { sendEmail } from "@/lib/email/resend";
import { env } from "@/lib/env";
import { previousMonth } from "@/lib/monthly/report";
import { inngest } from "./client";

export const FIX_DRAFTS_REQUESTED = "drafts/client.requested";
export const DRAFT_APPROVED = "drafts/approved";

/** 1st of each month, 05:00 UK (an hour before the monthly reports): ask for fix drafts for every active client. */
export const fixDraftsMonthly = inngest.createFunction(
  { id: "fix-drafts-monthly", triggers: [{ cron: "TZ=Europe/London 0 5 1 * *" }], retries: 3 },
  async ({ step }) => {
    const clientIds = await step.run("active-clients", async () => {
      const r = await serviceDb().from("client").select("id").eq("status", "active");
      if (r.error) throw new Error(r.error.message);
      return (r.data ?? []).map((c) => c.id as string);
    });
    if (clientIds.length) {
      await step.sendEvent(
        "queue-drafts",
        clientIds.map((clientId) => ({ name: FIX_DRAFTS_REQUESTED, data: { clientId } })),
      );
    }
    return { queued: clientIds.length };
  },
);

/** Draft one client's fixes from its latest tracking run. Replaces undecided drafts for the month. */
export const fixDraftsForClient = inngest.createFunction(
  { id: "fix-drafts-client", triggers: [{ event: FIX_DRAFTS_REQUESTED }], retries: 2, concurrency: { limit: 2 } },
  async ({ event, step }) => {
    const clientId = String(event.data.clientId);
    const month = previousMonth(new Date());
    const ctx = await step.run("context", () => loadDraftContext(serviceDb(), clientId));
    if (!ctx) return { skipped: "no finished tracking run yet" };
    const drafts = await step.run("draft", () => {
      const e = env();
      const drafter = e.MOCK_ENGINES ? createTemplateDrafter() : createClaudeDrafter({ model: e.DRAFT_MODEL });
      return drafter.draft(ctx);
    });
    const saved = await step.run("save", () => saveDrafts(serviceDb(), clientId, month, drafts));
    return { saved };
  },
);

/** An admin approved a draft: email it to every login on the client's account with what to do. */
export const draftApproved = inngest.createFunction(
  { id: "draft-approved", triggers: [{ event: DRAFT_APPROVED }], retries: 3, idempotency: "event.data.draftId" },
  async ({ event, step }) => {
    const draftId = String(event.data.draftId);
    const d = await step.run("load", () => loadApprovedDraft(serviceDb(), draftId));
    if (!d) return { skipped: "not found" };
    if (d.status !== "approved") return { skipped: "not approved" };
    if (d.emailed_at) return { skipped: "already emailed" };
    if (d.recipients.length === 0) return { skipped: "no logins on this client" };
    const e = env();
    const mail = approvedDraftEmail({ ...d, dashboardUrl: `${e.APP_URL}/app/fixes` });
    for (const to of d.recipients) {
      await step.run(`send-${to}`, () => sendEmail({ apiKey: e.RESEND_API_KEY, from: e.EMAIL_FROM }, { to, ...mail }));
    }
    await step.run("mark-emailed", () => markDraftEmailed(serviceDb(), draftId));
    return { sent: d.recipients.length };
  },
);
