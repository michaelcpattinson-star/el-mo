import { track } from "@/lib/analytics-server";
import { z } from "zod";
import { createLead, loadAudit, recentLeadCount, runBusinessId } from "@/lib/db/report-store";
import { serviceDb } from "@/lib/db/service";
import { inngest } from "@/inngest/client";
import { REPORT_REQUESTED } from "@/inngest/report-send";

const Body = z.object({
  email: z.email().max(254),
  consent: z.boolean(),
});

/** Email gate: record the lead (with consent if given) and send the full report. */
export async function POST(request: Request, ctx: { params: Promise<{ runId: string }> }) {
  const { runId } = await ctx.params;
  if (!z.uuid().safeParse(runId).success) return Response.json({ error: "Not found" }, { status: 404 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Please enter a valid email address." }, { status: 400 });

  const db = serviceDb();
  const run = await runBusinessId(db, runId);
  if (!run || run.type !== "free_check") return Response.json({ error: "Not found" }, { status: 404 });

  if ((await recentLeadCount(db, run.businessId)) >= 3) {
    return Response.json({ error: "This report has already been sent a few times today. Please check your inbox." }, { status: 429 });
  }

  await createLead(db, { businessId: run.businessId, email: parsed.data.email.toLowerCase(), consent: parsed.data.consent, source: "free_check" });
  await inngest.send({ name: REPORT_REQUESTED, data: { runId, email: parsed.data.email } });
  await track("report_email_captured", runId, { marketing_consent: parsed.data.consent });
  return Response.json({ ok: true, reportUrl: `/report/${runId}` });
}

/** The audit for the web report, once it is ready (null while it is being built). */
export async function GET(_request: Request, ctx: { params: Promise<{ runId: string }> }) {
  const { runId } = await ctx.params;
  if (!z.uuid().safeParse(runId).success) return Response.json({ error: "Not found" }, { status: 404 });
  const audit = await loadAudit(serviceDb(), runId);
  return Response.json({ audit }, { headers: { "Cache-Control": "no-store" } });
}
