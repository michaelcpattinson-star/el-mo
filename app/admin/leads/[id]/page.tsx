import { PageSkeleton } from "@/components/page-skeleton";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { dateUK } from "@/components/admin/nav";
import { paymentLinkFor } from "@/lib/billing/stripe";
import { env } from "@/lib/env";
import { requireAdmin } from "@/lib/supabase/server";
import { convertLeadToClient, eraseLead, updateLeadStatus } from "../../actions";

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
      {!lead.is_client && <PaymentLinks lead={{ id: lead.id, email: lead.email }} />}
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
      {!lead.is_client && (
        <details className="rounded-card border border-danger/40 p-4">
          <summary className="cursor-pointer font-semibold text-danger">Delete this lead&apos;s data</summary>
          <form action={eraseLead} className="mt-3 space-y-3 text-sm">
            <input type="hidden" name="leadId" value={lead.id} />
            <p>Use this when someone asks us to delete their data. It removes their email and, if no one else asked about this clinic, the clinic and its free checks. It can&apos;t be undone.</p>
            <label className="flex items-center gap-2">
              <input type="checkbox" name="confirm" value="yes" required /> I understand this can&apos;t be undone
            </label>
            <button className="rounded-lg bg-danger px-4 py-2 font-semibold text-white">Delete permanently</button>
          </form>
        </details>
      )}
    </div>
  );
}

function PaymentLinks({ lead }: { lead: { id: string; email: string } }) {
  const e = env();
  const links = [
    { plan: "Starter", base: e.STRIPE_LINK_STARTER },
    { plan: "Growth", base: e.STRIPE_LINK_GROWTH },
  ].filter((l): l is { plan: string; base: string } => Boolean(l.base));
  if (links.length === 0) return null;
  return (
    <section className="rounded-card border border-border p-4">
      <h2 className="font-semibold">Payment links for this lead</h2>
      <p className="mt-1 text-sm text-muted-foreground">Send one of these. When they pay, the client, login and baseline run are set up for you.</p>
      <ul className="mt-2 space-y-2 text-sm">
        {links.map((l) => {
          const url = paymentLinkFor(l.base, lead);
          return (
            <li key={l.plan}>
              <span className="font-medium">{l.plan}:</span>{" "}
              <input readOnly value={url} aria-label={`${l.plan} payment link`} className="w-full rounded-lg border border-border px-2 py-1 font-mono text-xs" />
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Lead params={params} />
    </Suspense>
  );
}
