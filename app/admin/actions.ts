"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { buildCheckResult } from "@/lib/checks/result";
import { loadCheckRun } from "@/lib/db/check-store";
import { serviceDb } from "@/lib/db/service";
import { env } from "@/lib/env";
import { FIX_TEMPLATES } from "@/lib/fix-templates";
import { renderPrompt } from "@/lib/runs/execute";
import { requireAdmin } from "@/lib/supabase/server";
import { inngest } from "@/inngest/client";
import { RUN_REQUESTED } from "@/inngest/run-execute";
import { MONTHLY_SEND } from "@/inngest/monthly-report";
import { draftMonthlyReport } from "@/lib/db/monthly-store";
import { previousMonth } from "@/lib/monthly/report";

const uuid = z.uuid();
const fail = (what: string, err: { message: string } | null) => {
  if (err) throw new Error(`${what}: ${err.message}`);
};

/** Turn a lead into a client: copy the tracking prompts and seed competitors from their free check. */
export async function convertLeadToClient(form: FormData) {
  const { db } = await requireAdmin();
  const leadId = uuid.parse(form.get("leadId"));
  const plan = z.enum(["starter", "growth"]).parse(form.get("plan") ?? "starter");

  const lead = await db.from("lead_overview").select("business_id, town, run_id").eq("id", leadId).single();
  fail("load lead", lead.error);
  const { business_id: businessId, town, run_id: runId } = lead.data!;

  const existing = await db.from("client").select("id").eq("business_id", businessId).maybeSingle();
  fail("check client", existing.error);
  if (existing.data) redirect(`/admin/clients/${existing.data.id}`);

  const created = await db.from("client").insert({ business_id: businessId, plan }).select("id").single();
  fail("create client", created.error);
  const clientId = created.data!.id as string;

  const templates = await db.from("prompt").select("template_text").is("client_id", null).eq("kind", "tracking").eq("active", true).order("created_at");
  fail("load templates", templates.error);
  const prompts = (templates.data ?? []).map((t) => ({
    client_id: clientId,
    kind: "tracking",
    template_text: renderPrompt(t.template_text as string, town as string),
    rendered_text: renderPrompt(t.template_text as string, town as string),
  }));
  if (prompts.length) fail("copy prompts", (await db.from("prompt").insert(prompts)).error);

  if (runId) {
    const view = await loadCheckRun(db, runId as string);
    if (view) {
      const competitors = buildCheckResult(view).competitors.map((c) => ({ client_id: clientId, name: c.name }));
      if (competitors.length) fail("seed competitors", (await db.from("competitor").insert(competitors)).error);
    }
  }
  fail("update lead", (await db.from("lead").update({ status: "won" }).eq("id", leadId)).error);
  revalidatePath("/admin");
  redirect(`/admin/clients/${clientId}`);
}

export async function updateLeadStatus(form: FormData) {
  const { db } = await requireAdmin();
  const leadId = uuid.parse(form.get("leadId"));
  const status = z.enum(["new", "contacted", "call_booked", "won", "lost"]).parse(form.get("status"));
  fail("update lead", (await db.from("lead").update({ status }).eq("id", leadId)).error);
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
  const prior = await db.from("run").select("id", { count: "exact", head: true }).eq("business_id", client.data!.business_id).eq("type", "baseline");
  fail("count baselines", prior.error);
  const type = (prior.count ?? 0) === 0 ? "baseline" : "weekly";
  const run = await db.from("run").insert({ business_id: client.data!.business_id, type }).select("id").single();
  fail("create run", run.error);
  await inngest.send({ name: RUN_REQUESTED, data: { runId: run.data!.id } });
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
  revalidatePath(`/admin/clients/${clientId}`);
}

/** Invite a client user by email (magic link) and link them to the client. */
export async function inviteClientUser(form: FormData) {
  await requireAdmin();
  const clientId = uuid.parse(form.get("clientId"));
  const email = z.email().parse(String(form.get("email") ?? "").trim().toLowerCase());
  const svc = serviceDb();
  const invited = await svc.auth.admin.inviteUserByEmail(email, { redirectTo: `${env().APP_URL}/auth/callback?next=/app` });
  fail("invite user", invited.error);
  fail("link user", (await svc.from("client_user").insert({ client_id: clientId, auth_user_id: invited.data.user!.id, email })).error);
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
