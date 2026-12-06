import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { dateUK } from "@/components/admin/nav";
import { requireAdmin } from "@/lib/supabase/server";
import { convertLeadToClient, updateLeadStatus } from "../../actions";

const STATUSES = ["new", "contacted", "call_booked", "won", "lost"] as const;

async function Lead({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { db } = await requireAdmin();
  const { data: lead } = await db.from("lead_overview").select("*").eq("id", id).maybeSingle();
  if (!lead) notFound();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{lead.business_name}</h1>
        <p className="text-muted-foreground">
          {lead.town} · {lead.email} · {dateUK(lead.created_at)} · marketing consent: {lead.marketing_consent ? "yes" : "no"}
        </p>
        {lead.website && <p className="text-sm">{lead.website}</p>}
      </div>
      <div className="flex flex-wrap gap-6">
        <div className="rounded-card border border-border p-4">
          <p className="text-sm text-muted-foreground">Free check score</p>
          <p className="text-3xl font-bold">{lead.score == null ? "—" : Math.round(lead.score)}</p>
          {lead.run_id && (
            <Link href={`/report/${lead.run_id}`} className="text-sm text-primary underline">
              Open their report
            </Link>
          )}
        </div>
        <form action={updateLeadStatus} className="flex items-end gap-2 rounded-card border border-border p-4">
          <input type="hidden" name="leadId" value={lead.id} />
          <label className="text-sm">
            Status
            <select name="status" defaultValue={lead.status} className="mt-1 block rounded-lg border border-border px-2 py-1">
              {STATUSES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <button className="rounded-lg border border-border px-3 py-1 text-sm">Save</button>
        </form>
      </div>
      {!lead.is_client && (
        <form action={convertLeadToClient} className="flex items-end gap-2 rounded-card border border-primary/40 p-4">
          <input type="hidden" name="leadId" value={lead.id} />
          <label className="text-sm">
            Plan
            <select name="plan" className="mt-1 block rounded-lg border border-border px-2 py-1">
              <option value="starter">Starter</option>
              <option value="growth">Growth</option>
            </select>
          </label>
          <button className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Convert to client</button>
        </form>
      )}
    </div>
  );
}

export default function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Loading…</p>}>
      <Lead params={params} />
    </Suspense>
  );
}
