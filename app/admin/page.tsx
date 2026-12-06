import { PageSkeleton } from "@/components/page-skeleton";
import Link from "next/link";
import { Suspense } from "react";
import { dateUK } from "@/components/admin/nav";
import { requireAdmin } from "@/lib/supabase/server";

async function Leads() {
  const { db } = await requireAdmin();
  const { data, error } = await db.from("lead_overview").select("*").order("created_at", { ascending: false }).limit(200);
  if (error) throw new Error(error.message);
  if (!data?.length) return <p className="text-muted-foreground">No leads yet. They appear when someone asks for their report.</p>;
  return (
    <table className="w-full text-left text-sm">
      <thead className="border-b border-border text-muted-foreground">
        <tr>
          <th className="py-2">Business</th>
          <th>Email</th>
          <th>Score</th>
          <th>Status</th>
          <th>Date</th>
        </tr>
      </thead>
      <tbody>
        {data.map((l) => (
          <tr key={l.id} className="border-b border-border">
            <td className="py-2">
              <Link href={`/admin/leads/${l.id}`} className="font-medium text-primary hover:underline">
                {l.business_name}
              </Link>
              <span className="block text-muted-foreground">{l.town}</span>
            </td>
            <td>
              {l.email}
              {l.marketing_consent && <span className="ml-1 text-xs text-success">(marketing OK)</span>}
            </td>
            <td>{l.score == null ? "—" : Math.round(l.score)}</td>
            <td>{l.is_client ? "client" : l.status}</td>
            <td>{dateUK(l.created_at)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function AdminHomePage() {
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Leads</h1>
      <Suspense fallback={<PageSkeleton />}>
        <Leads />
      </Suspense>
    </>
  );
}
