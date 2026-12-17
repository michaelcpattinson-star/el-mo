import Link from "next/link";
import { company } from "@/lib/company";
import { VERTICALS } from "@/lib/site/verticals";

export const metadata = { title: "Get your free check" };

/**
 * Where every "free check" button lands. The general check (any business, one assistant) isn't
 * built yet, so for now this asks which kind of business you are and how to get in touch.
 * Clinics can still run the original check today.
 */
export default function StartPage() {
  const email = company().CONTACT_EMAIL;
  const hasEmail = !email.startsWith("[");
  return (
    <section className="px-5 py-16 sm:px-8">
      <h1 className="text-[3.2rem] uppercase sm:text-[6.5rem]">
        First up. <span className="text-[var(--c-pink)]">What are you?</span>
      </h1>
      <p className="mt-6 max-w-2xl text-2xl font-bold leading-snug">
        The free check for every kind of business opens soon. Pick one and tell us who you are, and we&apos;ll run
        your first check by hand.
      </p>
      <ul className="mt-12 border-t border-[var(--border)]">
        {VERTICALS.map((v) => (
          <li key={v.slug} className="border-b border-[var(--border)]">
            <a
              href={hasEmail ? `mailto:${email}?subject=${encodeURIComponent(`Free check: ${v.label}`)}` : `/${v.slug}`}
              className="group flex items-center justify-between gap-4 py-8"
            >
              <span>
                <span className="big block text-5xl uppercase transition-transform group-hover:translate-x-3 sm:text-7xl" style={{ color: v.color }}>
                  {v.label}
                </span>
                <span className="mt-2 block text-lg text-[var(--muted-foreground)]">{v.who.slice(0, 4).join(", ")} and more</span>
              </span>
              <span aria-hidden className="big shrink-0 text-4xl sm:text-6xl">
                →
              </span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-8 text-lg text-[var(--muted-foreground)]">
        A dental or aesthetics clinic?{" "}
        <Link href="/clinics#check" className="font-bold text-white underline">
          Run the clinic check now
        </Link>
        .
      </p>
    </section>
  );
}
