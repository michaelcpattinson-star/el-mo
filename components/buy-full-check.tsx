"use client";

import { useState } from "react";

/** Sends the buyer to Stripe Checkout for the full check built on this free check. */
export function BuyFullCheck({ runId, price }: { runId: string; price: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function buy() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout/full-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ runId }),
      });
      const json = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !json.url) throw new Error(json.error ?? "We couldn't open the payment page. Please try again.");
      window.location.assign(json.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setBusy(false);
    }
  }

  return (
    <div className="mt-6">
      <button
        type="button"
        onClick={buy}
        disabled={busy}
        className="bubble label inline-flex min-h-14 items-center bg-[var(--orange)] px-7 text-xl text-[var(--ink)] transition-transform hover:-translate-y-1 disabled:opacity-70"
        data-testid="buy-full-check"
      >
        {busy ? "Opening payment…" : `Get it for ${price}`}
      </button>
      {error && (
        <p role="alert" className="mt-3 text-lg font-semibold text-[var(--danger)]">
          {error}
        </p>
      )}
    </div>
  );
}
