import { PageSkeleton } from "@/components/page-skeleton";
import { Suspense } from "react";
import { dateUK } from "@/components/admin/nav";
import { requireClientUser } from "@/lib/supabase/server";

async function Fixes() {
  const { db, clientId } = await requireClientUser();
  const { data, error } = await db.from("fix_log").select("id, title, notes, done_at").eq("client_id", clientId).order("done_at", { ascending: false });
  if (error) throw new Error(`load fixes: ${error.message}`);
  return (
    <div className="space-y-4">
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
