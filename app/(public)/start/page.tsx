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
    <section className="mx-auto max-w-4xl px-5 py-20">
      <h1 className="text-[3rem] sm:text-7xl">
        First, <em className="italic">what kind of business</em> are you?
      </h1>
      <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground">
        The free check for every kind of business opens soon. Tell us who you are and we&apos;ll run your first one
        by hand, free.
      </p>
      <ul className="mt-12 border-t-4 border-black">
        {VERTICALS.map((v) => (
          <li key={v.slug}>
            <a
              href={
                hasEmail
                  ? `mailto:${email}?subject=${encodeURIComponent(`Free check: ${v.label}`)}`
                  : `/${v.slug}`
              }
              className="group flex items-center justify-between gap-4 border-b border-black py-6"
            >
              <span>
                <span className="serif block text-4xl group-hover:underline">{v.label}</span>
                <span className="mt-1 block text-[var(--muted-foreground)]">{v.who.slice(0, 4).join(", ")}…</span>
              </span>
              <span aria-hidden className="serif text-4xl text-[var(--ink)]">→</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-8 text-muted-foreground">
        A dental or aesthetics clinic?{" "}
        <Link href="/clinics#check" className="font-semibold text-foreground underline">
          Run the clinic check now
        </Link>
        .
      </p>
    </section>
  );
}
