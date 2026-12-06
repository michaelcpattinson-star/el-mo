# Architecture

## System Overview
One TypeScript web app (Next.js) serves the public free check, the client dashboard and the admin panel. Postgres (Supabase, London region) stores businesses, prompts, runs and AI answers, and also handles magic-link login. A background job runner (Inngest) fans out prompt runs to three AI engines (OpenAI with web search, Gemini with Google Search grounding, Perplexity Sonar), retries failures and runs the weekly schedule. A small, cheap model (Claude Haiku) reads each answer and pulls out which businesses were named. Google Places confirms the business, Resend sends email, and Stripe handles payment. Everything is managed services, so one person can run it with no servers.

## Tech Stack

### App framework (frontend and backend)
**Choice:** Next.js (App Router) with TypeScript, Tailwind CSS and shadcn/ui
**Rationale:** One codebase for the landing page, the check flow, the dashboard, admin and API routes. Server components keep API keys server-side. It is the best-documented stack for AI-assisted coding, which matters for a one-person team.
**Considered:** Remix (smaller ecosystem), Django or Rails (great for admin, but two languages once we need a polished, interactive frontend), a no-code tool such as Bubble (fast for the check page but painful for scheduled runs and data analysis).
**Reversibility:** Hard. This is the main foundation.

### Database and auth
**Choice:** Supabase (Postgres plus Auth), London region (eu-west-2)
**Rationale:** Real Postgres for reporting queries (mention rate over time), magic-link email login built in, row-level security to keep each client's data apart, and UK data residency, which helps with GDPR.
**Considered:** Neon plus Auth.js (more pieces to wire), Firebase (NoSQL makes trend queries awkward), PlanetScale (MySQL, no built-in auth).
**Reversibility:** Medium. It is standard Postgres, so the data moves easily. Auth would need re-wiring.

### Background jobs and scheduling
**Choice:** Inngest
**Rationale:** A check is 30 AI calls, and a weekly client run is 75. They must run in parallel, retry on failure, respect rate limits and survive serverless timeouts. Inngest gives fan-out, per-step retries, concurrency limits and cron in plain TypeScript, with a free tier that covers MVP volume.
**Considered:** Vercel Cron plus a queue table (we'd build retries and fan-out ourselves), Trigger.dev (also good, a near tie), BullMQ with Redis (needs a server running all the time).
**Reversibility:** Easy to medium. Jobs are ordinary functions.

### AI engines being measured
**Choice:**
- **ChatGPT:** OpenAI Responses API with the `web_search` tool and user location set to the business's town (about $10 per 1,000 searches plus tokens)
- **Gemini:** Gemini API with Grounding with Google Search (5,000 free grounded requests a month, then about $14 per 1,000)
- **Perplexity:** Sonar API (search-grounded by default)

**Rationale:** These are the three engines in the spec, and all have official APIs with live web search, which is closest to what a patient sees in the app. Using official APIs avoids scraping consumer apps, which breaks their terms of service.
**Considered:** Scraping chatgpt.com and similar sites (against terms, fragile), third-party "LLM SERP" data APIs (useful later for Google AI Overviews, but extra cost and another dependency for MVP).
**Reversibility:** Easy. Each engine sits behind one adapter interface.

### Answer analysis
**Choice:** Claude Haiku 5.5 with structured JSON output
**Rationale:** For each answer we need: was the target business mentioned, at what position, and which other businesses were named. Plain string matching misses "Smile Dental" vs "Smile Dental Care Harrogate", so a cheap model returns a list of named businesses, then a deterministic fuzzy matcher (name plus town or domain) decides whether one is our client. Splitting it this way keeps scoring reproducible and testable.
**Considered:** Regex or fuzzy matching only (misses variants and can't pull out competitor names reliably), using the same engine that produced the answer (mixes "measurement" and "judgement" and costs more).
**Reversibility:** Easy.

### Supporting services
| Need | Choice | Why |
|---|---|---|
| Business lookup | Google Places API (New), Text Search | Confirms the exact business, gets place ID, website, rating and review count for the audit |
| Email | Resend + React Email | Simple API, good deliverability, same components for the email and the web report |
| PDF report | @react-pdf/renderer | Generates the PDF from the same data as the web report, with no headless browser needed |
| Payments | Stripe (Payment Links + webhook) | Matches the spec: no custom checkout in MVP |
| Bot protection | Cloudflare Turnstile | Free, privacy-friendly captcha, no Google cookies |
| Analytics | PostHog (EU cloud) | Product events from the spec, EU-hosted |
| Errors | Sentry | Catch failed runs and engine errors |
| Charts | Recharts | Simple line and bar charts on the dashboard |

### Hosting
**Choice:** Vercel (app) + Supabase (database) + Inngest Cloud (jobs)
**Rationale:** Push to deploy, preview URLs per branch, no servers. Expected cost under £50 a month until about 30 clients, excluding AI calls.
**Considered:** Railway or Fly.io (more control, more ops), AWS (far too much setup for a one-person MVP).
**Reversibility:** Medium.

## System Architecture

### Component Diagram
```
                 ┌─────────────────────────── Next.js on Vercel ───────────────────────────┐
 Prospect ──────▶│ Public: / , /check, /results/:id     Client: /app/*     Admin: /admin/* │
                 │            │                               ▲                 ▲           │
                 │   API routes / server actions ─────────────┴─────────────────┘           │
                 └────────────┬───────────────────────────────┬─────────────────────────────┘
                              │ events                        │ SQL (RLS)
                              ▼                               ▼
                     ┌──────────────────┐            ┌──────────────────┐
                     │  Inngest jobs     │──────────▶│ Supabase Postgres │
                     │  check.run        │  writes   │ + Auth (London)   │
                     │  client.weekly    │           └──────────────────┘
                     │  report.monthly   │
                     └──┬────┬────┬────┬─┘
                        │    │    │    │
             ┌──────────┘    │    │    └───────────────┐
             ▼               ▼    ▼                    ▼
     Engine adapters:  OpenAI  Gemini  Perplexity   Analysis: Claude Haiku
     (web search on)                                 + fuzzy matcher
             Other: Google Places · Resend · Stripe webhook · Turnstile · PostHog
```

### Data Flow

**Free check (F1, F2)**
1. Prospect submits the form. Turnstile is verified and IP rate limit checked.
2. Server looks up the business on Google Places and the prospect confirms it.
3. Server creates `business` (if new) and `run` (type `free_check`), or returns a cached run under 7 days old. Then it sends the `check.requested` event.
4. Inngest fans out 10 prompts × 3 engines = 30 steps, at most 10 at once per engine. Each step calls the engine adapter, saves the raw answer and citations, then runs analysis and saves mentions.
5. The results page polls (or streams) run status and shows the partial results as they arrive. Once all steps are done or have failed, the score is computed and saved.
6. Email capture creates a `lead`, triggers the site and profile audit checks, renders the report, and emails a link and PDF.

**Weekly tracking (F3)**: Inngest cron on Monday at 03:00 UK time creates one `run` per active client, then follows the same fan-out with 25 prompts (more on higher plans). It saves a `score_snapshot` per engine.

**Billing (F6)**: Stripe `checkout.session.completed` webhook (signature verified) creates or updates the `client`, then sends the magic-link invite. `customer.subscription.deleted` sets the client inactive.

### Data Model
```
business      id, name, place_id, address, town, postcode, lat, lng, website, phone,
              vertical, google_rating, review_count, created_at
lead          id, business_id, email, marketing_consent, consent_at, source, status,
              created_at
client        id, business_id, plan, status(active|paused|cancelled),
              stripe_customer_id, started_at
client_user   id, client_id, auth_user_id, email
competitor    id, client_id, name, website, place_id
prompt        id, client_id (null = vertical template), vertical, template_text,
              rendered_text, active
run           id, business_id, type(free_check|baseline|weekly), status, started_at,
              finished_at, api_cost_pence
answer        id, run_id, prompt_id, engine(openai|gemini|perplexity), model_version,
              raw_text, citations jsonb, status(ok|error|refused), error, cost_pence,
              created_at
mention       id, answer_id, entity_name, matched_business_id (nullable),
              is_target bool, position int
score_snapshot id, run_id, engine (nullable = overall), mention_rate, score
audit         id, business_id, run_id, checks jsonb, fixes jsonb (ranked), created_at
fix_log       id, client_id, template_key, title, notes, done_at, created_by
```
The audit is stored as JSON because the list of checks will change often in early versions.

## API Design
Server actions and route handlers, all validated with Zod:
- `POST /api/check`: body `{placeId | manual business, serviceType, turnstileToken}` → `{runId}`
- `GET /api/check/:runId`: run status, per-engine progress, score, competitors (public, unguessable ID)
- `POST /api/check/:runId/report`: body `{email, consent}` → creates the lead, queues the report
- `GET /app/...`: server-rendered pages for the client, scoped by RLS
- Admin server actions: `convertLeadToClient`, `updatePrompts`, `updateCompetitors`, `startBaseline`, `addFix`, `previewMonthlyReport`, `sendMonthlyReport`
- `POST /api/webhooks/stripe` and `/api/inngest` (signed)

Engine adapter contract (one file per engine):
```ts
interface EngineAdapter {
  id: 'openai' | 'gemini' | 'perplexity';
  ask(prompt: string, loc: { town: string; country: 'GB' }): Promise<{
    text: string; citations: { url: string; title?: string }[];
    model: string; costPence: number;
  }>;
}
```

## AI Integration
- **Prompt library:** 10 free-check templates and 25 tracking templates for dental and aesthetics, e.g. "Who is the best private dentist in {town}?", "Where can I get Invisalign near {town}?", "Recommend a clinic for lip filler in {town} with good reviews". They are stored in the database so they can be tuned without a deploy.
- **Location:** OpenAI `user_location` set to the town and GB; the town is named explicitly in every prompt for Gemini and Perplexity.
- **Neutral asking:** no system prompt that mentions the client; prompts are written the way a patient would type them.
- **Analysis:** Claude Haiku is given the answer and returns `{businesses: [{name, position, url?}]}`. A deterministic matcher compares those names with the client and its competitors (normalised name, town and domain, with a Jaro-Winkler threshold).
- **Score:** for each answer, 1.0 if the client is named first, 0.7 if second or third, 0.4 if named lower down, 0 if absent. Score = mean × 100. Mention rate = share of answers that name the client. Kept in one pure function with unit tests.
- **Cost (estimate):** about 1p to 3p per answer including analysis. Free check (30 answers) is roughly 30p to 90p. A client on weekly tracking (25 prompts × 3 engines × about 4.3 weeks, around 320 answers) is roughly £3 to £10 a month. A hard budget cap per run is enforced in code.
- **Variance:** answers are not deterministic. The UI always says results are sampled, and model version changes are recorded on each answer.

## Infrastructure & Deployment
- **Environments:** local (Supabase CLI + Inngest dev server), preview (one per branch on Vercel), production.
- **CI:** GitHub Actions running typecheck, lint, unit tests (Vitest) and Playwright end-to-end tests against a preview, with engines mocked.
- **Migrations:** Supabase SQL migrations in the repo.
- **Monitoring:** Sentry for errors; an Inngest dashboard for failed runs; daily email to Michael with API spend and failed runs.

## Security Considerations
- All API keys stay server-side in Vercel env vars, never in the browser.
- Row-level security: a client user can read only rows linked to their `client_id`. Admin is checked by a role claim, and admin routes are also protected in `proxy.ts` (Next.js 16 name for middleware).
- Public results use unguessable UUIDs and show no personal data.
- Turnstile, IP rate limits and a per-day global spend cap protect the free check from cost abuse.
- Stripe and Inngest webhooks verify signatures.
- **GDPR:** UK data residency, explicit marketing consent with a timestamp, a privacy notice, deletion on request, and an ICO registration before launch. Business data from Google Places is cached only in line with Google's terms.
- No storage of health data: we hold data about businesses, not patients.

## Engineering Standards
### Project Structure
```
/app                 Next.js routes: (public), app/, admin/, api/
/components          UI (shadcn/ui based)
/lib
  /engines           openai.ts, gemini.ts, perplexity.ts, types.ts
  /analysis          extract.ts (Haiku), match.ts (fuzzy), score.ts
  /audit             gbp.ts, schema.ts, faq.ts, nap.ts, rank-fixes.ts
  /db                supabase clients, typed queries
  /email             React Email templates
  /pdf               report document
/inngest             functions: check-run.ts, weekly-run.ts, monthly-report.ts
/supabase            migrations, seed (prompt templates)
/tests               unit/, e2e/, fixtures/ (recorded engine answers)
/docs                VISION, SPEC, ARCHITECTURE, TASKS, TEST_REPORT
```
### Conventions
- TypeScript strict mode, Zod at every boundary, no `any`.
- Files in kebab-case; React components in PascalCase.
- Errors: adapters throw a typed `EngineError` (rate limit, refused, timeout). Jobs catch it and save `answer.status = error`. A failed answer never counts as "not mentioned".
- Logs: structured JSON with `runId` and `engine` on every line.
- Tests: scoring, matching and audit rules have unit tests; engine calls use recorded fixtures, never live APIs in CI.

### Environment Setup
`pnpm i` → `supabase start` → `cp .env.example .env.local` (add keys) → `pnpm dev` + `npx inngest-cli dev`. Target: running locally in under 5 minutes, with a `MOCK_ENGINES=1` mode that needs no AI keys.

## Technical Debt & Future Considerations
- Google AI Overviews and AI Mode need a SERP data API (add when a client asks for it).
- Claude and Copilot engines (adapter interface already supports them).
- Multi-location clients and multiple users per client.
- Admin built with simple forms; consider a proper back-office when there are more than 30 clients.
- The directory name, address and phone consistency check uses 5 hand-picked UK directories; replace with a citation data API later.

## Architecture Decision Records
- **2026-12-06:** Initial architecture. Next.js + Supabase (London) + Inngest on Vercel. Official engine APIs with web search, not scraping. Claude Haiku for name extraction with deterministic matching and scoring. Stripe Payment Links only.

### Sources
- Web search API pricing (OpenAI, Gemini, Oct 2026): https://nesyona.com/articles/ai-web-search-tool-prices-per-1000-calls-2026
- Perplexity API pricing: https://docs.perplexity.ai/getting-started/pricing
