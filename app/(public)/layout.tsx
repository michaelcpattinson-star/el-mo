import "@fontsource-variable/archivo/standard.css";
import "@fontsource-variable/newsreader/standard.css";
import "@fontsource-variable/newsreader/standard-italic.css";
import Link from "next/link";
import { Wordmark } from "@/components/site/wordmark";
import { company } from "@/lib/company";
import { VERTICALS } from "@/lib/site/verticals";

/** Values still showing their [PLACEHOLDER] are left out of the footer rather than printed. */
const isSet = (v: string) => !v.startsWith("[");

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  const c = company();
  return (
    <div className="site flex min-h-full flex-1 flex-col">
      <header className="mx-auto w-full max-w-7xl px-5 sm:px-6">
        <div className="flex items-center justify-between border-b border-black py-2">
          <span className="label">AI search, checked by people</span>
          <span className="label hidden sm:inline">ChatGPT · Gemini · Perplexity · Claude · Grok</span>
          <Link href="/login" className="label hover:underline">
            Log in
          </Link>
        </div>
        <nav className="flex items-end justify-between gap-4 border-b-4 border-double border-black py-4">
          <Link href="/" aria-label={`${c.BRAND_NAME} home`}>
            <Wordmark />
          </Link>
          <div className="flex items-center gap-6 pb-1 text-[0.95rem]">
            {VERTICALS.map((v) => (
              <Link key={v.slug} href={`/${v.slug}`} className="hidden hover:underline lg:inline">
                {v.label}
              </Link>
            ))}
            <Link href="/#pricing" className="hidden hover:underline md:inline">
              Prices
            </Link>
            <Link href="/start" className="bg-[var(--ink)] px-4 py-2.5 font-semibold text-white hover:bg-black">
              Free check
            </Link>
          </div>
        </nav>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="mx-auto w-full max-w-7xl px-5 sm:px-6">
        <div className="grid gap-10 border-t-4 border-double border-black py-12 text-sm sm:grid-cols-[minmax(0,1.4fr)_repeat(2,minmax(0,1fr))]">
          <div className="space-y-3">
            <Wordmark />
            <p className="max-w-sm text-[var(--muted-foreground)]">
              We find out whether ChatGPT, Gemini, Perplexity, Claude and Grok name your business when people ask,
              and help you become the answer.
            </p>
            <p className="text-[var(--muted-foreground)]">AI answers vary. Our results are a sample, never a guarantee.</p>
            {isSet(c.COMPANY_NAME) && (
              <p className="text-[var(--muted-foreground)]">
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
            <p className="label mb-2">For</p>
            {VERTICALS.map((v) => (
              <Link key={v.slug} href={`/${v.slug}`} className="py-1.5 hover:underline">
                {v.label}
              </Link>
            ))}
            <Link href="/clinics" className="py-1.5 hover:underline">
              Dental and aesthetics clinics
            </Link>
          </nav>
          <nav aria-label="Legal" className="flex flex-col">
            <p className="label mb-2">The small print</p>
            <Link href="/privacy" className="py-1.5 hover:underline">
              Privacy
            </Link>
            <Link href="/terms" className="py-1.5 hover:underline">
              Terms
            </Link>
            <Link href="/login" className="py-1.5 hover:underline">
              Client log in
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
