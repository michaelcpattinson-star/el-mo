# Project Tasks

## Status Summary
- **Total tasks:** 51
- **Completed:** 9 (Phase 0)
- **In progress:** 0
- **Blocked:** 4 items (decisions and accounts, see below)
- **Remaining effort:** about 85 hours (Phase 0 done)
- **Last updated:** 2026-12-06

Task IDs (T0.1 and so on) are used in "Depends on". Each task links to a SPEC.md feature.

## Phase 0: Foundation
- [x] **T0.1** Create repo; scaffold Next.js (App Router, TS strict), Tailwind, shadcn/ui, pnpm, ESLint, Prettier `[effort: M]` `[feature: setup]`
  - Depends on: repo location decision (Blocked list)
- [x] **T0.2** Set up Supabase locally (CLI) and SQL migrations for every table in ARCHITECTURE.md's data model `[effort: M]` `[feature: setup]`
  - Depends on: T0.1
- [x] **T0.3** Row-level security policies (client users see own `client_id` only; admin role sees all) + tests `[effort: M]` `[feature: setup/security]`
  - Depends on: T0.2
- [x] **T0.4** Typed env config with Zod and `.env.example`; `MOCK_ENGINES=1` switch `[effort: S]` `[feature: setup]`
  - Depends on: T0.1
- [x] **T0.5** Inngest set-up: client, `/api/inngest` route, local dev server, hello-world function `[effort: S]` `[feature: setup]`
  - Depends on: T0.1
- [x] **T0.6** Vitest + Playwright set-up with one passing test each `[effort: M]` `[feature: setup]`
  - Depends on: T0.1
- [x] **T0.7** GitHub Actions CI: typecheck, lint, unit tests, e2e on mocked engines `[effort: M]` `[feature: setup]`
  - Depends on: T0.6
- [x] **T0.8** Base layout, design tokens, public / client / admin route groups `[effort: M]` `[feature: setup]`
  - Depends on: T0.1
- [x] **T0.9** Seed the dental and aesthetics prompt library (10 free-check, 25 tracking templates) `[effort: M]` `[feature: F1, F3]`
  - Depends on: T0.2
  - Notes: Michael to review the wording, as these are the prompts patients would really type

## Phase 1: Core MVP

### Engines and analysis (shared by F1, F3)
- [x] **T1.1** `EngineAdapter` interface, `EngineError` types, mock adapter with recorded fixtures `[effort: M]` `[feature: F1]`
  - Depends on: T0.4
- [x] **T1.2** OpenAI adapter (Responses API, `web_search`, GB user location, citations, cost) `[effort: M]` `[feature: F1]`
  - Depends on: T1.1
- [x] **T1.3** Gemini adapter (Google Search grounding, citations, cost) `[effort: M]` `[feature: F1]`
  - Depends on: T1.1
- [x] **T1.4** Perplexity Sonar adapter (citations, cost) `[effort: M]` `[feature: F1]`
  - Depends on: T1.1
- [x] **T1.5** Answer extraction with Claude Haiku (structured JSON: businesses named and position) `[effort: M]` `[feature: F1]`
  - Depends on: T1.1
- [x] **T1.6** Fuzzy matcher (normalised name, town, domain; Jaro-Winkler) with unit tests for tricky names like "Smile Dental" `[effort: M]` `[feature: F1]`
  - Acceptance criteria: detects mentions using fuzzy name matching plus domain
- [x] **T1.7** Score and mention-rate function (position-weighted) with unit tests; errors never count as "not mentioned" `[effort: S]` `[feature: F1, F3]`
- [x] **T1.8** Inngest `run.execute` function: fan out prompts × engines, concurrency 10 per engine, retries, save answers and mentions, finalise score, budget cap per run `[effort: L]` `[feature: F1, F3]`
  - Depends on: T0.5, T1.2 to T1.7

### F1. Free AI Visibility Check
- [x] **T1.9** Google Places lookup server action and "Is this you?" confirm step, with manual-entry fallback `[effort: M]` `[feature: F1]`
  - Depends on: T0.8
- [x] **T1.10** Landing page and check form (name, town or postcode, service type, website), Turnstile `[effort: M]` `[feature: F1]`
  - Depends on: T1.9
- [x] **T1.11** `POST /api/check`: validation, IP rate limit (3 per day), 7-day cache lookup, create run, send event `[effort: M]` `[feature: F1]`
  - Depends on: T1.8, T1.10
- [x] **T1.12** Progress screen with polling and partial results per engine `[effort: M]` `[feature: F1]`
  - Depends on: T1.11
- [x] **T1.13** Results view: score, "mentioned in X of 30", top 3 competitors, one quoted answer, failed-engine notice `[effort: M]` `[feature: F1]`
  - Depends on: T1.12
- [x] **T1.14** Global daily spend cap for free checks, with an alert email to Michael `[effort: S]` `[feature: F1]`
  - Note: daily cap enforced (free checks refused once FREE_CHECK_DAILY_BUDGET_PENCE is spent). Alert email to Michael moved to T3.3 monitoring.
  - Depends on: T1.11

### F2. Full Audit Report
- [x] **T1.15** Email gate form with marketing consent; create lead `[effort: S]` `[feature: F2]`
  - Depends on: T1.13
- [x] **T1.16** Audit check: Google Business Profile completeness and reviews (count, rating, last 90 days vs top competitor) `[effort: M]` `[feature: F2]`
  - Depends on: T1.9
- [x] **T1.17** Audit check: website crawl for LocalBusiness/Dentist schema and FAQ content; handle blocked or missing sites `[effort: M]` `[feature: F2]`
- [~] **T1.18** Audit check: name, address and phone consistency on 5 UK directories `[effort: L]` `[feature: F2]`
  - Note: done by hand for the report until directory APIs are chosen; the audit shows it as a manual check.
  - Notes: choose directories (e.g. NHS find-a-dentist where relevant, Yell, Bing Places, Apple Maps, Facebook); may need manual lookup in MVP if not scrapable within terms
- [x] **T1.19** Fix ranking: turn audit results into the top 5 fixes with plain-English explanations `[effort: M]` `[feature: F2]`
  - Depends on: T1.16 to T1.18
- [x] **T1.20** Web report page and PDF (react-pdf) with all answers, competitor table, fixes, book-a-call link `[effort: L]` `[feature: F2]`
  - Depends on: T1.19
- [x] **T1.21** Resend set-up and report email (link and PDF attached) `[effort: M]` `[feature: F2]`
  - Depends on: T1.20

### F4. Admin Panel
- [x] **T1.22** Admin auth guard (role claim plus middleware) `[effort: S]` `[feature: F4]`
  - Depends on: T0.3
- [x] **T1.23** Leads list with score and status; lead detail `[effort: M]` `[feature: F4]`
  - Depends on: T1.22, T1.15
- [x] **T1.24** Convert lead to client; edit prompts and competitors `[effort: M]` `[feature: F4]`
  - Depends on: T1.23
- [x] **T1.25** Start baseline run; view runs and API spend per client `[effort: M]` `[feature: F4]`
  - Depends on: T1.24, T1.8
- [x] **T1.26** Fix log entry with vertical template picker `[effort: S]` `[feature: F4]`
  - Depends on: T1.24

### F3. Client Dashboard and Weekly Tracking
- [x] **T1.27** Magic-link login and client user invite `[effort: M]` `[feature: F3]`
  - Depends on: T0.3
- [x] **T1.28** Weekly cron (Monday 03:00 UK) creating a run per active client `[effort: S]` `[feature: F3]`
  - Depends on: T1.8
- [x] **T1.29** Dashboard: mention rate line chart, per-engine breakdown, competitor comparison, sampling note, model-change markers `[effort: L]` `[feature: F3]`
  - Depends on: T1.27, T1.28
- [x] **T1.30** Prompt detail page with latest full answers per engine `[effort: M]` `[feature: F3]`
  - Depends on: T1.29
- [x] **T1.31** Client fix log page `[effort: S]` `[feature: F3]`
  - Depends on: T1.26, T1.27

## Phase 2: Polish
- [x] **T2.1** Monthly email report: generate, admin preview and edit, send on the 1st `[effort: L]` `[feature: F5]`
  - Depends on: T1.29, T1.21
- [x] **T2.2** Stripe webhook: create client on payment, send invite; deactivate on cancel `[effort: M]` `[feature: F6]`
  - Depends on: T1.24, T1.27
- [x] **T2.3** Empty, loading and error states across check, dashboard and admin `[effort: M]` `[feature: F1, F3, F4]`
- [x] **T2.4** PostHog events from the SPEC analytics list `[effort: M]` `[feature: analytics]`
- [x] **T2.5** Mobile layout pass for landing, check and results (most prospects arrive on phones) `[effort: M]` `[feature: F1]`
- [x] **T2.6** Fix template library for dental and aesthetics (FAQ page, schema snippet, review request email) `[effort: M]` `[feature: F7]`

## Phase 3: Launch
- [x] **T3.1** Privacy notice, terms, cookie notice; data deletion process `[effort: M]` `[feature: legal]`
- [ ] **T3.2** Production set-up: Vercel project, Supabase London project, Inngest Cloud, domain, env vars `[effort: M]` `[feature: infra]`
  - Depends on: brand name and domain (Blocked list)
- [x] **T3.3** Sentry and daily spend/failure email to Michael `[effort: S]` `[feature: infra]`
- [x] **T3.4** Full QA run (oop-tester, 6 layers) and fix Critical/High issues `[effort: L]` `[feature: QA]`
- [ ] **T3.5** Run 20 real free checks on real UK clinics as a soft launch; tune prompts and matcher `[effort: M]` `[feature: F1]`

## Blocked / Needs Decision
- [ ] **Brand name and domain**: blocks T3.2 and landing page copy. Needs input from: Michael / CEO
- [ ] **Pricing** (£149 / £349 proposed): blocks pricing page and Stripe links (T2.2). Needs input from: Michael / CEO
- [ ] **API accounts** (OpenAI, Google Cloud for Gemini and Places, Perplexity, Anthropic, Supabase, Resend, Stripe, Cloudflare): needed by T1.2 onwards for live calls. Building can start on mocks. Needs input from: Michael
- [ ] **ICO registration** (data protection fee, about £52 a year for tier 1) before collecting leads: needed by launch. Needs input from: Michael

## Completed
- 2026-12-06: Phase 0 (T0.1 to T0.9). Repo: github.com/michaelcpattinson-star/el-mo

## Future Ideas
- Adopt shadcn/ui components when the registry is reachable (init was blocked from the build environment; plain Tailwind + tokens used for now).

## PM Log
- **2026-12-06:** Phase 3 (part) on branch phase-3-launch: privacy notice and terms (template, company details from settings), nightly data purge and admin erasure, Sentry, 07:00 daily summary, spend-cap alert (finishes T1.14). QA pass: 1 High and 3 Medium fixed, none open; see TEST_REPORT.md. T3.2 and T3.5 wait on brand, domain and API accounts.
- **2026-12-06:** Phase 2 built on branch phase-2-polish. Monthly reports are drafted at 06:00 on the 1st and sent by Michael from /admin/reports (not sent automatically). Stripe uses one Payment Link per plan (set in the Stripe dashboard) with the lead id added, so prices can change without a code change. PostHog events are server-side only, so no cookie banner is needed for them. "Admin time per client" isn't tracked yet. 97 unit and 26 end-to-end tests pass.
- **2026-12-06:** Phase 1 built on branch phase-1-free-check: free check, audit report with PDF and email, admin panel, client login and dashboard, weekly cron. 77 unit and 20 end-to-end tests pass on mocks. Database integration tests run only in CI (Supabase containers can't be pulled here). Perplexity uses the Agent API because Sonar chat completions ended in Sept 2026. T1.14 alert and T1.18 directory checks are partial (see notes).
- **2026-12-06:** Phase 0 complete. Notes: Next.js 16 uses `proxy.ts` instead of `middleware.ts` (use it for the admin guard in T1.22). Supabase CLI now writes `supabase/config.jsonc`. RLS tests run on plain Postgres in CI via an auth stub. shadcn/ui deferred.
- **2026-12-06:** First plan from SPEC.md and ARCHITECTURE.md. 51 tasks over 4 phases. Engines are built behind mocks first so work isn't blocked on API keys. Critical path: T0.1 → T0.5 → T1.1 → T1.8 → T1.11 → T1.13 (first working free check).
