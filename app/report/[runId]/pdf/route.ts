import { z } from "zod";
import { buildCheckResult } from "@/lib/checks/result";
import { loadCheckRun } from "@/lib/db/check-store";
import { loadAudit } from "@/lib/db/report-store";
import { serviceDb } from "@/lib/db/service";
import { renderReportPdf } from "@/lib/report/pdf";

export async function GET(_request: Request, ctx: { params: Promise<{ runId: string }> }) {
  const { runId } = await ctx.params;
  if (!z.uuid().safeParse(runId).success) return new Response("Not found", { status: 404 });
  const db = serviceDb();
  const view = await loadCheckRun(db, runId);
  if (!view) return new Response("Not found", { status: 404 });
  const pdf = await renderReportPdf(buildCheckResult(view), await loadAudit(db, runId), new Date());
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="ai-visibility-report.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
