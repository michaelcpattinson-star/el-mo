# Product Spec

## Overview
A done-for-you AI search visibility service for independent UK local businesses, starting with private dental and aesthetics clinics. The product has three parts: a free **AI Visibility Check** that shows an owner, in minutes, whether ChatGPT, Gemini and Perplexity recommend them or their competitors; a **full audit report** with a ranked fix list; and a **client dashboard** that tracks AI mention rate weekly while we deliver the fixes. It sits between $29 DIY trackers that diagnose but don't fix and £1,500+ a month agencies. The software exists to sell the service and make it cheap to deliver.

## User Personas
- **Sarah, practice owner (prospect).** Owns an independent dental clinic in a market town. *Motivation:* keep the diary full of private patients. *Frustration:* paid an SEO agency for two years and still can't tell if it worked; has heard "AI is changing search" but has no idea where she stands.
- **Raj, practice manager (paying client).** Runs marketing day to day. *Motivation:* show the owner that marketing spend is working. *Frustration:* no time to learn a new tool; wants a short report and a clear list of what he needs to do.
- **Michael, operator (internal).** Runs the business and delivers the fixes. *Motivation:* serve 30+ clients alone. *Frustration:* any manual step repeated per client.

## User Journeys

### Journey: Free AI Visibility Check
**Persona:** Sarah
**Goal:** Find out whether AI tools recommend her clinic.
**Entry point:** LinkedIn post, cold email, or a dental trade newsletter linking to the landing page.

| Step | User Action | System Response | Notes |
|------|------------|-----------------|-------|
| 1 | Lands on page | Headline: "Does ChatGPT recommend your clinic?" with a single form | No login |
| 2 | Enters business name, town or postcode, service type (dropdown), website (optional) | Confirms the business from a Google Places lookup ("Is this you?") | Prevents typos and wrong matches |
| 3 | Confirms | Progress screen: "Asking ChatGPT, Gemini and Perplexity 10 questions your patients ask..." | Results within 90 seconds |
| 4 | Views results | Visibility score (0 to 100), mentioned in X of 30 answers, top 3 competitors named instead, one example answer quoted | The "ouch" moment |
| 5 | Enters email for full report | Full report emailed and shown on screen, with a "Book a 15-minute call" button | Consent checkbox for marketing |

**Success state:** Sarah sees exactly which competitors AI recommends and books a call.
**Failure states:** business not found on Google (allow manual entry); an AI engine times out (show results from the engines that answered and say which failed); abuse or bots (rate limit by IP and email, add a captcha).

### Journey: Onboarding a paying client
**Persona:** Raj and Michael
**Goal:** Go from "yes" to tracking live within one working day.

| Step | User Action | System Response | Notes |
|------|------------|-----------------|-------|
| 1 | Raj pays via Stripe payment link | Stripe webhook creates a client record and sends a welcome email with a magic-link login | |
| 2 | Michael opens the admin panel | Client pre-filled from the free check; Michael edits tracked prompts (default 25 for the vertical) and competitors | |
| 3 | Michael starts the baseline | System runs all prompts on all engines, saves the baseline | |
| 4 | Raj logs in | Dashboard shows baseline score, competitors and the fix plan | |

### Journey: Monthly value check
**Persona:** Raj
**Goal:** See whether it's working and know what to do next.

| Step | User Action | System Response | Notes |
|------|------------|-----------------|-------|
| 1 | Receives monthly email | Email summary: mention rate change, fixes done, 1 to 3 actions for the client | Most clients only read the email |
| 2 | Opens dashboard | Trend chart, per-engine breakdown, competitor comparison, fix log | |
| 3 | Clicks a prompt | Sees the latest AI answers word for word | Builds trust |

## Feature Breakdown

### F1. Free AI Visibility Check
**Priority:** Must
**User story:** As Sarah, I want to see in two minutes whether AI tools recommend my clinic so that I know if I have a problem.
**Acceptance criteria:**
- [ ] Form takes name, location, service type and optional website; confirms the business via Google Places
- [ ] Runs 10 vertical prompt templates, filled with the location, against ChatGPT, Gemini and Perplexity APIs (30 answers)
- [ ] Detects whether the business is mentioned in each answer (name match with fuzzy matching and the domain)
- [ ] Extracts other businesses named and ranks the top 3 competitors by mention count
- [ ] Shows a score from 0 to 100 (share of answers that mention the business, weighted by position in the answer)
- [ ] Completes in 90 seconds or less at the 95th percentile
- [ ] Results are cached for 7 days per business to cap API cost
- [ ] Rate limit: 3 checks per IP per day, plus a captcha
**Edge cases:**
- Business has a common name (e.g. "Smile Dental"): match on name plus town or domain
- An engine refuses or errors: show partial results and say so
- Business not on Google: allow manual entry
**Out of scope:**
- Prompts written by the user
- Engines beyond the three (Claude, Copilot and Google AI Overviews come later)

### F2. Full Audit Report
**Priority:** Must
**User story:** As Sarah, I want a clear list of why I'm not recommended and what to fix so that I can decide whether to hire help.
**Acceptance criteria:**
- [ ] Gated behind email plus marketing consent; emailed as a link and PDF
- [ ] Includes all 30 answers, competitor table and score
- [ ] Checks and scores: Google Business Profile completeness (categories, description, hours, photos), review count, average rating and reviews in the last 90 days versus the top competitor, presence of LocalBusiness/Dentist schema on the website, FAQ content present, name/address/phone consistency on 5 key UK directories
- [ ] Produces a ranked fix list (top 5) with plain-English explanations
- [ ] Ends with a call to action to book a call (Calendly or similar link)
**Edge cases:**
- No website: skip site checks and flag "no website" as fix number one
- Website blocks crawling: report that the checks could not run
**Out of scope:**
- Making the fixes automatically

### F3. Client Dashboard and Weekly Tracking
**Priority:** Must
**User story:** As Raj, I want to see our AI mention rate each week against competitors so that I can show the owner it's working.
**Acceptance criteria:**
- [ ] Magic-link email login, one user per client in MVP
- [ ] Weekly scheduled run of 25 tracked prompts across 3 engines per client
- [ ] Shows mention rate over time (line chart), per-engine breakdown, and competitor comparison
- [ ] Each prompt can be opened to show the latest full answers
- [ ] Fix log listing what was done and when (entered by Michael)
- [ ] Note on every chart: "AI answers vary; results are sampled weekly"
**Edge cases:**
- A weekly run fails partway: retry failed calls; never show a gap as a drop to zero
- An engine model changes: mark the date on the chart
**Out of scope:**
- Multi-location businesses and multiple users (Should for v2)

### F4. Admin Panel
**Priority:** Must
**User story:** As Michael, I want to manage clients, prompts and fixes in one place so that delivery takes under 4 hours per client per month.
**Acceptance criteria:**
- [ ] List all clients and free-check leads, with score and status
- [ ] Convert a lead into a client; edit prompts and competitors; start a baseline run
- [ ] Add fix log entries (template picker per vertical)
- [ ] See API spend per client per month
**Out of scope:**
- Team roles and permissions

### F5. Monthly Email Report
**Priority:** Should
**User story:** As Raj, I want a short monthly email so that I don't need to log in to know how we're doing.
**Acceptance criteria:**
- [ ] Sent on the 1st of each month: score change, mention rate change, fixes done, up to 3 client actions
- [ ] Michael can preview and edit before sending

### F6. Stripe Billing Link-up
**Priority:** Should
**User story:** As Michael, I want payment to create the client record so that I don't onboard by hand.
**Acceptance criteria:**
- [ ] Stripe webhook on a successful subscription creates the client and sends the login email
- [ ] Cancellation marks the client inactive and stops tracking runs

### F7. Fix Template Library
**Priority:** Could
**User story:** As Michael, I want ready-made fix templates (FAQ pages, schema snippets, review request emails) per vertical so that delivery is fast.

### F8. Extra engines (Claude, Copilot, Google AI Overviews and AI Mode)
**Priority:** Could. AI Overviews and AI Mode need a SERP API, which adds cost.

### Won't have (this release)
- Self-serve sign-up with card on file, multiple verticals, white-label for agencies, automated content publishing, guarantees of rank.

## Information Architecture
- **Public site:** Landing page (/), Check flow (/check), Results (/results/:id), Pricing (/pricing), Privacy and terms
- **Client app:** Login (/login), Dashboard (/app), Prompt detail (/app/prompts/:id), Fix log (/app/fixes)
- **Admin:** Leads (/admin/leads), Clients (/admin/clients), Client detail with prompts, competitors, runs, fixes and spend

## Analytics Events
- `check_started`, `check_completed` (score, engines OK), `report_email_captured`, `call_booked` (demand proof: 300 checks, conversion rates)
- `client_created`, `client_cancelled` (10 clients, churn under 5%)
- `weekly_run_completed` (mention rate per client, for the 70% improvement target)
- `fix_logged`, admin time per client (delivery under 4 hours)
- `api_cost_recorded` per run (unit economics)

## Open Questions
1. ~~Vertical~~ Resolved 2026-12-06: private dental and aesthetics clinics.
2. **Pricing:** proposed Starter £149 a month (25 prompts, monthly fixes) and Growth £349 a month (50 prompts, weekly fixes and review campaigns). Needs Michael's call.
3. **Brand name and domain** for the business.
4. **GDPR:** free-check data and marketing consent need a privacy notice; register with the ICO before collecting leads.
5. **For Head of Eng:** API vs consumer-app answer differences; whether to add a SERP API for Google AI Overviews in MVP.

## CPO Log
- **2026-12-06:** First spec from VISION.md. Must haves F1 to F4 map to the three MVP items (free check, audit report, client dashboard) plus the admin panel needed to deliver them manually. Billing kept to Stripe payment links.
