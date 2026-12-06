"use client";

import { useRouter } from "next/navigation";
import Script from "next/script";
import { useRef, useState } from "react";

interface Candidate {
  placeId: string;
  name: string;
  address: string;
  town: string;
  postcode: string | null;
  website: string | null;
  phone: string | null;
  rating: number | null;
  reviewCount: number | null;
  lat: number | null;
  lng: number | null;
}

const SERVICE_OPTIONS = [
  { value: "dental", label: "Dental practice" },
  { value: "aesthetics", label: "Aesthetics clinic" },
  { value: "dental_and_aesthetics", label: "Dental and aesthetics" },
] as const;

type Step = "form" | "confirm" | "submitting";

export function CheckForm({ turnstileSiteKey }: { turnstileSiteKey?: string }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [step, setStep] = useState<Step>("form");
  const [name, setName] = useState("");
  const [town, setTown] = useState("");
  const [website, setWebsite] = useState("");
  const [serviceType, setServiceType] = useState<(typeof SERVICE_OPTIONS)[number]["value"]>("dental");
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function lookup(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/places/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, town }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Something went wrong.");
      setCandidates(json.candidates ?? []);
      setStep("confirm");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  function manualCandidate(): Candidate {
    const slug = `${name}-${town}`.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    return {
      placeId: `manual-${slug}`,
      name: name.trim(),
      address: "",
      town: town.trim(),
      postcode: null,
      website: website.trim() || null,
      phone: null,
      rating: null,
      reviewCount: null,
      lat: null,
      lng: null,
    };
  }

  async function start(candidate: Candidate) {
    setError(null);
    setStep("submitting");
    const token =
      (formRef.current?.querySelector('input[name="cf-turnstile-response"]') as HTMLInputElement | null)?.value ?? undefined;
    try {
      const res = await fetch("/api/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          business: { ...candidate, website: candidate.website ?? (website.trim() || null) },
          serviceType,
          turnstileToken: token,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Something went wrong.");
      router.push(`/results/${json.runId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setStep("confirm");
    }
  }

  return (
    <form ref={formRef} onSubmit={lookup} className="mx-auto mt-10 max-w-xl rounded-card border border-border p-6 text-left shadow-sm">
      {turnstileSiteKey && <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer />}

      {step === "form" && (
        <div className="space-y-4">
          <Field label="Business name" id="name">
            <input id="name" required minLength={2} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} className={inputCls} placeholder="e.g. Parkside Dental Care" />
          </Field>
          <Field label="Town or postcode" id="town">
            <input id="town" required minLength={2} maxLength={80} value={town} onChange={(e) => setTown(e.target.value)} className={inputCls} placeholder="e.g. Harrogate" />
          </Field>
          <Field label="Type of business" id="service">
            <select id="service" value={serviceType} onChange={(e) => setServiceType(e.target.value as typeof serviceType)} className={inputCls}>
              {SERVICE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Website (optional)" id="website">
            <input id="website" type="text" inputMode="url" maxLength={300} value={website} onChange={(e) => setWebsite(e.target.value)} className={inputCls} placeholder="yourclinic.co.uk" />
          </Field>
          <button type="submit" disabled={busy} className={buttonCls}>
            {busy ? "Finding your business…" : "Check my AI visibility"}
          </button>
        </div>
      )}

      {step !== "form" && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold">Is this you?</h2>
          {candidates.length === 0 && <p className="text-sm text-muted-foreground">We couldn&apos;t find you on Google. You can still run the check.</p>}
          <ul className="space-y-2">
            {candidates.map((c) => (
              <li key={c.placeId}>
                <button type="button" disabled={step === "submitting"} onClick={() => start(c)} className="w-full rounded-card border border-border p-3 text-left hover:border-primary disabled:opacity-50">
                  <span className="block font-medium">{c.name}</span>
                  <span className="block text-sm text-muted-foreground">{c.address || c.town}</span>
                </button>
              </li>
            ))}
          </ul>
          <button type="button" disabled={step === "submitting"} onClick={() => start(manualCandidate())} className="min-h-11 py-2 text-left text-sm text-primary underline disabled:opacity-50">
            {candidates.length ? "None of these. Use the details I typed" : `Run the check for ${name}, ${town}`}
          </button>
          <div>
            <button type="button" onClick={() => setStep("form")} className="min-h-11 py-2 text-sm text-muted-foreground underline">
              Back
            </button>
          </div>
          {step === "submitting" && <p className="text-sm text-muted-foreground">Starting your check…</p>}
        </div>
      )}

      {turnstileSiteKey && <div className="cf-turnstile mt-4" data-sitekey={turnstileSiteKey} />}
      {error && (
        <p role="alert" className="mt-4 text-sm text-danger">
          {error}
        </p>
      )}
    </form>
  );
}

const inputCls = "mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30";
const buttonCls = "w-full rounded-lg bg-primary px-4 py-3 font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60";

function Field({ label, id, children }: { label: string; id: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      {children}
    </div>
  );
}
