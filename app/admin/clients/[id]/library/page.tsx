import { PageSkeleton } from "@/components/page-skeleton";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CopyButton } from "@/components/admin/copy-button";
import { buildLibrary, type ClinicType } from "@/lib/fix-library";
import { requireAdmin } from "@/lib/supabase/server";
import { addFix } from "../../../actions";

async function Library({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ type?: string }> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const type: ClinicType = sp.type === "aesthetics" ? "aesthetics" : "dental";
  const { db } = await requireAdmin();
  const { data } = await db
    .from("client")
    .select("id, business(name, town, address, postcode, website, phone, lat, lng)")
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  const b = data.business as unknown as Parameters<typeof buildLibrary>[1];
  const items = buildLibrary(type, b);

  return (
    <div className="space-y-6">
      <Link href={`/admin/clients/${id}`} className="text-sm text-muted-foreground hover:underline">← {b.name}</Link>
      <div>
        <h1 className="text-2xl font-semibold">Fix templates for {b.name}</h1>
        <p className="text-muted-foreground">Filled in with the clinic&apos;s details. Replace every [BRACKETED] value before publishing.</p>
      </div>
      <nav className="flex gap-2 text-sm" aria-label="Clinic type">
        {(["dental", "aesthetics"] as const).map((t) => (
          <Link
            key={t}
            href={`?type=${t}`}
            aria-current={t === type ? "page" : undefined}
            className={`rounded-lg border px-3 py-1 ${t === type ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}
          >
            {t === "dental" ? "Dental practice" : "Aesthetics clinic"}
          </Link>
        ))}
      </nav>
      {items.map((item) => (
        <section key={item.key} className="rounded-card border border-border p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="font-semibold">{item.title}</h2>
              <p className="text-sm text-muted-foreground">{item.where}</p>
            </div>
            <div className="flex gap-2">
              <CopyButton text={item.content} />
              <form action={addFix}>
                <input type="hidden" name="clientId" value={id} />
                <input type="hidden" name="templateKey" value={item.fixKey} />
                <input type="hidden" name="title" value={`${item.title} published`} />
                <button className="rounded-lg bg-primary px-3 py-1 text-sm font-semibold text-primary-foreground">Log as done</button>
              </form>
            </div>
          </div>
          {item.notes && <p className="mt-2 text-sm text-warning">{item.notes}</p>}
          <pre className="mt-3 max-h-80 overflow-auto whitespace-pre-wrap rounded-lg bg-muted p-3 text-xs">{item.content}</pre>
        </section>
      ))}
    </div>
  );
}

export default function LibraryPage(props: { params: Promise<{ id: string }>; searchParams: Promise<{ type?: string }> }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Library {...props} />
    </Suspense>
  );
}
