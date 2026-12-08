import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { HistoryRow } from "@/lib/dashboard";
import type { EngineId } from "@/lib/engines/types";

export interface LatestAnswer {
  id: string;
  promptId: string | null;
  promptText: string;
  engine: EngineId;
  status: string;
  rawText: string | null;
  citations: { url: string; title?: string }[];
  /** What the assistant searched the web for before answering. */
  searchQueries: string[];
  mentions: { entityName: string; isTarget: boolean; position: number }[];
}

const fail = (what: string, e: { message: string } | null) => {
  if (e) throw new Error(`${what}: ${e.message}`);
};

/** Everything the client overview needs, read as the signed-in user so RLS applies. */
export async function loadDashboard(db: SupabaseClient, clientId: string) {
  const c = await db.from("client_overview").select("*").eq("id", clientId).single();
  fail("load client", c.error);
  const businessId = c.data.business_id as string;

  const [history, competitors, prompts] = await Promise.all([
    db.from("score_history").select("run_id, run_at, engine, score, mention_rate, answers_ok").eq("business_id", businessId).order("run_at", { ascending: false }).limit(26 * 4),
    db.from("competitor").select("name, website").eq("client_id", clientId).order("name"),
    db.from("prompt").select("id, template_text").eq("client_id", clientId).eq("active", true).order("created_at"),
  ]);
  fail("load history", history.error);
  fail("load competitors", competitors.error);
  fail("load prompts", prompts.error);

  const rows = (history.data ?? []) as HistoryRow[];
  const runIds = [...new Set(rows.map((r) => r.run_id))];
  const models = runIds.length
    ? await db.from("answer").select("run_id, engine, model_version").in("run_id", runIds).eq("status", "ok").not("model_version", "is", null)
    : { data: [], error: null };
  fail("load models", models.error);
  const modelsByRun: Record<string, string[]> = {};
  for (const m of models.data ?? []) {
    const key = `${m.engine}:${m.model_version}`;
    const list = (modelsByRun[m.run_id] ??= []);
    if (!list.includes(key)) list.push(key);
  }

  const latest = c.data.last_run_id ? await loadRunAnswers(db, c.data.last_run_id as string) : [];
  return {
    client: c.data as { business_name: string; town: string; last_run_at: string | null; last_score: number | null; last_mention_rate: number | null },
    history: rows,
    modelsByRun,
    competitors: (competitors.data ?? []) as { name: string; website: string | null }[],
    prompts: (prompts.data ?? []) as { id: string; template_text: string }[],
    latest,
  };
}

export async function loadRunAnswers(db: SupabaseClient, runId: string, promptId?: string): Promise<LatestAnswer[]> {
  let q = db
    .from("answer")
    .select("id, prompt_id, prompt_text, engine, status, raw_text, citations, search_queries, mention(entity_name, is_target, position)")
    .eq("run_id", runId);
  if (promptId) q = q.eq("prompt_id", promptId);
  const { data, error } = await q;
  fail("load answers", error);
  return (data ?? []).map((a) => ({
    id: a.id,
    promptId: a.prompt_id,
    promptText: a.prompt_text,
    engine: a.engine,
    status: a.status,
    rawText: a.raw_text,
    citations: (a.citations ?? []) as LatestAnswer["citations"],
    searchQueries: (a.search_queries ?? []) as string[],
    mentions: ((a.mention ?? []) as { entity_name: string; is_target: boolean; position: number }[])
      .map((m) => ({ entityName: m.entity_name, isTarget: m.is_target, position: m.position }))
      .sort((x, y) => x.position - y.position),
  }));
}
