import "@fontsource-variable/figtree/wght.css";
import "@fontsource-variable/unbounded/wght.css";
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
      <header className="sticky top-0 z-30 border-b-[3px] border-[var(--ink)] bg-white">
        <nav className="flex h-20 items-center justify-between gap-4 px-5 sm:px-8">
          <Link href="/" aria-label={`${c.BRAND_NAME} home`}>
            <Wordmark />
          </Link>
          <div className="flex items-center gap-6 text-[1.05rem] font-bold">
            {VERTICALS.map((v) => (
              <Link key={v.slug} href={`/${v.slug}`} className="hidden hover:underline lg:inline">
                {v.label}
              </Link>
            ))}
            <Link href="/agencies" className="hidden hover:underline xl:inline">
              Agencies
            </Link>
            <Link href="/#pricing" className="hidden hover:underline md:inline">
              Prices and plans
            </Link>
            <Link href="/login" className="hidden hover:underline sm:inline">
              Log in
            </Link>
            <Link href="/start" className="label whitespace-nowrap rounded-full bg-[var(--ink)] px-5 py-3 text-white hover:bg-[var(--orange)] hover:text-[var(--ink)]">
              Free check
            </Link>
          </div>
        </nav>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="bg-[var(--ink)] px-5 pb-10 pt-16 text-white sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-8">
          <p className="big text-5xl sm:text-7xl">
            Go on.
            <br />
            <span className="text-[var(--orange)]">Ask.</span>
          </p>
          <Link href="/start" className="bubble big bg-[var(--orange)] px-7 py-5 text-xl text-[var(--ink)] sm:text-2xl">
            Get your free check
          </Link>
        </div>
        <div className="mt-14 grid gap-8 border-t border-white/20 pt-8 text-white/70 sm:grid-cols-3">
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
            <Link href="/agencies" className="hover:text-white">
              Marketing agencies
            </Link>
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
