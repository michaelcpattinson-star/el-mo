import Link from "next/link";

export default function ClientAppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
      <nav className="mb-6 flex gap-4 text-sm font-medium" aria-label="Dashboard">
        <Link href="/app" className="hover:underline">Overview</Link>
        <Link href="/app/fixes" className="hover:underline">Work done</Link>
      </nav>
      {children}
    </div>
  );
}
