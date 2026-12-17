"use client";

import { useRouter } from "next/navigation";
import Script from "next/script";
import { useRef, useState } from "react";
import {
  type CheckKind,
  type Draft,
  type FreeEngine,
  MARKETS,
  MARKET_CODES,
  MAX_OWN_QUESTIONS,
  MAX_QUESTIONS,
  type MarketCode,
} from "@/lib/checks/general";
import type { Vertical } from "@/lib/site/verticals";

type Step = "kind" | "details" | "unique" | "questions";

interface Question {
  text: string;
  own: boolean;
  ticked: boolean;
}

const ENGINES: { id: FreeEngine; label: string; note: string }[] = [
  { id: "gemini", label: "Gemini", note: "Google's assistant, also behind AI answers in Google Search" },
  { id: "openai", label: "ChatGPT", note: "The one most people use" },
];

/**
 * The free check for any business, one question per screen:
 * what are you, who are you, what's unique about you, then the questions we'll ask and on which assistant.
 * The two middle steps ask the server to read the website and draft (a fraction of a penny each).
 */
export function GeneralCheckForm({
  verticals,
  initialKind,
  turnstileSiteKey,
}: {
  verticals: Pick<Vertical, "slug" | "label" | "who" | "color">[];
  initialKind: CheckKind | null;
  turnstileSiteKey?: string;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState<Step>(initialKind ? "details" : "kind");
  const [kind, setKind] = useState<CheckKind | null>(initialKind);
  const [name, setName] = useState("");
  const [website, setWebsite] = useState("");
  const [town, setTown] = useState("");
  // Brands and professional services sell beyond one country, so worldwide is the default.
  const [market, setMarket] = useState<MarketCode>("WW");
  const [category, setCategory] = useState("");
  const [summary, setSummary] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [unique, setUnique] = useState("");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [ownDraft, setOwnDraft] = useState("");
  const [engine, setEngine] = useState<FreeEngine>("gemini");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** Set when a spending cap stopped the check, so the note can link to the email. */
  const [capEmail, setCapEmail] = useState<string | null>(null);

  const local = kind === "local";
  const where = local ? town.trim() || "your town" : MARKETS[market];
  const ticked = questions.filter((q) => q.ticked);
  const ownCount = questions.filter((q) => q.own).length;

  async function draft(withUnique: boolean): Promise<Draft | null> {
    const res = await fetch("/api/check/draft", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind,
        name: name.trim(),
        website: website.trim() || null,
        town: local ? town.trim() : null,
        market: local ? "GB" : market,
        category: withUnique ? category.trim() || null : null,
        unique: withUnique ? unique.trim() || null : null,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setCapEmail(json.contactEmail ?? null);
      throw new Error(json.error ?? "Something went wrong. Please try again.");
    }
    return json as Draft;
  }

  async function toUnique(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(website.trim() ? "Reading your website…" : "Thinking about your customers…");
    try {
      const d = await draft(false);
      if (!d) return;
      setCategory(d.category);
      setSummary(d.summary);
      setSuggestions(d.uniqueSuggestions);
      setStep("unique");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  }

  async function toQuestions(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy("Writing the questions your customers ask…");
    try {
      const d = await draft(true);
      if (!d) return;
      const own = questions.filter((q) => q.own);
      setQuestions([
        ...d.questions.slice(0, MAX_QUESTIONS).map((text, i) => ({ text, own: false, ticked: i < MAX_QUESTIONS - own.length })),
        ...own,
      ]);
      setStep("questions");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  }

  function addSuggestion(s: string) {
    setUnique((u) => (u.trim() ? `${u.trim().replace(/[,.]$/, "")}, ${s}` : s));
    setSuggestions((list) => list.filter((x) => x !== s));
  }

  function toggle(i: number) {
    setQuestions((qs) => qs.map((q, j) => (j === i ? { ...q, ticked: !q.ticked } : q)));
  }

  function addOwn(e: React.FormEvent) {
    e.preventDefault();
    const text = ownDraft.trim();
    if (text.length < 8 || ownCount >= MAX_OWN_QUESTIONS) return;
    setQuestions((qs) => {
      // Make room if all ten are ticked: untick one of our broad questions. Drafts put the broad
      // ones first and the ones about your strengths last, and those are worth keeping.
      let next = [...qs, { text, own: true, ticked: true }];
      if (next.filter((q) => q.ticked).length > MAX_QUESTIONS) {
        const ours = next.map((q, i) => ({ q, i })).filter(({ q }) => q.ticked && !q.own);
        const broad = ours.filter(({ i }) => i < 6);
        const last = (broad.length ? broad : ours).pop();
        if (last) next = next.map((q, i) => (i === last.i ? { ...q, ticked: false } : q));
      }
      return next;
    });
    setOwnDraft("");
  }

  async function run() {
    setError(null);
    if (ticked.length === 0 || ticked.every((q) => q.own)) {
      setError("Keep at least one of our questions ticked.");
      return;
    }
    if (ticked.length > MAX_QUESTIONS) {
      setError(`The free check asks up to ${MAX_QUESTIONS} questions. Untick ${ticked.length - MAX_QUESTIONS}.`);
      return;
    }
    setBusy("Starting your check…");
    const token =
      (formRef.current?.querySelector('input[name="cf-turnstile-response"]') as HTMLInputElement | null)?.value ?? undefined;
    try {
      const res = await fetch("/api/check/general", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          name: name.trim(),
          website: website.trim() || null,
          town: local ? town.trim() : null,
          market: local ? "GB" : market,
          category: category.trim(),
          unique: unique.trim() || null,
          questions: ticked.map((q) => ({ text: q.text, own: q.own })),
          engine,
          turnstileToken: token,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setCapEmail(json.contactEmail ?? null);
        throw new Error(json.error ?? "Something went wrong.");
      }
      router.push(`/results/${json.runId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setBusy(null);
    }
  }

  const back = (to: Step) => (
    <button type="button" onClick={() => { setError(null); setStep(to); }} className="label min-h-11 px-1 text-lg underline decoration-2 underline-offset-4">
      Back
    </button>
  );

  return (
    <div ref={formRef}>
      {turnstileSiteKey && <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer />}

      {step === "kind" && (
        <>
          <h1 className="text-[2.8rem] sm:text-[5.5rem]">
            First up. <span className="text-[var(--orange-deep)]">What are you?</span>
          </h1>
          <p className="mt-6 max-w-2xl text-2xl font-bold leading-snug">
            We&apos;ll ask an AI assistant ten questions your customers ask, and show you whether it names you.
          </p>
          <ul className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-y-9">
            {verticals.map((v) => (
              <li key={v.slug}>
                <button
                  type="button"
                  onClick={() => { setKind(v.slug); setStep("details"); }}
                  className="bubble group flex w-full items-center justify-between gap-4 p-8 text-left transition-transform hover:-translate-y-1"
                  style={{ background: v.color }}
                >
                  <span className="min-w-0">
                    <span className="big block text-[1.7rem] sm:text-5xl">{v.label}</span>
                    <span className="mt-2 block text-lg font-semibold">{v.who.slice(0, 4).join(", ")} and more</span>
                  </span>
                  <span aria-hidden className="big shrink-0 text-4xl sm:text-6xl">→</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {step === "details" && kind && (
        <form onSubmit={toUnique}>
          <h1 className="text-[2.4rem] sm:text-[4.5rem]">
            Who <span className="text-[var(--orange-deep)]">are you?</span>
          </h1>
          <p className="mt-5 max-w-2xl text-xl font-semibold leading-snug">
            Give us your website and we&apos;ll read it, so the questions fit your business, not a template.
          </p>
          <div className="mt-10 grid max-w-3xl gap-6">
            <Field label="Business name" id="name">
              <input id="name" required minLength={2} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} className={inputCls} placeholder={local ? "e.g. Copper Pot Café" : "e.g. Brightside Software"} autoComplete="organization" />
            </Field>
            <Field label="Website" id="website" hint="Optional, but the questions are much better with it">
              <input id="website" type="text" inputMode="url" maxLength={300} value={website} onChange={(e) => setWebsite(e.target.value)} className={inputCls} placeholder="yourbusiness.co.uk" autoComplete="url" />
            </Field>
            {local ? (
              <Field label="Town or village" id="town" hint="We ask as someone nearby would">
                <input id="town" required minLength={2} maxLength={80} value={town} onChange={(e) => setTown(e.target.value)} className={inputCls} placeholder="e.g. Olney" />
              </Field>
            ) : (
              <Field label="Where are your customers?" id="market" hint="Worldwide asks with no country set. Or pick one country; more countries come with the full report.">
                <select id="market" value={market} onChange={(e) => setMarket(e.target.value as MarketCode)} className={inputCls}>
                  {MARKET_CODES.map((m) => (
                    <option key={m} value={m}>
                      {m === "WW" ? "Worldwide" : MARKETS[m].replace(/^the /, "The ")}
                    </option>
                  ))}
                </select>
              </Field>
            )}
          </div>
          <div className="mt-10 flex flex-wrap items-center gap-6">
            <button type="submit" disabled={Boolean(busy)} className={buttonCls}>
              {busy ?? "Next"}
            </button>
            {back("kind")}
          </div>
        </form>
      )}

      {step === "unique" && (
        <form onSubmit={toQuestions}>
          <h1 className="text-[2.2rem] sm:text-[4rem]">
            What&apos;s unique about you that <span className="text-[var(--orange-deep)]">people would search for?</span>
          </h1>
          <p className="mt-5 max-w-2xl text-xl font-semibold leading-snug">
            The thing a customer might ask an assistant for, where you should be the answer. A big room for groups, same-day
            call-outs, built for multi-site teams.
          </p>
          {summary && (
            <p className="mt-6 max-w-2xl rounded-2xl bg-[var(--sky-soft)] p-5 text-lg">
              <span className="label">From your website: </span>
              {summary}
            </p>
          )}
          <div className="mt-8 grid max-w-3xl gap-6">
            <Field label="What you are, in your customers' words" id="category">
              <input id="category" required minLength={2} maxLength={120} value={category} onChange={(e) => setCategory(e.target.value)} className={inputCls} placeholder={local ? "e.g. coffee shop" : "e.g. project management software"} />
            </Field>
            <Field label="What's unique about you" id="unique" hint="Optional. Separate things with commas.">
              <textarea id="unique" rows={3} maxLength={600} value={unique} onChange={(e) => setUnique(e.target.value)} className={inputCls} placeholder="e.g. big upstairs room for groups, dog friendly" />
            </Field>
            {suggestions.length > 0 && (
              <div>
                <p className="label text-lg">Spotted on your website. Tap to add:</p>
                <ul className="mt-3 flex flex-wrap gap-3">
                  {suggestions.map((s) => (
                    <li key={s}>
                      <button type="button" onClick={() => addSuggestion(s)} className="min-h-11 rounded-full border-[3px] border-[var(--ink)] bg-white px-4 py-2 text-lg font-bold hover:bg-[var(--butter)]">
                        + {s}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <div className="mt-10 flex flex-wrap items-center gap-6">
            <button type="submit" disabled={Boolean(busy)} className={buttonCls}>
              {busy ?? "Next"}
            </button>
            {back("details")}
          </div>
        </form>
      )}

      {step === "questions" && (
        <div>
          <h1 className="text-[2.2rem] sm:text-[4rem]">
            The questions <span className="text-[var(--orange-deep)]">we&apos;ll ask</span>
          </h1>
          <p className="mt-5 max-w-2xl text-xl font-semibold leading-snug">
            Asked as a customer {market === "WW" && !local ? "anywhere" : `in ${where}`} would ask them, without ever saying
            your name. Untick any that don&apos;t fit.
          </p>
          <p className="label mt-8 text-lg" aria-live="polite">
            {ticked.length} of {MAX_QUESTIONS} ticked
          </p>
          <ul className="mt-3 grid max-w-3xl gap-3">
            {questions.map((q, i) => (
              <li key={`${q.text}-${i}`}>
                <label className={`flex min-h-14 cursor-pointer items-start gap-4 rounded-2xl border-[3px] border-[var(--ink)] p-4 text-lg ${q.ticked ? "bg-white" : "bg-[var(--muted)] text-[var(--muted-foreground)]"}`}>
                  <input type="checkbox" checked={q.ticked} onChange={() => toggle(i)} className="mt-1 size-5 shrink-0 accent-[var(--ink)]" />
                  <span className="min-w-0">
                    {q.text}
                    {q.own && <span className="ml-2 whitespace-nowrap text-base font-bold text-[var(--orange-deep)]">yours, not in the score</span>}
                  </span>
                </label>
              </li>
            ))}
          </ul>

          {ownCount < MAX_OWN_QUESTIONS && (
            <form onSubmit={addOwn} className="mt-6 flex max-w-3xl flex-wrap items-end gap-3">
              <div className="min-w-0 flex-1">
                <Field label="Add a question of your own" id="own" hint={`Up to ${MAX_OWN_QUESTIONS}. We show the answer but keep it out of your score, so the score stays fair.`}>
                  <input id="own" minLength={8} maxLength={200} value={ownDraft} onChange={(e) => setOwnDraft(e.target.value)} className={inputCls} placeholder={`e.g. Where's good for a birthday brunch near ${where}?`} />
                </Field>
              </div>
              <button type="submit" className="label min-h-12 rounded-full border-[3px] border-[var(--ink)] px-5 text-lg hover:bg-[var(--butter)]">
                Add
              </button>
            </form>
          )}

          <fieldset className="mt-12 max-w-3xl">
            <legend className="big text-2xl sm:text-3xl">Which assistant?</legend>
            <p className="mt-2 text-lg">The free check asks one. The full report asks all five.</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {ENGINES.map((e) => (
                <label key={e.id} className={`flex min-h-14 cursor-pointer items-start gap-3 rounded-2xl border-[3px] border-[var(--ink)] p-4 ${engine === e.id ? "bg-[var(--peach)]" : "bg-white"}`}>
                  <input type="radio" name="engine" value={e.id} checked={engine === e.id} onChange={() => setEngine(e.id)} className="mt-1 size-5 accent-[var(--ink)]" />
                  <span>
                    <span className="label block text-xl">{e.label}</span>
                    <span className="block text-base">{e.note}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          {turnstileSiteKey && <div className="cf-turnstile mt-8" data-sitekey={turnstileSiteKey} />}
          <div className="mt-10 flex flex-wrap items-center gap-6">
            <button type="button" onClick={run} disabled={Boolean(busy)} className={buttonCls}>
              {busy ?? "Run my free check"}
            </button>
            {back("unique")}
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-6 max-w-3xl rounded-2xl border-[3px] border-[var(--danger)] bg-white p-4 text-lg font-semibold text-[var(--danger)]">
          {capEmail && error.includes(capEmail) ? (
            <>
              {error.slice(0, error.indexOf(capEmail))}
              <a href={`mailto:${capEmail}`} className="underline decoration-2 underline-offset-4">
                {capEmail}
              </a>
              {error.slice(error.indexOf(capEmail) + capEmail.length)}
            </>
          ) : (
            error
          )}
        </p>
      )}
    </div>
  );
}

const inputCls =
  "mt-2 min-h-12 w-full rounded-2xl border-[3px] border-[var(--ink)] bg-white px-4 py-3 text-lg focus:outline-none focus:ring-4 focus:ring-[var(--sky)]";
const buttonCls =
  "bubble label inline-flex min-h-14 items-center bg-[var(--orange)] px-7 text-xl text-[var(--ink)] transition-transform hover:-translate-y-1 disabled:opacity-70";

function Field({ label, id, hint, children }: { label: string; id: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="label block text-lg">
        {label}
      </label>
      {hint && <p className="text-base text-[var(--muted-foreground)]">{hint}</p>}
      {children}
    </div>
  );
}
