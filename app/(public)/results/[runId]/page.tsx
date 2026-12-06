import { PageSkeleton } from "@/components/page-skeleton";
import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckResults } from "@/components/check-results";

export const metadata: Metadata = { title: "Your AI visibility results", robots: { index: false } };

async function Results({ params }: { params: Promise<{ runId: string }> }) {
  const { runId } = await params;
  return <CheckResults runId={runId} />;
}

export default function ResultsPage({ params }: { params: Promise<{ runId: string }> }) {
  return (
    <section className="mx-auto max-w-3xl px-4 py-10">
      <Suspense fallback={<PageSkeleton />}>
        <Results params={params} />
      </Suspense>
    </section>
  );
}
