import Link from "next/link";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="border-b border-border">
        <nav className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <Link href="/" className="font-semibold">
            El Mo
          </Link>
          <Link href="/login" className="text-sm text-muted-foreground hover:text-foreground">
            Client login
          </Link>
        </nav>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-border py-6 text-center text-sm text-muted-foreground">
        AI answers vary from person to person. Results are a sample, not a guarantee.
      </footer>
    </>
  );
}
