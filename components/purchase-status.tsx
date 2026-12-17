"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const POLL_MS = 2000;
const GIVE_UP_MS = 2 * 60 * 1000;

type Status = { status: "pending" | "paid" | "refunded" | "unpaid"; runId: string | null; freeRunId: string | null };

/** Polls the purchase until the paid run exists, then opens its report. */
export function PurchaseStatus({ purchaseId }: { purchaseId: string }) {
  const [state, setState] = useState<Status | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const startedAt = Date.now();
    async function poll() {
      try {
        const res = await fetch(`/api/purchase/${purchaseId}`, { cache: "no-store" });
        if (res.status === 404) {
          if (!stopped) setError("We couldn't find this order.");
          return;
        }
        if (!res.ok) throw new Error("Something went wrong checking your payment.");
        const json = (await res.json()) as Status;
        if (stopped) return;
        setState(json);
        if (json.runId) {
          window.location.replace(`/results/${json.runId}`);
          return;
        }
        if (json.status === "unpaid" || json.status === "refunded") return;
      } catch (err) {
        if (!stopped) setError(err instanceof Error ? err.message : "Something went wrong.");
      }
      if (Date.now() - startedAt > GIVE_UP_MS) {
        if (!stopped) setError("This is taking longer than usual. We've emailed you a link to your report, or refresh this page in a minute.");
        return;
      }
      if (!stopped) timer = setTimeout(poll, POLL_MS);
    }
    poll();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [purchaseId]);

  if (state?.status === "unpaid") {
    return (
      <div className="max-w-3xl">
        <h1 className="text-[2.4rem] sm:text-[4rem]">Payment not taken</h1>
        <p className="mt-6 text-xl">
          Nothing was charged.{" "}
          {state.freeRunId && (
            <Link href={`/results/${state.freeRunId}`} className="font-bold underline decoration-2 underline-offset-4">
              Back to your free check
            </Link>
          )}
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl" aria-live="polite">
      <h1 className="text-[2.4rem] sm:text-[4rem]">Thanks. Starting your full comparison…</h1>
      <p className="mt-6 text-xl">
        {state?.status === "paid" ? "Payment confirmed. Opening your report." : "Confirming your payment with Stripe."} We&apos;ve also emailed you the link, and you can
        find it any time by signing in with the same email.
      </p>
      {error && (
        <p role="alert" className="mt-6 text-lg font-semibold text-[var(--danger)]">
          {error}
        </p>
      )}
    </div>
  );
}
