import { serviceDb } from "@/lib/db/service";
import { inngest } from "./client";
import { RUN_REQUESTED } from "./run-execute";

/** Every Monday 03:00 UK time: one tracking run per active client. */
export const weeklySchedule = inngest.createFunction(
  { id: "weekly-schedule", triggers: [{ cron: "TZ=Europe/London 0 3 * * 1" }] },
  async ({ step }) => {
    const runIds = await step.run("create-runs", async () => {
      const db = serviceDb();
      const clients = await db.from("client").select("business_id").eq("status", "active");
      if (clients.error) throw new Error(clients.error.message);
      const since = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString();
      const ids: string[] = [];
      for (const c of clients.data ?? []) {
        // Skip clients that already have a tracking run this week (e.g. a manual one), so retries don't double up.
        const recent = await db
          .from("run")
          .select("id", { count: "exact", head: true })
          .eq("business_id", c.business_id)
          .in("type", ["weekly", "baseline"])
          .gte("created_at", since);
        if (recent.error) throw new Error(recent.error.message);
        if ((recent.count ?? 0) > 0) continue;
        const run = await db.from("run").insert({ business_id: c.business_id, type: "weekly" }).select("id").single();
        if (run.error) throw new Error(run.error.message);
        ids.push(run.data.id as string);
      }
      return ids;
    });
    if (runIds.length) await step.sendEvent("queue-runs", runIds.map((runId) => ({ name: RUN_REQUESTED, data: { runId } })));
    return { queued: runIds.length };
  },
);
