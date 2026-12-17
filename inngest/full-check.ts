import { track } from "@/lib/analytics-server";
import { FULL_CHECK_PAID, type PaidFullCheck } from "@/lib/billing/full-check";
import { createFullCheckRun, loadPurchase, markPurchasePaid } from "@/lib/db/purchase-store";
import { serviceDb } from "@/lib/db/service";
import { sendEmail } from "@/lib/email/resend";
import { activeEngines } from "@/lib/engines";
import { env } from "@/lib/env";
import { escapeHtml } from "@/lib/html";
import { inngest } from "./client";
import { RUN_REQUESTED } from "./run-execute";

/**
 * Someone paid for a full check: mark the purchase paid, start the run on every assistant, give the
 * buyer a login (no password: they sign in with an emailed link), and email them where to find it.
 * The run is capped at RUN_BUDGET_PENCE of AI spend like every other run.
 */
export const fullCheckPaid = inngest.createFunction(
  { id: "billing-full-check-paid", triggers: [{ event: FULL_CHECK_PAID }], retries: 5 },
  async ({ event, step }) => {
    const paid = event.data as PaidFullCheck;

    await step.run("mark-paid", () => markPurchasePaid(serviceDb(), paid));
    const runId = await step.run("create-run", async () => {
      const purchase = await loadPurchase(serviceDb(), paid.purchaseId);
      if (!purchase) throw new Error(`purchase ${paid.purchaseId} not found`);
      return createFullCheckRun(serviceDb(), purchase, activeEngines(env()));
    });
    await step.sendEvent("queue-run", { id: `run-${runId}`, name: RUN_REQUESTED, data: { runId } });

    const email = paid.email;
    if (email) {
      await step.run("create-login", async () => {
        const res = await serviceDb().auth.admin.createUser({ email, email_confirm: true });
        // Bought before, or a monthly client: they already have a login, which is all we need.
        if (res.error && !/already|exists|registered/i.test(`${res.error.code ?? ""} ${res.error.message}`)) {
          throw new Error(`create login: ${res.error.message}`);
        }
      });
      await step.run("email-buyer", async () => {
        const e = env();
        const report = `${e.APP_URL}/results/${runId}`;
        const account = `${e.APP_URL}/login?next=/account`;
        const text = [
          "Thanks for buying the full AI comparison.",
          `We're asking every assistant your questions now. Your report fills in as the answers arrive, usually within a few minutes: ${report}`,
          `To find it again later, sign in with this email address at ${account}. We'll send you a link, so there's no password to remember.`,
        ].join("\n\n");
        const html = text
          .split("\n\n")
          .map((p) => `<p>${escapeHtml(p).replace(/(https?:\/\/\S+?)([.:]?)(?=\s|$)/g, '<a href="$1">$1</a>$2')}</p>`)
          .join("");
        await sendEmail({ apiKey: e.RESEND_API_KEY, from: e.EMAIL_FROM }, { to: email, subject: "Your full AI comparison", text, html });
      });
    }

    await step.run("notify-admin", async () => {
      const e = env();
      if (!e.ADMIN_EMAIL) return;
      const body = `A full check was bought (${email ?? "no email"}). ${e.APP_URL}/results/${runId}`;
      await sendEmail({ apiKey: e.RESEND_API_KEY, from: e.EMAIL_FROM }, { to: e.ADMIN_EMAIL, subject: "Full check bought", text: body, html: `<p>${escapeHtml(body)}</p>` });
    });
    await step.run("analytics", async () => {
      // Tracked against the free check it came from, so the funnel joins up.
      const purchase = await loadPurchase(serviceDb(), paid.purchaseId);
      await track("full_check_paid", purchase?.free_run_id ?? runId, { product: "full_check" });
    });
    return { runId };
  },
);
