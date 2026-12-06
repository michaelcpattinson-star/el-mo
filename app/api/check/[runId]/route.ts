import { z } from "zod";
import { buildCheckResult } from "@/lib/checks/result";
import { loadCheckRun } from "@/lib/db/check-store";
import { serviceDb } from "@/lib/db/service";

export async function GET(_request: Request, ctx: { params: Promise<{ runId: string }> }) {
  const { runId } = await ctx.params;
  if (!z.uuid().safeParse(runId).success) return Response.json({ error: "Not found" }, { status: 404 });
  const loaded = await loadCheckRun(serviceDb(), runId);
  if (!loaded) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(buildCheckResult(loaded), { headers: { "Cache-Control": "no-store" } });
}
