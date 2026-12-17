# Brand mode

Brand mode measures how often AI assistants name a **national brand** (a software company, a retailer, a
chain) when people ask the questions its customers ask. It sits beside the local clinic product and
shares its engine connectors, but needs no town, no Google Maps and no database.

It was built to produce a baseline for Appointedd. Any brand can be measured by writing a config file.

## What it measures

- **Share of answers**: the percentage of answers that name the brand. AI answers change from one ask to
  the next, so every question is asked several times (`samples`, default 3) on every engine.
- **Likely range**: a 95% interval from resampling questions (cluster bootstrap), so a few easy or hard
  questions can't make the number look more certain than it is. Single questions use a Wilson interval.
- **Kill test**: share of answers on the scored question sets, on the agreed engines, against a target
  (for Appointedd, a placeholder of 40% on ChatGPT, Gemini and Perplexity by month 6, to be agreed).
- **Who gets named instead**: share of answers for every listed competitor, plus the most named
  companies that aren't on the list.
- **Sites the assistants quote** and **what they searched for**: where to get the brand mentioned.
- **How the assistants describe the brand**: answers to "What is X?" questions, to check for wrong facts.

Failed or refused answers are left out of every share, never counted as "not named".

## Config

One JSON file per brand in `brands/` (see `brands/appointedd.json`, schema in `lib/brand/config.ts`):

| Field | Meaning |
| --- | --- |
| `brand` | `name`, `website`, `aliases`. Matching uses the website domain, the name or an alias as whole words, or a very close spelling. |
| `competitors` | Same shape. Listed competitors are always shown in the report, even at 0%. |
| `questionSets` | `id`, `label`, `questions`. `scored: false` reports a set without counting it (e.g. very broad questions). `kind: "brand_facts"` sets are shown as quotes for accuracy checks. |
| `samples` | Times each question is asked on each engine. |
| `engineSamples` | Optional per-engine override, e.g. `{ "grok": 1, "claude": 1 }`. |
| `questionSets[].samples` | Optional cap for one set, e.g. 1 for brand-fact questions. |
| `engines` | Which engines to ask (default: all with a key). |
| `killTest` | `engines`, `targetShare` (0 to 1), optional `byMonth`. |

## Running it

```bash
pnpm brand:study brands/appointedd.json --mock      # simulated answers, free, for a look at the report
pnpm brand:study brands/appointedd.json --dry-run   # number of calls and estimated cost
pnpm brand:study brands/appointedd.json             # live: asks every engine with a key in .env.local
pnpm brand:study --report reports/<dir>/study.json  # rebuild the report from saved answers
```

Options: `--samples N`, `--engine-samples grok=1,claude=1`, `--engines openai,gemini,perplexity`, `--max-pounds 30` (stops starting new calls
past this estimated spend), `--concurrency 4`, `--out DIR`.

A live run needs in `.env.local`: `ANTHROPIC_API_KEY` (always, it reads the answers), and a key for each
engine to ask: `OPENAI_API_KEY`, `GEMINI_API_KEY`, `PERPLEXITY_API_KEY`, `XAI_API_KEY` (Claude is asked
with `ANTHROPIC_API_KEY`). Engines without a key are skipped with a warning. Check the model names and
`*_COST_PENCE` values in `.env.example` against each provider before the first live run.

Output goes to `reports/<brand>-<date>/` (git-ignored): `study.json` (every answer, kept so later reports
can be rebuilt or compared), `summary.json` and `report.html` (self-contained, prints cleanly).

## What a run costs

Each answer's cost is worked out from the usage the provider reports (tokens, cached tokens, web
searches) with the price list in `lib/engines/pricing.ts`, checked 17 December 2026. Perplexity
reports its own cost, which is used as is. A model missing from the price list falls back to the
flat `*_COST_PENCE` estimate. The budget cap (`--max-pounds`) tracks measured spend, a live run
prints cost per engine at the end, and `study.json` keeps `usage` and `costMeasured` per answer.

Most of an answer's cost is the web pages the assistant reads while searching, billed as input.
The defaults keep that down: ChatGPT reads `low` search context and makes at most 2 searches,
Claude makes at most 2 searches, Claude is asked on Haiku and Grok on grok-4.3. xAI has no
setting to limit Grok's searches, so Grok is still the dearest engine per answer: ask it less.

## Code

| File | Role |
| --- | --- |
| `lib/brand/config.ts` | Config schema |
| `lib/brand/match.ts` | Brand and competitor name matching |
| `lib/engines/pricing.ts` | Price list and usage-to-pence |
| `lib/brand/run.ts` | Asks every question x engine x repeat with a worker pool and budget cap |
| `lib/brand/stats.ts` | Wilson interval and cluster bootstrap |
| `lib/brand/summary.ts` | Turns a study into the numbers in the report |
| `lib/brand/report.ts` | HTML report |
| `scripts/brand-study.ts` | Command line |

Engines are asked with the UK as their location and no town (`AskLocation.town` is optional). The
extraction step uses a brand prompt (`createClaudeExtractor({ kind: "brand" })`) that lists companies and
products rather than local businesses.

## Not yet built

- Saving brand studies to Supabase and showing them in the admin panel or client dashboard.
- Month-on-month comparison in the report (keep each `study.json` so this can be added).
- A partner API so another product can start a study and read results.
