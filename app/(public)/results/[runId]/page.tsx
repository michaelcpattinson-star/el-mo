import { PageSkeleton } from "@/components/page-skeleton";
import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckResults } from "@/components/check-results";
import { company } from "@/lib/company";

export const metadata: Metadata = { title: "Your AI visibility results", robots: { index: false } };

async function Results({ params }: { params: Promise<{ runId: string }> }) {
  const { runId } = await params;
  const email = company().CONTACT_EMAIL;
  return <CheckResults runId={runId} contactEmail={email.startsWith("[") ? null : email} />;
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
