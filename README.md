# AskedFor

(Repository and internal ids keep the old working name `el-mo`.)

A done-for-you AI search visibility service for independent UK dental and aesthetics clinics. Prospects run a free check to see whether ChatGPT, Gemini and Perplexity recommend them; paying clients get weekly tracking and fixes.

Project docs: [Vision](docs/VISION.md) · [Spec](docs/SPEC.md) · [Architecture](docs/ARCHITECTURE.md) · [Tasks](docs/TASKS.md) · [Brand mode](docs/BRAND_MODE.md)

**Brand mode** measures a national brand instead of a local clinic: `pnpm brand:study brands/appointedd.json --mock` makes a sample report with no keys. See [BRAND_MODE.md](docs/BRAND_MODE.md).

## Stack
Next.js (App Router, TypeScript) · Tailwind · Supabase (Postgres + Auth, London) · Inngest · Vitest · Playwright. See [ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Running locally
```bash
pnpm install
cp .env.example .env.local        # MOCK_ENGINES=1 means no AI keys needed
pnpm db:start                     # local Supabase (needs Docker); paste its anon and service keys into .env.local
pnpm dev                          # http://localhost:3000
pnpm inngest:dev                  # in a second terminal: background jobs dashboard at http://localhost:8288
```

## Checks
```bash
pnpm typecheck && pnpm lint && pnpm test   # unit
pnpm test:e2e                              # Playwright (builds and starts the app)
DATABASE_URL=... pnpm test:rls             # row-level security isolation tests
```

## Layout
```
app/(public)   landing, free check, results
app/app        client dashboard (/app)
app/admin      admin panel (/admin)
app/api        route handlers (Inngest at /api/inngest)
inngest/       background functions
lib/           env, engines, analysis, audit, db (filled in from Phase 1)
supabase/      migrations, seed (prompt library), RLS tests
tests/         unit and e2e tests
docs/          Oop project docs
```
