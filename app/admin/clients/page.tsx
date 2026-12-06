import { PageSkeleton } from "@/components/page-skeleton";
import Link from "next/link";
import { Suspense } from "react";
import { dateUK, pounds } from "@/components/admin/nav";
import { requireAdmin } from "@/lib/supabase/server";

async function Clients() {
  const { db } = await requireAdmin();
  const { data, error } = await db.from("client_overview").select("*").order("started_at", { ascending: false });
  if (error) throw new Error(error.message);
  if (!data?.length) return <p className="text-muted-foreground">No clients yet. Convert a lead to start.</p>;
  return (
    <table className="w-full text-left text-sm">
      <thead className="border-b border-border text-muted-foreground">
        <tr>
          <th className="py-2">Client</th>
          <th>Plan</th>
          <th>Status</th>
          <th>Last score</th>
          <th>Mention rate</th>
          <th>Last run</th>
          <th>AI cost this month</th>
        </tr>
      </thead>
      <tbody>
        {data.map((c) => (
          <tr key={c.id} className="border-b border-border">
            <td className="py-2">
              <Link href={`/admin/clients/${c.id}`} className="font-medium text-primary hover:underline">
                {c.business_name}
              </Link>
              <span className="block text-muted-foreground">{c.town}</span>
            </td>
            <td>{c.plan}</td>
            <td>{c.status}</td>
            <td>{c.last_score == null ? "—" : Math.round(c.last_score)}</td>
            <td>{c.last_mention_rate == null ? "—" : `${Math.round(c.last_mention_rate * 100)}%`}</td>
            <td>{dateUK(c.last_run_at)}</td>
            <td>{pounds(c.cost_this_month_pence)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function ClientsPage() {
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Clients</h1>
      <Suspense fallback={<PageSkeleton />}>
        <Clients />
      </Suspense>
    </>
  );
}
