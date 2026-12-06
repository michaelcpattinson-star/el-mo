import Link from "next/link";
import { company } from "@/lib/company";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="border-b border-border">
        <nav className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <Link href="/" className="font-semibold">
            {company().BRAND_NAME}
          </Link>
          <Link href="/login" className="text-sm text-muted-foreground hover:text-foreground">
            Client login
          </Link>
        </nav>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-border px-4 py-6 text-center text-sm text-muted-foreground">
        <p>AI answers vary from person to person. Results are a sample, not a guarantee.</p>
        <nav aria-label="Legal" className="mt-2 flex justify-center gap-4">
          <Link href="/privacy" className="inline-block py-2 underline">Privacy</Link>
          <Link href="/terms" className="inline-block py-2 underline">Terms</Link>
        </nav>
      </footer>
    </>
  );
}
