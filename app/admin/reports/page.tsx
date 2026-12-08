import { PageSkeleton } from "@/components/page-skeleton";
import Link from "next/link";
import { Suspense } from "react";
import { dateUK } from "@/components/admin/nav";
import { requireAdmin } from "@/lib/supabase/server";

async function Reports({ searchParams }: { searchParams: Promise<{ sent?: string }> }) {
  const { sent } = await searchParams;
  const { db } = await requireAdmin();
  const { data, error } = await db
    .from("monthly_report")
    .select("id, month, status, sent_at, hold, auto_send_at, client(business(name))")
    .order("month", { ascending: false })
    .order("status")
    .limit(200);
  if (error) throw new Error(`load reports: ${error.message}`);
  const rows = (data ?? []) as unknown as { id: string; month: string; status: string; sent_at: string | null; hold: boolean; auto_send_at: string | null; client: { business: { name: string } } }[];
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Monthly reports</h1>
      {sent && <p role="status" className="text-success">Sending now. It will show as sent in a minute.</p>}
      <p className="text-muted-foreground">Drafts are made at 06:00 on the 1st for every active client and send themselves a day later. Edit any you want to change, or press Hold on one to stop it going.</p>
      {rows.length === 0 ? (
        <p className="text-muted-foreground">No reports yet. Use “Draft last month’s report” on a client page to make one now.</p>
      ) : (
        <table className="w-full text-left text-sm">
          <thead className="text-muted-foreground">
            <tr><th className="py-2 font-medium">Clinic</th><th className="font-medium">Month</th><th className="font-medium">Status</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-border">
                <td className="py-2"><Link href={`/admin/reports/${r.id}`} className="font-medium hover:underline">{r.client.business.name}</Link></td>
                <td>{new Date(r.month).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })}</td>
                <td>{r.status === "sent" ? `Sent ${dateUK(r.sent_at)}` : <span className="font-semibold text-warning">{r.hold ? "Held" : r.auto_send_at ? `Draft, sends ${dateUK(r.auto_send_at)}` : "Draft"}</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default function ReportsPage({ searchParams }: { searchParams: Promise<{ sent?: string }> }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Reports searchParams={searchParams} />
    </Suspense>
  );
}
