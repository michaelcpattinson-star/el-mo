import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { AuditResult } from "@/lib/audit/types";
import { must } from "./service";

const AuditRow = z.object({
  checks: z.array(z.object({ key: z.string(), label: z.string(), status: z.enum(["pass", "warn", "fail", "skipped"]), detail: z.string() })),
  fixes: z.array(z.object({ key: z.string(), title: z.string(), why: z.string(), how: z.string(), impact: z.number() })),
});

export async function loadAudit(db: SupabaseClient, runId: string): Promise<AuditResult | null> {
  const row = must(
    await db.from("audit").select("checks, fixes").eq("run_id", runId).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    "load audit",
  );
  return row ? AuditRow.parse(row) : null;
}

export async function saveAudit(db: SupabaseClient, businessId: string, runId: string, audit: AuditResult) {
  must(await db.from("audit").insert({ business_id: businessId, run_id: runId, checks: audit.checks, fixes: audit.fixes }), "save audit");
}

export async function runBusinessId(db: SupabaseClient, runId: string): Promise<{ businessId: string; type: string } | null> {
  const row = must(await db.from("run").select("business_id, type").eq("id", runId).maybeSingle(), "run business");
  return row ? { businessId: row.business_id as string, type: row.type as string } : null;
}

export async function createLead(db: SupabaseClient, input: { businessId: string; email: string; consent: boolean; source: string }) {
  const row = must(
    await db
      .from("lead")
      .insert({
        business_id: input.businessId,
        email: input.email,
        marketing_consent: input.consent,
        consent_at: input.consent ? new Date().toISOString() : null,
        source: input.source,
      })
      .select("id")
      .single(),
    "create lead",
  );
  if (!row) throw new Error("create lead: no row");
  return row.id as string;
}

export async function businessForAudit(db: SupabaseClient, businessId: string) {
  return z
    .object({ id: z.string(), name: z.string(), town: z.string(), place_id: z.string().nullable(), website: z.string().nullable(), phone: z.string().nullable() })
    .parse(must(await db.from("business").select("id, name, town, place_id, website, phone").eq("id", businessId).single(), "load business"));
}

/** Leads for a business in the last 24 hours: caps report emails per check to stop abuse. */
export async function recentLeadCount(db: SupabaseClient, businessId: string): Promise<number> {
  const res = await db
    .from("lead")
    .select("id", { count: "exact", head: true })
    .eq("business_id", businessId)
    .gte("created_at", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());
  if (res.error) throw new Error(`count leads: ${res.error.message}`);
  return res.count ?? 0;
}
