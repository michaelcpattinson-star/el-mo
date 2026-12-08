import { PageSkeleton } from "@/components/page-skeleton";
import { Suspense } from "react";
import { dateUK } from "@/components/admin/nav";
import { DRAFT_WHERE } from "@/lib/drafts/email";
import type { DraftKind } from "@/lib/drafts/generate";
import { requireClientUser } from "@/lib/supabase/server";

async function Fixes() {
  const { db, clientId } = await requireClientUser();
  const [{ data, error }, ready] = await Promise.all([
    db.from("fix_log").select("id, title, notes, done_at").eq("client_id", clientId).order("done_at", { ascending: false }),
    db
      .from("fix_draft")
      .select("id, kind, title, content, reason, decided_at")
      .eq("client_id", clientId)
      .eq("status", "approved")
      .order("decided_at", { ascending: false })
      .limit(20),
  ]);
  if (error) throw new Error(`load fixes: ${error.message}`);
  const toUse = (ready.data ?? []) as { id: string; kind: DraftKind; title: string; content: string; reason: string; decided_at: string | null }[];
  return (
    <div className="space-y-4">
      {toUse.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Ready for you to use</h2>
          <p className="text-muted-foreground">Written from your own tracking results. Fill in anything in [BRACKETS] before you use it.</p>
          {toUse.map((d) => (
            <details key={d.id} className="rounded-card border border-border p-4">
              <summary className="cursor-pointer font-semibold">{d.title}</summary>
              {d.reason && <p className="mt-2 text-sm">Why: {d.reason}</p>}
              <p className="mt-1 text-sm text-muted-foreground">{DRAFT_WHERE[d.kind]}</p>
              <pre className="mt-3 whitespace-pre-wrap rounded-md bg-muted p-3 font-mono text-xs">{d.content}</pre>
            </details>
          ))}
        </section>
      )}
      <h1 className="text-2xl font-semibold">Work we&apos;ve done for you</h1>
      <p className="text-muted-foreground">Each change we make to your website or listings, so you can line it up with the trend on your overview.</p>
      {(data ?? []).length === 0 ? (
        <p className="text-muted-foreground">Nothing logged yet. Your first fixes will appear here.</p>
      ) : (
        <ol className="space-y-3">
          {data!.map((f) => (
            <li key={f.id} className="rounded-card border border-border p-4">
              <p className="text-sm text-muted-foreground">{dateUK(f.done_at)}</p>
              <p className="font-semibold">{f.title}</p>
              {f.notes && <p className="mt-1 whitespace-pre-wrap text-sm">{f.notes}</p>}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

export default function FixesPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Fixes />
    </Suspense>
  );
}
