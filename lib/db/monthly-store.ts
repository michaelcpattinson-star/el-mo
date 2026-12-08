import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { buildTrend, type HistoryRow } from "@/lib/dashboard";
import { buildMonthlyData, monthRange, suggestActions, type MonthlyData } from "@/lib/monthly/report";
import { must } from "./service";

export interface MonthlyReportRow {
  id: string;
  client_id: string;
  month: string;
  intro: string;
  actions: string[];
  data: MonthlyData;
  status: "draft" | "sent";
  sent_at: string | null;
  /** Held by an admin: the automatic send skips it. */
  hold: boolean;
  auto_send_at: string | null;
}

/** Build this client's report for `month` and save it as a draft. An existing report for that month is kept as it is. */
export async function draftMonthlyReport(db: SupabaseClient, clientId: string, month: string): Promise<string> {
  const existing = must(await db.from("monthly_report").select("id").eq("client_id", clientId).eq("month", month).maybeSingle(), "find report");
  if (existing) return existing.id as string;

  const client = must(await db.from("client").select("business_id, business(name)").eq("id", clientId).single(), "load client")!;
  const businessId = client.business_id as string;
  const businessName = (client.business as unknown as { name: string }).name;
  const { end } = monthRange(month);

  const [history, fixes, audit] = await Promise.all([
    db.from("score_history").select("run_id, run_at, engine, score, mention_rate, answers_ok").eq("business_id", businessId).is("engine", null).lt("run_at", end),
    db.from("fix_log").select("title, template_key, done_at").eq("client_id", clientId),
    db.from("audit").select("fixes").eq("business_id", businessId).order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  const rows = must(history, "load history") as HistoryRow[];
  const fixRows = must(fixes, "load fixes") as { title: string; template_key: string | null; done_at: string }[];
  const auditFixes = ((must(audit, "load audit")?.fixes ?? []) as { key: string; title: string }[]).slice(0, 5);

  const data = buildMonthlyData({ businessName, month, trend: buildTrend(rows, {}), fixes: fixRows });
  const actions = suggestActions(auditFixes, fixRows.map((f) => f.template_key ?? ""));
  const row = must(
    await db.from("monthly_report").upsert({ client_id: clientId, month, data, actions, intro: "Hi,\n\nHere is how your clinic showed up in AI search last month." }, { onConflict: "client_id,month", ignoreDuplicates: true }).select("id").maybeSingle(),
    "save report",
  );
  if (row) return row.id as string;
  // Lost a race with another draft: return the one that won.
  return must(await db.from("monthly_report").select("id").eq("client_id", clientId).eq("month", month).single(), "find report")!.id as string;
}

export async function loadMonthlyReport(db: SupabaseClient, id: string): Promise<(MonthlyReportRow & { recipients: string[] }) | null> {
  const row = must(await db.from("monthly_report").select("id, client_id, month, intro, actions, data, status, sent_at, hold, auto_send_at").eq("id", id).maybeSingle(), "load report");
  if (!row) return null;
  const users = must(await db.from("client_user").select("email").eq("client_id", row.client_id), "load recipients") as { email: string }[];
  return { ...(row as MonthlyReportRow), recipients: users.map((u) => u.email) };
}

export async function markMonthlySent(db: SupabaseClient, id: string) {
  must(await db.from("monthly_report").update({ status: "sent", sent_at: new Date().toISOString() }).eq("id", id).eq("status", "draft").select("id"), "mark sent");
}
