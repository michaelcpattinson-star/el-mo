import Link from "next/link";
import { LogoMark } from "@/components/marketing/logo";
import { company } from "@/lib/company";

/** Values still showing their [PLACEHOLDER] are left out of the footer rather than printed. */
const isSet = (v: string) => !v.startsWith("[");

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  const c = company();
  return (
    <>
      <header className="sticky top-0 z-20 border-b border-border bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
        <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
          <Link href="/" className="flex items-center gap-2 text-lg font-semibold tracking-tight">
            <LogoMark className="h-6 w-6" />
            {c.BRAND_NAME}
          </Link>
          <div className="flex items-center gap-1 text-sm sm:gap-2">
            <Link
              href="/#how"
              className="hidden rounded-md px-3 py-2 text-muted-foreground hover:text-foreground md:inline-block"
            >
              How it works
            </Link>
            <Link
              href="/#questions"
              className="hidden rounded-md px-3 py-2 text-muted-foreground hover:text-foreground md:inline-block"
            >
              The questions
            </Link>
            <Link
              href="/#faq"
              className="hidden rounded-md px-3 py-2 text-muted-foreground hover:text-foreground md:inline-block"
            >
              FAQ
            </Link>
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center rounded-md px-3 text-muted-foreground hover:text-foreground"
            >
              Client login
            </Link>
          </div>
        </nav>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-border">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-10 text-sm text-muted-foreground sm:grid-cols-[minmax(0,1fr)_auto]">
          <div className="space-y-2">
            <p className="flex items-center gap-2 text-base font-semibold text-foreground">
              <LogoMark className="h-5 w-5" />
              {c.BRAND_NAME}
            </p>
            <p className="max-w-md">
              Checks whether ChatGPT, Gemini, Perplexity, Claude and Grok recommend UK dental and aesthetics clinics,
              then helps fix it.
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
            <Link href="/privacy" className="inline-block py-2 hover:text-foreground">
              Privacy
            </Link>
            <Link href="/terms" className="inline-block py-2 hover:text-foreground">
              Terms
            </Link>
          </nav>
        </div>
      </footer>
    </>
  );
}
