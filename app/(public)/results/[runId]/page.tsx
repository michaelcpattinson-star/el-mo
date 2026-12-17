import { PageSkeleton } from "@/components/page-skeleton";
import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckResults } from "@/components/check-results";
import { company } from "@/lib/company";
import { fullCheckEnv } from "@/lib/env";

export const metadata: Metadata = { title: "Your AI visibility results", robots: { index: false } };

async function Results({ params }: { params: Promise<{ runId: string }> }) {
  const { runId } = await params;
  const email = company().CONTACT_EMAIL;
  // Read only what this page needs, so it renders without the database settings (as in the e2e tests).
  const e = fullCheckEnv();
  const price = e.STRIPE_SECRET_KEY && e.STRIPE_WEBHOOK_SECRET ? `£${(e.FULL_CHECK_PRICE_PENCE / 100).toFixed(e.FULL_CHECK_PRICE_PENCE % 100 ? 2 : 0)}` : null;
  return <CheckResults runId={runId} contactEmail={email.startsWith("[") ? null : email} fullCheckPrice={price} />;
}

export default function ResultsPage({ params }: { params: Promise<{ runId: string }> }) {
  return (
    <section className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
      <Suspense fallback={<PageSkeleton />}>
        <Results params={params} />
      </Suspense>
    </section>
  );
}
