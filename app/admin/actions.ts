"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClientFromLead, createTrackingRun, inviteClientLogin } from "@/lib/clients/onboard";
import { serviceDb } from "@/lib/db/service";
import { env } from "@/lib/env";
import { FIX_TEMPLATES } from "@/lib/fix-templates";
import { requireAdmin } from "@/lib/supabase/server";
import { track } from "@/lib/analytics-server";
import { inngest } from "@/inngest/client";
import { RUN_REQUESTED } from "@/inngest/run-execute";
import { MONTHLY_SEND } from "@/inngest/monthly-report";
import { DRAFT_APPROVED, FIX_DRAFTS_REQUESTED } from "@/inngest/fix-drafts";
import { draftMonthlyReport } from "@/lib/db/monthly-store";
import { previousMonth } from "@/lib/monthly/report";

const uuid = z.uuid();
const fail = (what: string, err: { message: string } | null) => {
  if (err) throw new Error(`${what}: ${err.message}`);
};

/** Turn a lead into a client by hand (for clients who pay outside Stripe). */
export async function convertLeadToClient(form: FormData) {
  const { db } = await requireAdmin();
  const leadId = uuid.parse(form.get("leadId"));
  const plan = z.enum(["starter", "growth"]).parse(form.get("plan") ?? "starter");
  const { clientId } = await createClientFromLead(db, { leadId, plan, source: "admin" });
  revalidatePath("/admin");
  redirect(`/admin/clients/${clientId}`);
}

export async function updateLeadStatus(form: FormData) {
  const { db } = await requireAdmin();
  const leadId = uuid.parse(form.get("leadId"));
  const status = z.enum(["new", "contacted", "call_booked", "won", "lost"]).parse(form.get("status"));
  fail("update lead", (await db.from("lead").update({ status }).eq("id", leadId)).error);
  if (status === "call_booked") {
    // Same distinct id as the free-check funnel (the lead's latest check run) where we have it.
    const lead = await db.from("lead_overview").select("run_id").eq("id", leadId).maybeSingle();
    await track("call_booked", (lead.data?.run_id as string | null) ?? leadId);
  }
  revalidatePath("/admin");
}

/** Replace the client's tracked prompts with one prompt per non-empty line. */
export async function updatePrompts(form: FormData) {
  const { db } = await requireAdmin();
  const clientId = uuid.parse(form.get("clientId"));
  const lines = String(form.get("prompts") ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length >= 5)
    .slice(0, 100);
  fail("deactivate prompts", (await db.from("prompt").update({ active: false }).eq("client_id", clientId)).error);
  if (lines.length) {
    fail("insert prompts", (await db.from("prompt").insert(lines.map((text) => ({ client_id: clientId, kind: "tracking", template_text: text, rendered_text: text })))).error);
  }
  revalidatePath(`/admin/clients/${clientId}`);
}

/** Replace competitors: one per line, "Name" or "Name | website". */
export async function updateCompetitors(form: FormData) {
  const { db } = await requireAdmin();
  const clientId = uuid.parse(form.get("clientId"));
  const rows = String(form.get("competitors") ?? "")
    .split("\n")
    .map((l) => l.split("|").map((p) => p.trim()))
    .filter(([name]) => name && name.length >= 2)
    .slice(0, 20)
    .map(([name, website]) => ({ client_id: clientId, name, website: website || null }));
  fail("clear competitors", (await db.from("competitor").delete().eq("client_id", clientId)).error);
  if (rows.length) fail("insert competitors", (await db.from("competitor").insert(rows)).error);
  revalidatePath(`/admin/clients/${clientId}`);
}

/** Start a tracking run now (baseline the first time, then a manual weekly run). */
export async function startRun(form: FormData) {
  const { db } = await requireAdmin();
  const clientId = uuid.parse(form.get("clientId"));
  const client = await db.from("client").select("business_id").eq("id", clientId).single();
  fail("load client", client.error);
  const runId = await createTrackingRun(db, client.data!.business_id);
  await inngest.send({ name: RUN_REQUESTED, data: { runId } });
  revalidatePath(`/admin/clients/${clientId}`);
}

export async function addFix(form: FormData) {
  const { db, user } = await requireAdmin();
  const clientId = uuid.parse(form.get("clientId"));
  const key = z.enum(FIX_TEMPLATES.map((t) => t.key) as [string, ...string[]]).parse(form.get("templateKey"));
  const customTitle = String(form.get("title") ?? "").trim();
  const title = customTitle || FIX_TEMPLATES.find((t) => t.key === key)!.title;
  const notes = String(form.get("notes") ?? "").trim().slice(0, 2000) || null;
  fail("add fix", (await db.from("fix_log").insert({ client_id: clientId, template_key: key, title, notes, created_by: user.id })).error);
  await track("fix_logged", clientId, { template_key: key });
  revalidatePath(`/admin/clients/${clientId}`);
}

/** Invite a client user by email (magic link) and link them to the client. */
export async function inviteClientUser(form: FormData) {
  await requireAdmin();
  const clientId = uuid.parse(form.get("clientId"));
  const email = z.email().parse(String(form.get("email") ?? "").trim().toLowerCase());
  await inviteClientLogin(serviceDb(), clientId, email, env().APP_URL);
  revalidatePath(`/admin/clients/${clientId}`);
}

/** Draft last month's report for one client now, instead of waiting for the 1st. */
export async function draftMonthlyNow(form: FormData) {
  const { db } = await requireAdmin();
  const clientId = uuid.parse(form.get("clientId"));
  const id = await draftMonthlyReport(db, clientId, previousMonth(new Date()));
  redirect(`/admin/reports/${id}`);
}

const ReportEdit = z.object({
  id: uuid,
  intro: z.string().max(3000),
  actions: z.string().max(3000),
});

async function saveReport(form: FormData) {
  const { db } = await requireAdmin();
  const r = ReportEdit.parse({ id: form.get("id"), intro: form.get("intro") ?? "", actions: form.get("actions") ?? "" });
  const actions = r.actions.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 3);
  const res = await db.from("monthly_report").update({ intro: r.intro.trim(), actions }).eq("id", r.id).eq("status", "draft").select("id");
  fail("save report", res.error);
  if (!res.data?.length) throw new Error("This report has already been sent.");
  return r.id;
}

export async function saveMonthlyReport(form: FormData) {
  const id = await saveReport(form);
  revalidatePath(`/admin/reports/${id}`);
}

export async function sendMonthlyReport(form: FormData) {
  const id = await saveReport(form);
  await inngest.send({ name: MONTHLY_SEND, data: { reportId: id } });
  revalidatePath("/admin/reports");
  redirect("/admin/reports?sent=1");
}

/** Stop (or allow again) the automatic send of one drafted monthly report. */
export async function toggleReportHold(form: FormData) {
  const { db } = await requireAdmin();
  const id = uuid.parse(form.get("id"));
  const hold = form.get("hold") === "1";
  const res = await db.from("monthly_report").update({ hold }).eq("id", id).eq("status", "draft").select("id");
  fail("hold report", res.error);
  revalidatePath(`/admin/reports/${id}`);
  revalidatePath("/admin/reports");
}

/** Ask Claude for this client's fix drafts now, instead of waiting for the 1st. */
export async function requestFixDrafts(form: FormData) {
  await requireAdmin();
  const clientId = uuid.parse(form.get("clientId"));
  await inngest.send({ name: FIX_DRAFTS_REQUESTED, data: { clientId } });
  redirect("/admin/drafts?requested=1");
}

const DraftEdit = z.object({ id: uuid, content: z.string().min(1).max(20000) });

/** Save edits to a draft, then approve it (the client gets it by email) or reject it. */
export async function decideDraft(form: FormData) {
  const { db, user } = await requireAdmin();
  const d = DraftEdit.parse({ id: form.get("id"), content: form.get("content") ?? "" });
  const decision = z.enum(["approve", "reject", "save"]).parse(form.get("decision"));
  const patch =
    decision === "save"
      ? { content: d.content.trim() }
      : { content: d.content.trim(), status: decision === "approve" ? "approved" : "rejected", decided_at: new Date().toISOString(), decided_by: user.id };
  const res = await db.from("fix_draft").update(patch).eq("id", d.id).eq("status", "draft").select("id");
  fail("update draft", res.error);
  if (!res.data?.length) throw new Error("This draft has already been decided.");
  if (decision === "approve") await inngest.send({ name: DRAFT_APPROVED, data: { draftId: d.id } });
  revalidatePath("/admin/drafts");
}

/** Erase a prospect on request (privacy notice: right to erasure). Irreversible, so the form needs a confirm tick. */
export async function eraseLead(form: FormData) {
  await requireAdmin();
  const leadId = uuid.parse(form.get("leadId"));
  if (form.get("confirm") !== "yes") throw new Error("Tick the box to confirm the deletion.");
  const { error } = await serviceDb().rpc("erase_lead", { target_lead: leadId });
  fail("erase lead", error);
  revalidatePath("/admin");
  redirect("/admin");
}
