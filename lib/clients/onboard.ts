import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { buildCheckResult } from "@/lib/checks/result";
import { loadCheckRun } from "@/lib/db/check-store";
import { must } from "@/lib/db/service";
import { renderPrompt } from "@/lib/runs/execute";
import { track } from "@/lib/analytics-server";

export type Plan = "starter" | "growth";

/**
 * Turn a lead into a client: copy the tracking prompts and seed competitors from their free check.
 * Safe to call twice: an existing client for the business is returned unchanged (apart from a missing Stripe id).
 */
export async function createClientFromLead(
  db: SupabaseClient,
  input: { leadId: string; plan: Plan; stripeCustomerId?: string | null; source?: "admin" | "stripe" },
): Promise<{ clientId: string; created: boolean; email: string }> {
  const lead = must(await db.from("lead_overview").select("business_id, town, run_id, email").eq("id", input.leadId).single(), "load lead")!;
  const businessId = lead.business_id as string;
  const town = lead.town as string;

  const existing = must(await db.from("client").select("id, stripe_customer_id").eq("business_id", businessId).maybeSingle(), "check client");
  if (existing) {
    if (input.stripeCustomerId && !existing.stripe_customer_id) {
      must(await db.from("client").update({ stripe_customer_id: input.stripeCustomerId, status: "active", plan: input.plan }).eq("id", existing.id).select("id"), "link stripe");
    }
    return { clientId: existing.id as string, created: false, email: lead.email as string };
  }

  const created = must(
    await db.from("client").insert({ business_id: businessId, plan: input.plan, stripe_customer_id: input.stripeCustomerId ?? null }).select("id").single(),
    "create client",
  )!;
  const clientId = created.id as string;

  const templates = must(
    await db.from("prompt").select("template_text").is("client_id", null).eq("kind", "tracking").eq("active", true).order("created_at"),
    "load templates",
  ) as { template_text: string }[];
  const prompts = templates.map((t) => ({
    client_id: clientId,
    kind: "tracking",
    template_text: renderPrompt(t.template_text, town),
    rendered_text: renderPrompt(t.template_text, town),
  }));
  if (prompts.length) must(await db.from("prompt").insert(prompts).select("id"), "copy prompts");

  if (lead.run_id) {
    const view = await loadCheckRun(db, lead.run_id as string);
    if (view) {
      const competitors = buildCheckResult(view).competitors.map((c) => ({ client_id: clientId, name: c.name }));
      if (competitors.length) must(await db.from("competitor").insert(competitors).select("id"), "seed competitors");
    }
  }
  must(await db.from("lead").update({ status: "won" }).eq("id", input.leadId).select("id"), "update lead");
  await track("client_created", clientId, { plan: input.plan, source: input.source ?? "admin" });
  return { clientId, created: true, email: lead.email as string };
}

/** Invite a login for the client. Needs the service-role client. Re-inviting someone already linked is a no-op. */
export async function inviteClientLogin(svc: SupabaseClient, clientId: string, email: string, appUrl: string) {
  const normalised = email.trim().toLowerCase();
  const linked = must(await svc.from("client_user").select("id").eq("client_id", clientId).eq("email", normalised).maybeSingle(), "check login");
  if (linked) return;
  const invited = await svc.auth.admin.inviteUserByEmail(normalised, { redirectTo: `${appUrl}/auth/callback?next=/app` });
  if (invited.error) throw new Error(`invite user: ${invited.error.message}`);
  must(await svc.from("client_user").insert({ client_id: clientId, auth_user_id: invited.data.user!.id, email: normalised }).select("id"), "link user");
}

/** Queue the first tracking run: baseline the first time, weekly after that. Returns the run id. */
export async function createTrackingRun(db: SupabaseClient, businessId: string): Promise<string> {
  const prior = await db.from("run").select("id", { count: "exact", head: true }).eq("business_id", businessId).eq("type", "baseline");
  if (prior.error) throw new Error(`count baselines: ${prior.error.message}`);
  const type = (prior.count ?? 0) === 0 ? "baseline" : "weekly";
  return must(await db.from("run").insert({ business_id: businessId, type }).select("id").single(), "create run")!.id as string;
}
