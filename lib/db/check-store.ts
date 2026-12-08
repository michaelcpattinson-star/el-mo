import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { CheckStore } from "@/lib/checks/start";
import type { CheckResult, ResultAnswerRow } from "@/lib/checks/result";
import { activeEngines } from "@/lib/engines";
import { env } from "@/lib/env";
import { must } from "./service";

export function createCheckStore(db: SupabaseClient): CheckStore {
  return {
    async countRequestsSince(ipHash, since) {
      const res = await db.from("check_request").select("id", { count: "exact", head: true }).eq("ip_hash", ipHash).gte("created_at", since.toISOString());
      if (res.error) throw new Error(`count requests: ${res.error.message}`);
      return res.count ?? 0;
    },
    async freeCheckSpendSince(since) {
      const rows = must(await db.from("run").select("api_cost_pence").eq("type", "free_check").gte("created_at", since.toISOString()), "spend");
      return (rows ?? []).reduce((sum: number, r: { api_cost_pence: number }) => sum + r.api_cost_pence, 0);
    },
    async upsertBusiness(b) {
      const row = must(
        await db
          .from("business")
          .upsert(
            {
              place_id: b.placeId,
              name: b.name,
              address: b.address,
              town: b.town,
              postcode: b.postcode,
              website: b.website,
              phone: b.phone,
              google_rating: b.rating,
              review_count: b.reviewCount,
              lat: b.lat,
              lng: b.lng,
            },
            { onConflict: "place_id" },
          )
          .select("id")
          .single(),
        "upsert business",
      );
      if (!row) throw new Error("upsert business: no row");
      return row.id as string;
    },
    async findRecentFreeCheck(businessId, since) {
      const row = must(
        await db
          .from("run")
          .select("id")
          .eq("business_id", businessId)
          .eq("type", "free_check")
          .in("status", ["queued", "running", "completed", "partial"])
          .gte("created_at", since.toISOString())
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
        "find cached run",
      );
      return (row?.id as string | undefined) ?? null;
    },
    async createFreeCheckRun(businessId) {
      const row = must(await db.from("run").insert({ business_id: businessId, type: "free_check" }).select("id").single(), "create run");
      if (!row) throw new Error("create run: no row");
      return row.id as string;
    },
    async recordRequest(ipHash, businessId, runId) {
      must(await db.from("check_request").insert({ ip_hash: ipHash, business_id: businessId, run_id: runId }), "record request");
    },
  };
}

const RunRow = z.object({
  id: z.string(),
  type: z.string(),
  status: z.enum(["queued", "running", "completed", "partial", "failed"]),
  business: z.object({ name: z.string(), town: z.string(), vertical: z.string() }),
});
const AnswerRow = z.object({
  engine: z.enum(["openai", "gemini", "perplexity"]),
  prompt_text: z.string(),
  status: z.enum(["ok", "error", "refused"]),
  raw_text: z.string().nullable(),
  mention: z.array(z.object({ entity_name: z.string(), position: z.number(), is_target: z.boolean() })),
});

/** Load what the free-check results page needs. Returns null for unknown or non-free-check runs. */
export async function loadCheckRun(db: SupabaseClient, runId: string) {
  const runRaw = must(
    await db.from("run").select("id, type, status, business:business_id (name, town, vertical)").eq("id", runId).maybeSingle(),
    "load run",
  );
  if (!runRaw) return null;
  const run = RunRow.parse(runRaw);
  if (run.type !== "free_check") return null;

  const promptCount = await db
    .from("prompt")
    .select("id", { count: "exact", head: true })
    .is("client_id", null)
    .eq("vertical", run.business.vertical)
    .eq("kind", "free_check")
    .eq("active", true);
  if (promptCount.error) throw new Error(`count prompts: ${promptCount.error.message}`);

  const answers = z.array(AnswerRow).parse(
    must(
      await db.from("answer").select("engine, prompt_text, status, raw_text, mention (entity_name, position, is_target)").eq("run_id", runId).order("created_at"),
      "load answers",
    ),
  );
  const rows: ResultAnswerRow[] = answers.map((a) => ({
    engine: a.engine,
    promptText: a.prompt_text,
    status: a.status,
    rawText: a.raw_text,
    mentions: a.mention.map((m) => ({ entityName: m.entity_name, position: m.position, isTarget: m.is_target })),
  }));
  return {
    runId: run.id,
    status: run.status as CheckResult["status"],
    business: { name: run.business.name, town: run.business.town },
    promptsPerEngine: promptCount.count ?? 0,
    answers: rows,
    engines: activeEngines(env()),
  };
}
