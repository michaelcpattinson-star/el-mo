import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import { PurchaseStatus } from "@/components/purchase-status";

export const metadata: Metadata = { title: "Thanks for your order", robots: { index: false } };

async function Status({ params }: { params: Promise<{ purchaseId: string }> }) {
  const { purchaseId } = await params;
  return <PurchaseStatus purchaseId={purchaseId} />;
}

/** Where Stripe Checkout sends the buyer back to. Waits for the payment to be confirmed, then opens the report. */
export default function FullCheckPage({ params }: { params: Promise<{ purchaseId: string }> }) {
  return (
    <section className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
      <Suspense fallback={<PageSkeleton />}>
        <Status params={params} />
      </Suspense>
    </section>
  );
}
