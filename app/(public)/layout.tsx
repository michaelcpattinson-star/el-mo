import "@fontsource-variable/figtree/wght.css";
import "@fontsource-variable/figtree/wght-italic.css";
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
      <header className="sticky top-0 z-30 bg-black/95 backdrop-blur">
        <nav className="flex h-20 items-center justify-between gap-4 px-5 sm:px-8">
          <Link href="/" aria-label={`${c.BRAND_NAME} home`}>
            <Wordmark />
          </Link>
          <p className="big hidden text-xl tracking-[-0.02em] text-[var(--c-yellow)] xl:block">
            Is your business the answer when people ask AI?
          </p>
          <div className="flex items-center gap-2">
            <Link
              href="/start"
              className="label inline-flex min-h-11 items-center whitespace-nowrap rounded-full bg-[var(--c-pink)] px-4 text-black hover:bg-white sm:px-5"
            >
              Free check
            </Link>
            <details className="group relative">
              <summary className="label inline-flex min-h-11 cursor-pointer list-none items-center rounded-full border-2 border-white px-4 sm:px-5 hover:bg-white hover:text-black [&::-webkit-details-marker]:hidden">
                Menu
              </summary>
              <div className="absolute right-0 mt-3 w-72 rounded-3xl bg-white p-3 text-black shadow-2xl">
                {VERTICALS.map((v) => (
                  <Link key={v.slug} href={`/${v.slug}`} className="big block rounded-2xl px-4 py-3 text-2xl hover:bg-black hover:text-white">
                    {v.label}
                  </Link>
                ))}
                <Link href="/#pricing" className="big block rounded-2xl px-4 py-3 text-2xl hover:bg-black hover:text-white">
                  Prices
                </Link>
                <Link href="/login" className="block rounded-2xl px-4 py-3 font-semibold hover:bg-black hover:text-white">
                  Client log in
                </Link>
              </div>
            </details>
          </div>
        </nav>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="px-5 pb-10 pt-20 sm:px-8">
        <p className="big text-[18vw] lowercase leading-[0.8]">
          asked<span className="text-[var(--c-pink)]">for</span>
        </p>
        <div className="mt-10 grid gap-8 border-t border-[var(--border)] pt-8 text-[var(--muted-foreground)] sm:grid-cols-3">
          <div className="space-y-2">
            <p>We find out whether ChatGPT, Gemini, Perplexity, Claude and Grok name your business, and help you get named.</p>
            <p>AI answers vary. Our results are a sample, never a guarantee.</p>
            {isSet(c.COMPANY_NAME) && (
              <p>
                {c.COMPANY_NAME}
                {isSet(c.COMPANY_NUMBER) && `, company number ${c.COMPANY_NUMBER}`}
              </p>
            )}
            {isSet(c.CONTACT_EMAIL) && (
              <a href={`mailto:${c.CONTACT_EMAIL}`} className="underline">
                {c.CONTACT_EMAIL}
              </a>
            )}
          </div>
          <nav aria-label="Who it's for" className="flex flex-col gap-1">
            {VERTICALS.map((v) => (
              <Link key={v.slug} href={`/${v.slug}`} className="hover:text-white">
                {v.label}
              </Link>
            ))}
            <Link href="/clinics" className="hover:text-white">
              Dental and aesthetics clinics
            </Link>
          </nav>
          <nav aria-label="Legal" className="flex flex-col gap-1">
            <Link href="/privacy" className="hover:text-white">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-white">
              Terms
            </Link>
            <Link href="/login" className="hover:text-white">
              Client log in
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
