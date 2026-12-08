import Link from "next/link";

export function AdminNav() {
  return (
    <nav className="mb-6 flex gap-4 text-sm">
      <Link href="/admin" className="font-medium hover:text-primary">Leads</Link>
      <Link href="/admin/clients" className="font-medium hover:text-primary">Clients</Link>
      <Link href="/admin/reports" className="font-medium hover:text-primary">Monthly reports</Link>
      <Link href="/admin/drafts" className="font-medium hover:text-primary">Fix drafts</Link>
    </nav>
  );
}

export const pounds = (pence: number) => `£${(pence / 100).toFixed(2)}`;
export const dateUK = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/London" }) : "—";
