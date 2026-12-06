import { PageSkeleton } from "@/components/page-skeleton";
import type { Metadata } from "next";
import { Suspense } from "react";
import { AuditPanel } from "@/components/audit-panel";
import { CheckResults } from "@/components/check-results";

export const metadata: Metadata = { title: "Your AI visibility report", robots: { index: false } };

async function Report({ params }: { params: Promise<{ runId: string }> }) {
  const { runId } = await params;
  const bookingUrl = process.env.BOOKING_URL ?? "https://calendly.com/";
  return (
    <div className="space-y-10">
      <CheckResults runId={runId} showEmailGate={false} />
      <AuditPanel runId={runId} bookingUrl={bookingUrl} />
    </div>
  );
}

export default function ReportPage({ params }: { params: Promise<{ runId: string }> }) {
  return (
    <section className="mx-auto max-w-3xl px-4 py-10">
      <Suspense fallback={<PageSkeleton />}>
        <Report params={params} />
      </Suspense>
    </section>
  );
}
