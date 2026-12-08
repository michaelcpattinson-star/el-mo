"use client";

import Link from "next/link";
import { useState } from "react";

export function EmailGate({ runId }: { runId: string }) {
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setState("sending");
    try {
      const res = await fetch(`/api/check/${runId}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, consent }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Something went wrong.");
      setState("sent");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setState("idle");
    }
  }

  if (state === "sent") {
    return (
      <section className="rounded-card border border-success/40 bg-success/5 p-6">
        <p className="font-semibold">Your report is on its way to {email}.</p>
        <p className="mt-1 text-sm">
          You can also <Link href={`/report/${runId}`} className="text-primary underline">open the full report now</Link>.
        </p>
      </section>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-xl border border-border p-6">
      <h2 className="text-xl font-semibold">Get your full report and top 5 fixes</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Every answer we collected, how you compare on Google reviews, and what to fix first. Free, as a PDF.
      </p>
      <label htmlFor="email" className="mt-4 block text-sm font-medium">
        Email address
      </label>
      <input
        id="email"
        type="email"
        required
        maxLength={254}
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="mt-1 w-full rounded-md border border-stone-300 bg-background px-3 py-2 text-base focus:border-foreground focus:outline-none focus:ring-4 focus:ring-foreground/10"
        placeholder="you@yourclinic.co.uk"
      />
      <label className="mt-3 flex items-start gap-2 text-sm">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1" />
        <span>Send me occasional tips on getting recommended by AI. I can unsubscribe at any time.</span>
      </label>
      <button type="submit" disabled={state === "sending"} className="mt-4 w-full rounded-md bg-primary px-4 py-3 font-medium text-primary-foreground hover:bg-primary/85 disabled:opacity-60">
        {state === "sending" ? "Sending…" : "Email me the report"}
      </button>
      <p className="mt-2 text-xs text-muted-foreground">
        We use your email to send this report. See our <Link href="/privacy" className="underline">privacy notice</Link>.
      </p>
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      )}
    </form>
  );
}
