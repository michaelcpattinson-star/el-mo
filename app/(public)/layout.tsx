import Link from "next/link";
import { company } from "@/lib/company";

/** Values still showing their [PLACEHOLDER] are left out of the footer rather than printed. */
const isSet = (v: string) => !v.startsWith("[");

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  const c = company();
  return (
    <>
      <header className="border-b border-foreground/80">
        <nav className="mx-auto flex max-w-6xl items-baseline justify-between gap-4 px-5 py-4">
          <Link href="/" className="font-serif text-2xl font-semibold tracking-tight">
            {c.BRAND_NAME}
          </Link>
          <div className="flex items-baseline gap-5 text-sm">
            <Link href="/#how" className="hidden py-2 hover:underline sm:inline-block">
              How the check works
            </Link>
            <Link href="/login" className="inline-block py-2 hover:underline">
              Client login
            </Link>
          </div>
        </nav>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="mt-16 border-t border-border bg-muted/60">
        <div className="mx-auto grid max-w-6xl gap-6 px-5 py-8 text-sm text-muted-foreground sm:grid-cols-[1fr_auto]">
          <div className="space-y-1">
            <p>
              <span className="font-serif text-base font-semibold text-foreground">{c.BRAND_NAME}</span> checks whether
              AI assistants recommend UK dental and aesthetics clinics.
            </p>
            <p>AI answers vary from person to person. Results are a sample, not a guarantee.</p>
            {isSet(c.COMPANY_NAME) && (
              <p>
                {c.COMPANY_NAME}
                {isSet(c.COMPANY_NUMBER) && `, company number ${c.COMPANY_NUMBER}`}
              </p>
            )}
            {isSet(c.CONTACT_EMAIL) && (
              <p>
                <a href={`mailto:${c.CONTACT_EMAIL}`} className="underline">
                  {c.CONTACT_EMAIL}
                </a>
              </p>
            )}
          </div>
          <nav aria-label="Legal" className="flex gap-5 sm:flex-col sm:gap-0">
            <Link href="/privacy" className="inline-block py-2 underline">
              Privacy
            </Link>
            <Link href="/terms" className="inline-block py-2 underline">
              Terms
            </Link>
          </nav>
        </div>
      </footer>
    </>
  );
}
