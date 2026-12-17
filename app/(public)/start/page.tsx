import Link from "next/link";
import { Suspense } from "react";
import { GeneralCheckForm } from "@/components/general-check-form";
import { KINDS, type CheckKind } from "@/lib/checks/general";
import { VERTICALS } from "@/lib/site/verticals";

export const metadata = { title: "Get your free check" };

const verticals = VERTICALS.map(({ slug, label, who, color }) => ({ slug, label, who, color }));

/** Vertical pages link here with ?for=local (or brands, professional-services) to skip the first question. */
async function Form({ searchParams }: { searchParams: Promise<{ for?: string }> }) {
  const { for: f } = await searchParams;
  const initialKind = (KINDS as readonly string[]).includes(f ?? "") ? (f as CheckKind) : null;
  return <GeneralCheckForm verticals={verticals} initialKind={initialKind} turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY} />;
}

/** Where every "free check" button lands: the free check for any business. */
export default function StartPage({ searchParams }: { searchParams: Promise<{ for?: string }> }) {
  return (
    <section className="px-5 py-16 sm:px-8">
      <Suspense fallback={<GeneralCheckForm verticals={verticals} initialKind={null} />}>
        <Form searchParams={searchParams} />
      </Suspense>
      <p className="mt-16 text-lg text-[var(--muted-foreground)]">
        A dental or aesthetics clinic?{" "}
        <Link href="/clinics#check" className="font-bold text-[var(--ink)] underline">
          Run the clinic check
        </Link>
        .
      </p>
    </section>
  );
}
