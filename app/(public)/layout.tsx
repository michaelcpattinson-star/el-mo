import "@fontsource-variable/bricolage-grotesque/standard.css";
import "@fontsource-variable/instrument-sans/standard.css";
import Link from "next/link";
import { Wordmark } from "@/components/site/wordmark";
import { company } from "@/lib/company";
import { VERTICALS } from "@/lib/site/verticals";

/** Values still showing their [PLACEHOLDER] are left out of the footer rather than printed. */
const isSet = (v: string) => !v.startsWith("[");

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  const c = company();
  return (
    <div className="site grain flex min-h-full flex-1 flex-col">
      <header className="sticky top-0 z-20 border-b border-foreground/10 bg-[var(--background)]/90 backdrop-blur">
        <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
          <Link href="/" aria-label={`${c.BRAND_NAME} home`}>
            <Wordmark />
          </Link>
          <div className="flex items-center gap-1 text-[0.95rem]">
            {VERTICALS.map((v) => (
              <Link
                key={v.slug}
                href={`/${v.slug}`}
                className="hidden rounded-full px-3 py-2 text-muted-foreground hover:bg-muted hover:text-foreground lg:inline-block"
              >
                {v.label}
              </Link>
            ))}
            <Link
              href="/#pricing"
              className="hidden rounded-full px-3 py-2 text-muted-foreground hover:bg-muted hover:text-foreground md:inline-block"
            >
              Pricing
            </Link>
            <Link
              href="/login"
              className="hidden min-h-11 items-center rounded-full px-3 text-muted-foreground hover:text-foreground sm:inline-flex"
            >
              Log in
            </Link>
            <Link
              href="/start"
              className="ml-1 inline-flex min-h-10 items-center rounded-full bg-[var(--ink-green)] px-4 font-semibold text-[var(--primary-foreground)] hover:bg-black"
            >
              Free check
            </Link>
          </div>
        </nav>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="bg-[var(--ink-green)] text-[var(--primary-foreground)]">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 text-sm sm:grid-cols-[minmax(0,1.4fr)_repeat(2,minmax(0,1fr))]">
          <div className="space-y-3">
            <Wordmark className="text-3xl [&_.marker]:text-[var(--ink-green)]" />
            <p className="max-w-sm text-[var(--primary-foreground)]/75">
              We find out whether ChatGPT, Gemini, Perplexity, Claude and Grok name your business when people ask,
              and help you become the answer.
            </p>
            <p className="text-[var(--primary-foreground)]/60">
              AI answers vary from person to person. Our results are a sample, never a guarantee.
            </p>
            {isSet(c.COMPANY_NAME) && (
              <p className="text-[var(--primary-foreground)]/60">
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
          <nav aria-label="Who it's for" className="flex flex-col">
            <p className="mb-2 font-mono text-xs uppercase tracking-wider text-[var(--primary-foreground)]/50">For</p>
            {VERTICALS.map((v) => (
              <Link key={v.slug} href={`/${v.slug}`} className="py-1.5 hover:text-[var(--highlight)]">
                {v.label}
              </Link>
            ))}
            <Link href="/clinics" className="py-1.5 hover:text-[var(--highlight)]">
              Dental and aesthetics clinics
            </Link>
          </nav>
          <nav aria-label="Legal" className="flex flex-col">
            <p className="mb-2 font-mono text-xs uppercase tracking-wider text-[var(--primary-foreground)]/50">
              The small print
            </p>
            <Link href="/privacy" className="py-1.5 hover:text-[var(--highlight)]">
              Privacy
            </Link>
            <Link href="/terms" className="py-1.5 hover:text-[var(--highlight)]">
              Terms
            </Link>
            <Link href="/login" className="py-1.5 hover:text-[var(--highlight)]">
              Client log in
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
