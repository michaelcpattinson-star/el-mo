# Test Report

## Summary
- **Date:** 6 December 2026
- **Scope:** Whole app on branch `phase-3-launch`: free check, audit report, admin panel, client dashboard, monthly reports, Stripe, retention and erasure, legal pages. Live AI and Google APIs were not called (no keys yet); engines are tested against recorded responses.
- **Verdict:** PASS WITH ISSUES
- **Open:** Critical 0 | High 0 | Medium 3 | Low 5
- **Fixed during QA:** High 1 | Medium 3

## Test Results by Layer

### Unit Tests
- **Pass:** 102 / 102 (Vitest)
- **New tests written:** citation URL cleaning, empty `.env` values
- **Findings:** Medium (fixed) `ADMIN_EMAIL=` and other empty values copied from `.env.example` failed validation and stopped the app starting — `lib/env.ts`

### Integration Tests
- **Pass:** 3 / 3 on `main` in CI (real Supabase). This branch adds 2 more (rate limit, purge and erase through the SQL functions), which run in CI on the PR.
- **SQL tests:** RLS isolation and retention/erasure pass on Postgres 17 (locally and in CI).
- **Covered:** full mock free check end to end, monthly report drafting, paying lead → client, rate limiting, purge and erasure.
- **Not covered:** live OpenAI, Gemini, Perplexity, Anthropic, Google Places, Resend and Stripe calls. These need keys and are the first job of the soft launch (T3.5).

### E2E Tests (Playwright, desktop and Pixel 7)
- **Pass:** 42 / 42
- Prospect: landing → "Is this you?" → progress → results → email gate → report and fixes ✔
- Prospect: manual entry when not on Google, validation errors, unknown results ✔
- Signed-out visitors to `/app` and `/admin` sent to sign-in ✔
- Legal pages linked from every public page ✔, not-found page ✔, security headers ✔
- Small phone (360px): no sideways scroll, 44px tap targets ✔
- **Not covered by browser tests:** signed-in admin and client pages (need a test Supabase login). Their data code is covered by integration tests; layouts were reviewed by hand.

### Security Review
- **Authorization:** RLS on every table; clients see only their own business, runs, answers, fixes and *sent* monthly reports; free checks and leads are admin-only. Every admin server action calls `requireAdmin()` (10 of 10). Retention functions can't be called by signed-in users (tested). ✔
- **Auth:** magic link with `shouldCreateUser: false`; doesn't reveal whether an account exists; `next` redirects limited to `/app` and `/admin`. ✔
- **Public endpoints:** results and PDF only for free-check runs, by unguessable id; free checks need Turnstile and are capped per IP and per day of spend. ✔
- **High (fixed):** `/api/places/search` had no limit, so anyone could run up the Google Places bill. Now capped at 20 lookups per IP per day; over the limit the visitor falls back to typing their details. Also set a daily quota on the Places API key in Google Cloud.
- **Medium (fixed):** citation links from AI answers were shown as links without checking the scheme. Now only `http`/`https` links are kept (React 19 also blocks `javascript:` links).
- **Medium (fixed):** no security headers. Added `nosniff`, `X-Frame-Options: DENY`, HSTS, referrer and permissions policies; removed `X-Powered-By`.
- **XSS:** no `dangerouslySetInnerHTML`; all email HTML is escaped; the admin email preview is a sandboxed iframe. ✔
- **Secrets:** none in the repo; only `.env.example` is tracked. ✔
- **Stripe webhook:** signature checked; each Stripe event processed once (event id used as the job id). ✔
- **Error tracking:** Sentry set to collect no user info, cookies, headers, bodies or query strings. ✔
- **Dependencies:** `pnpm audit --prod` shows 4 moderate advisories in `glob`/`minimatch`, pulled in by Inngest's OpenTelemetry → `gaxios` → `rimraf`. They don't handle user input. Low.

### Performance
- Biggest browser chunk is the Next.js runtime, about 95 KB gzipped; 964 KB of JS chunks in total before compression.
- Results poll every few seconds and stop when the run finishes or returns 404.
- Indexed lookups: runs by business and date, runs by type and date, answers by run, mentions by answer, check requests and API hits by IP and date.
- Low: the PDF is rendered on every download, with no cache. Fine at launch volume.
- Low: the weekly cron checks clients one at a time. Fine below about 100 clients.

### Accessibility (axe-core, WCAG 2.1 A and AA)
- 0 violations on `/`, `/login`, `/privacy`, `/terms`, the not-found page and the results page, on desktop and mobile.
- The trend chart has a text summary for screen readers and a table view; status messages use `role="status"` or `role="alert"`; loading skeletons respect reduced motion.
- Low: signed-in pages weren't scanned automatically (see E2E).

## Issue Tracker

| # | Severity | Layer | Description | File | Status |
|---|----------|-------|-------------|------|--------|
| 1 | High | Security | Places lookup had no per-IP limit, so the Google bill could be run up | app/api/places/search/route.ts | Fixed |
| 2 | Medium | Security | Citation URLs not checked for scheme before being shown as links | lib/engines/types.ts | Fixed |
| 3 | Medium | Security | No security headers | next.config.ts | Fixed |
| 4 | Medium | Config | Empty values in `.env` stopped the app starting | lib/env.ts | Fixed |
| 5 | Medium | Legal | Privacy notice and terms are a template: they need company details and a solicitor's review. The marketing unsubscribe flow isn't built, so don't send marketing emails yet. | app/(public)/privacy, terms | Open |
| 6 | Medium | Integration | Live AI and Google APIs never called; response shapes only checked against recorded examples | lib/engines/* | Open (T3.5) |
| 7 | Medium | Security | The report email can go to any address typed in (capped at 3 per clinic per day, behind Turnstile). Watch for abuse and add an email confirmation step if it happens. | app/api/check/[runId]/report/route.ts | Open |
| 8 | Low | Dependencies | 4 moderate advisories in glob/minimatch via Inngest | pnpm-lock.yaml | Open (upstream) |
| 9 | Low | Performance | PDF rendered on every download | app/report/[runId]/pdf/route.ts | Open |
| 10 | Low | Ops | Sentry source maps not uploaded, so stack traces are minified | next.config.ts | Open |
| 11 | Low | Test coverage | Signed-in admin and client pages have no browser tests | tests/e2e | Open |
| 12 | Low | Analytics | "Admin time per client" from the spec isn't tracked | — | Open |

## Recommendations
1. Before launch: fill in the company details, get the privacy notice and terms reviewed, register with the ICO, and set a daily quota on the Google Places key.
2. Soft launch (T3.5): run 20 real checks with live keys and compare the stored answers with what each assistant shows in its app; fix any parser problems.
3. After launch: add a test Supabase user so admin and client pages get browser and accessibility tests; turn on Sentry source maps once the Sentry project exists.

## QA Log
- **2026-12-06:** First full QA pass before launch. Fixed 1 High and 3 Medium issues on `phase-3-launch`. No Critical or High issues left open.
