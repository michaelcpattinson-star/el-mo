import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Record a hit and say whether the caller is still under `limit` hits in the window.
 * Counting after inserting means two racing requests can't both slip under the limit.
 */
export async function underLimit(db: SupabaseClient, ipHash: string, kind: string, limit: number, windowMs: number): Promise<boolean> {
  const ins = await db.from("api_hit").insert({ ip_hash: ipHash, kind });
  if (ins.error) throw new Error(`rate limit insert: ${ins.error.message}`);
  const res = await db
    .from("api_hit")
    .select("id", { count: "exact", head: true })
    .eq("ip_hash", ipHash)
    .eq("kind", kind)
    .gte("created_at", new Date(Date.now() - windowMs).toISOString());
  if (res.error) throw new Error(`rate limit count: ${res.error.message}`);
  return (res.count ?? 0) <= limit;
}
