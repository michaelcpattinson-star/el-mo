import { PageSkeleton } from "@/components/page-skeleton";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { dateUK } from "@/components/admin/nav";
import { loadMonthlyReport } from "@/lib/db/monthly-store";
import { env } from "@/lib/env";
import { monthlyEmail } from "@/lib/monthly/report";
import { requireAdmin } from "@/lib/supabase/server";
import { saveMonthlyReport, sendMonthlyReport, toggleReportHold } from "../../actions";

const btn = "rounded-lg px-3 py-2 text-sm font-semibold";
const field = "mt-1 w-full rounded-lg border border-border px-2 py-1 text-sm";

async function Report({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { db } = await requireAdmin();
  const r = await loadMonthlyReport(db, id);
  if (!r) notFound();
  const mail = monthlyEmail(r.data, { intro: r.intro, actions: r.actions, dashboardUrl: `${env().APP_URL}/app` });
  const draft = r.status === "draft";

  return (
    <div className="space-y-6">
      <Link href="/admin/reports" className="text-sm text-muted-foreground hover:underline">← All reports</Link>
      <div>
        <h1 className="text-2xl font-semibold">{r.data.businessName}, {r.data.monthLabel}</h1>
        <p className="text-muted-foreground">
          {draft ? "Draft" : `Sent ${dateUK(r.sent_at)}`} · {r.data.runs} tracking run{r.data.runs === 1 ? "" : "s"} this month · to {r.recipients.join(", ") || "nobody yet (invite a login first)"}
        </p>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <form className="space-y-3">
          <input type="hidden" name="id" value={r.id} />
          <label className="block text-sm font-medium">
            Opening note
            <textarea name="intro" rows={6} defaultValue={r.intro} disabled={!draft} className={field} />
          </label>
          <label className="block text-sm font-medium">
            Things the clinic can do (one per line, up to 3)
            <textarea name="actions" rows={5} defaultValue={r.actions.join("\n")} disabled={!draft} className={field} />
          </label>
          {draft && (
            <p className="text-sm text-muted-foreground">
              {r.hold
                ? "Held: this one won't send itself. Send it by hand when it's ready."
                : r.auto_send_at
                  ? `Sends itself ${dateUK(r.auto_send_at)} unless you hold it.`
                  : "Not scheduled to send itself. Send it by hand."}
            </p>
          )}
          {draft && (
            <div className="flex flex-wrap gap-2">
              <button formAction={toggleReportHold} name="hold" value={r.hold ? "0" : "1"} className={`${btn} border border-border`}>
                {r.hold ? "Release hold" : "Hold"}
              </button>
              <button formAction={saveMonthlyReport} className={`${btn} border border-border`}>Save and preview</button>
              <button formAction={sendMonthlyReport} disabled={r.recipients.length === 0} className={`${btn} bg-primary text-primary-foreground disabled:opacity-60`}>
                Save and send
              </button>
            </div>
          )}
        </form>
        <section aria-label="Email preview">
          <p className="text-sm font-medium">Subject: {mail.subject}</p>
          <iframe title="Email preview" srcDoc={mail.html} sandbox="" className="mt-2 h-[520px] w-full rounded-card border border-border bg-white" />
        </section>
      </div>
    </div>
  );
}

export default function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Report params={params} />
    </Suspense>
  );
}
