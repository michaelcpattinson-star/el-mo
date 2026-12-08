import { PageSkeleton } from "@/components/page-skeleton";
import Link from "next/link";
import { Suspense } from "react";
import { dateUK } from "@/components/admin/nav";
import { DRAFT_WHERE } from "@/lib/drafts/email";
import type { FixDraftRow } from "@/lib/db/draft-store";
import { requireAdmin } from "@/lib/supabase/server";
import { decideDraft } from "../actions";

type Row = FixDraftRow & { client: { id: string; business: { name: string } } };

const btn = "rounded-md px-3 py-2 text-sm font-medium";

async function Drafts({ searchParams }: { searchParams: Promise<{ requested?: string }> }) {
  const { requested } = await searchParams;
  const { db } = await requireAdmin();
  const [pending, recent] = await Promise.all([
    db
      .from("fix_draft")
      .select(
        "id, client_id, month, kind, title, content, reason, status, created_at, emailed_at, client(id, business(name))",
      )
      .eq("status", "draft")
      .order("created_at")
      .limit(100),
    db
      .from("fix_draft")
      .select(
        "id, client_id, month, kind, title, content, reason, status, created_at, emailed_at, client(id, business(name))",
      )
      .neq("status", "draft")
      .order("decided_at", { ascending: false })
      .limit(20),
  ]);
  if (pending.error) throw new Error(`load drafts: ${pending.error.message}`);
  const rows = (pending.data ?? []) as unknown as Row[];
  const done = (recent.data ?? []) as unknown as Row[];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Fix drafts</h1>
        <p className="mt-1 text-muted-foreground">
          Claude drafts these from each client&apos;s latest tracking run. Edit if you need to, then approve: the client
          gets it by email with instructions. Check every [BRACKETED] part is something the clinic can fill in.
        </p>
        {requested && (
          <p role="status" className="mt-2 text-success">
            Drafting now. Refresh in a minute or two.
          </p>
        )}
      </div>

      {rows.length === 0 ? (
        <p className="text-muted-foreground">
          Nothing waiting. Drafts arrive on the 1st, or use “Draft fixes now” on a client page.
        </p>
      ) : (
        <ul className="space-y-4">
          {rows.map((d) => (
            <li key={d.id} className="rounded-card border border-border p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-semibold">
                  <Link href={`/admin/clients/${d.client.id}`} className="hover:underline">
                    {d.client.business.name}
                  </Link>
                  : {d.title}
                </h2>
                <span className="text-xs text-muted-foreground">Drafted {dateUK(d.created_at)}</span>
              </div>
              {d.reason && <p className="mt-1 text-sm">Why: {d.reason}</p>}
              <p className="mt-1 text-sm text-muted-foreground">Client is told: {DRAFT_WHERE[d.kind]}</p>
              <form className="mt-3 space-y-2">
                <input type="hidden" name="id" value={d.id} />
                <label className="sr-only" htmlFor={`c-${d.id}`}>
                  Draft content
                </label>
                <textarea
                  id={`c-${d.id}`}
                  name="content"
                  rows={10}
                  defaultValue={d.content}
                  className="w-full rounded-md border border-border p-2 font-mono text-xs"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    formAction={decideDraft}
                    name="decision"
                    value="approve"
                    className={`${btn} bg-primary text-primary-foreground`}
                  >
                    Approve and send to client
                  </button>
                  <button
                    formAction={decideDraft}
                    name="decision"
                    value="save"
                    className={`${btn} border border-border`}
                  >
                    Save edits
                  </button>
                  <button
                    formAction={decideDraft}
                    name="decision"
                    value="reject"
                    className={`${btn} border border-border text-danger`}
                  >
                    Reject
                  </button>
                </div>
              </form>
            </li>
          ))}
        </ul>
      )}

      {done.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold">Recently decided</h2>
          <ul className="mt-2 divide-y divide-border text-sm">
            {done.map((d) => (
              <li key={d.id} className="flex flex-wrap justify-between gap-2 py-2">
                <span>
                  {d.client.business.name}: {d.title}
                </span>
                <span className="text-muted-foreground">
                  {d.status === "approved"
                    ? d.emailed_at
                      ? `Sent to client ${dateUK(d.emailed_at)}`
                      : "Approved, sending"
                    : "Rejected"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export default function DraftsPage({ searchParams }: { searchParams: Promise<{ requested?: string }> }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Drafts searchParams={searchParams} />
    </Suspense>
  );
}
