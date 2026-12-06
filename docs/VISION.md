# Vision

Brand: AskedFor (chosen by Michael on 6 December 2026; replaces the working name El Mo)

## One-liner
We get UK local service businesses recommended by ChatGPT, Gemini and Google's AI answers when someone nearby asks "who's the best X near me", and we prove it with a monthly report.

## The Problem
More people now ask an AI assistant for a recommendation instead of scrolling Google results. AI referral traffic grew roughly 16x between 2024 and 2026 (SE Ranking), and ChatGPT alone handles more than 2.5 billion queries a day. But AI assistants name very few local firms. SOCi's 2026 Local Visibility Index found ChatGPT recommends only about 1.2% of local businesses, and doing well in Google Maps does not guarantee an AI mention.

A clinic owner, solicitor or trades firm today has two options, and neither works well:
- **DIY tracking tools** (Otterly from about $29 a month, Peec from $89, SE Visible from $29). They show you are invisible, then leave you to work out the fix. Most owners never open them twice.
- **GEO agencies.** UK retainers start at around £1,500 to £2,500 a month with 3-month minimums (UK AI SEO pricing index, June 2026). Profound-style enterprise platforms cost $2,000 to $5,000+ a month. Both are out of reach for a business with £500k to £3m turnover.

So most small firms either do nothing or pay a general SEO agency that doesn't understand AI answers.

## Our Bet
The gap is in the middle: a productised, done-for-you service at £149 to £399 a month that both measures and fixes, built for one type of local business at a time.

1. **Software does the measuring cheaply.** We run the prompts real customers ask ("best private dentist in Harrogate", "emergency plumber Leeds open now") across the main AI engines through their APIs, every week, and score the business against named local competitors.
2. **A repeatable playbook does the fixing.** The signals AI engines lean on locally are known and boring: a complete Google Business Profile, consistent name, address and phone across directories, recent detailed reviews, clear service and FAQ pages with schema markup, and mentions on third-party sites (in the UK, news publishers and directories carry extra weight, per Semrush's 2026 UK AI Visibility Index). Most of this can be templated per vertical and delivered by one person plus AI tooling.
3. **Vertical focus wins the sale.** "We get dental practices recommended by ChatGPT" converts far better than "we do GEO". Prompt libraries, competitor sets and fix templates get sharper with every client in the same vertical.

The free AI visibility check is the sales engine: an owner types their business name and town, and within minutes sees which competitors AI recommends instead of them.

## Target User
The owner or practice manager of an independent UK local service business that:
- earns £500 to £5,000+ per new customer (so one extra enquiry a month pays for us),
- wins customers by being "the one people recommend",
- already pays for some marketing but has no one in-house who understands AI search.

**Launch vertical (confirmed by Michael, 2026-12-06): independent private dental and aesthetics clinics.** High value per patient, customers actively compare options, reviews matter, and there are thousands of independent practices in the UK. Second vertical candidates: high-ticket trades (roofing, solar, kitchens) and high-street law firms.

## Success Criteria
1. **Demand proof:** 300 free visibility checks completed and 10 paying clients within 90 days of launch.
2. **Results proof:** 70% of clients who stay 3 months show a measurable rise in AI mention rate (share of tracked prompts where they are named) versus their baseline.
3. **Retention:** monthly churn below 5% after month 3.
4. **Unit economics:** delivery time under 4 hours per client per month, so one person can serve 30+ clients.
5. **Revenue:** £5,000 monthly recurring revenue by month 6.

## MVP Scope
Ruthlessly small. Three things only:
1. **Free AI visibility check (web page).** Enter business name, town and service type. We run around 10 standard local prompts across ChatGPT, Gemini and Perplexity, and show: mentioned or not, which competitors were named, and a visibility score. Email capture to get the full PDF report.
2. **Full audit report (PDF/web).** The prompt results plus a checklist of the top fixes for that business (Google Business Profile gaps, review count and recency, missing schema, missing FAQ content, directory inconsistencies), ranked by likely impact.
3. **Client dashboard with weekly tracking.** For paying clients: tracked prompts, mention rate over time, competitor comparison, and a log of fixes done. The fix work itself is delivered manually by Michael at first, using templates.

Billing can be Stripe payment links at first. No self-serve onboarding is needed for MVP.

## Anti-goals
- **No guarantees of "number one".** AI answers vary by user, phrasing and day. We sell measured improvement, never a ranking guarantee.
- **No general SEO, PPC or web design agency.** If a client needs a new website, we refer them out.
- **No enterprise or national brands.** Profound, Peec and big agencies own that.
- **No self-serve DIY tracking tool to compete with Otterly.** The software exists to make our service cheaper to deliver and to sell it, not to be the product.
- **No fake reviews, spam directories, or content farms.** These get businesses penalised and wreck our reputation.
- **No more than one vertical until the first one has 10 paying clients.**

## Risks
1. **Results are slow or hard to attribute (high likelihood).** AI answers are noisy and models change. *Mitigation:* track many prompts weekly and report mention rate as a trend, set expectations of 60 to 90 days, and pair it with leading indicators clients can see (reviews gained, profile completeness, citations added).
2. **Big platforms move down-market (medium).** Semrush, SE Ranking, LocalIQ and review platforms like Birdeye already bolt on AI visibility. *Mitigation:* compete on done-for-you delivery and vertical depth, not on the dashboard. A tool doesn't phone the clinic manager.
3. **API cost and terms (medium).** Querying several engines weekly for many prompts costs money, and API answers can differ from the consumer app. *Mitigation:* cap prompts per plan, cache results, budget about £5 to £15 per client per month for API calls, and state clearly in reports that results are sampled.
4. **Founder time (medium).** Manual fix delivery doesn't scale past roughly 30 clients. *Mitigation:* template every fix per vertical from day one and hire a freelance VA once at 15 clients.

## Decision
**PIVOT (proceed with a sharper framing).**

"A business that gets people's business to the top of LLM search" is a real and growing market, so this is worth building. But as a generic promise it walks straight into crowded tools at the bottom and established agencies at the top, and "the top" can't honestly be guaranteed. The winning angle is a **productised, done-for-you AI visibility service for one UK local vertical, priced between DIY tools and agencies**, with a free visibility check as the lead generator and lightweight software to make delivery cheap. Build the free check first, because it validates demand before much else is built.

## CEO Log
- **2026-12-06:** First strategic review. Market evidence: AI referral traffic up roughly 16x from 2024 to 2026 but still small (about 0.3% of traffic overall, 0.16% in the UK), growing fast in Gemini and Claude. Tools range from $29 a month (Otterly, SE Visible) to $2,000+ (Profound). UK agencies start at about £1,500 a month. ChatGPT recommends about 1.2% of local businesses. Decision: PIVOT to a vertical, done-for-you local service, launching with private dental and aesthetics clinics.
- **2026-12-06:** Michael confirmed dental and aesthetics clinics as the launch vertical.

### Sources
- SE Ranking AI traffic study: https://seranking.com/blog/ai-traffic-research-study/
- Semrush 2026 AI Visibility Index, UK benchmark: https://www.semrush.com/news/474244-semrush-releases-2026-ai-visibility-index-revealing-its-first-uk-benchmark/
- LOCALiQ UK on local AI visibility (cites SOCi 2026 index): https://localiq.co.uk/blog/ai-search-visibility-chatgpt-gemini-perplexity
- GEO tool pricing comparison (July 2026): https://foundbygeo.com/resources/best-geo-tools-2026/
- UK AI SEO agency pricing index (June 2026): https://seocompare.pages.dev/data/uk-ai-seo-pricing-index/
