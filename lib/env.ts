import { z } from "zod";

/**
 * Server-side environment, validated at first use.
 * When MOCK_ENGINES=1, AI engine keys are optional so the app runs with no keys.
 */
const flag = z
  .enum(["0", "1", "true", "false"])
  .optional()
  .transform((v) => v === "1" || v === "true");

const base = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  MOCK_ENGINES: flag,

  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),

  INNGEST_EVENT_KEY: z.string().optional(),
  INNGEST_SIGNING_KEY: z.string().optional(),

  OPENAI_API_KEY: z.string().optional(),
  GEMINI_API_KEY: z.string().optional(),
  PERPLEXITY_API_KEY: z.string().optional(),
  ANTHROPIC_API_KEY: z.string().optional(),
  /** xAI key for Grok. Optional: without it, checks skip Grok. */
  XAI_API_KEY: z.string().optional(),
  GOOGLE_PLACES_API_KEY: z.string().optional(),

  RESEND_API_KEY: z.string().optional(),
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  TURNSTILE_SECRET_KEY: z.string().optional(),

  // Engine models and estimated cost per call (pence). Prices change: check before launch.
  OPENAI_MODEL: z.string().default("gpt-6.2-astra"),
  GEMINI_MODEL: z.string().default("gemini-3.8-flash"),
  ANALYSIS_MODEL: z.string().default("claude-haiku-5-5"),
  /** Writes each client's monthly fix drafts. */
  DRAFT_MODEL: z.string().default("claude-sonnet-5-5"),
  /** The Claude model asked as a patient would ask the Claude app. */
  CLAUDE_MODEL: z.string().default("claude-sonnet-5-5"),
  GROK_MODEL: z.string().default("grok-4.7"),
  OPENAI_COST_PENCE: z.coerce.number().nonnegative().default(2),
  GEMINI_COST_PENCE: z.coerce.number().nonnegative().default(2),
  PERPLEXITY_COST_PENCE: z.coerce.number().nonnegative().default(1),
  CLAUDE_COST_PENCE: z.coerce.number().nonnegative().default(3),
  GROK_COST_PENCE: z.coerce.number().nonnegative().default(2),

  APP_URL: z.url().default("http://localhost:3000"),
  EMAIL_FROM: z.string().default("AskedFor <reports@example.com>"),
  /** Where admin notices go (monthly drafts ready, budget alerts). Optional in dev. */
  ADMIN_EMAIL: z.email().optional(),
  BOOKING_URL: z.url().default("https://calendly.com/"),
  IP_HASH_SALT: z.string().min(8).default("local-dev-salt-change-me"),
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: z.string().optional(),
  FREE_CHECKS_PER_IP_PER_DAY: z.coerce.number().int().positive().default(3),
  /** Google Places lookups cost money, so cap them per IP too (several tries per check are normal). */
  PLACES_SEARCHES_PER_IP_PER_DAY: z.coerce.number().int().positive().default(20),
  FREE_CHECK_CACHE_DAYS: z.coerce.number().int().positive().default(7),

  /** Stripe. Without these the payment link and webhook are switched off. */
  STRIPE_PRICE_STARTER: z.string().optional(),
  STRIPE_PRICE_GROWTH: z.string().optional(),
  /** Stripe Payment Links (one per plan, made in the Stripe dashboard). */
  STRIPE_LINK_STARTER: z.url().optional(),
  STRIPE_LINK_GROWTH: z.url().optional(),

  /** PostHog project key. Events are sent from the server only, so no cookies are set. */
  POSTHOG_KEY: z.string().optional(),
  POSTHOG_HOST: z.url().default("https://eu.i.posthog.com"),

  /** Monthly reports send themselves this many hours after drafting unless held. 0 = no automatic send. */
  MONTHLY_REVIEW_HOURS: z.coerce.number().int().min(0).max(240).default(24),

  FREE_CHECK_DAILY_BUDGET_PENCE: z.coerce.number().int().positive().default(5000),
  RUN_BUDGET_PENCE: z.coerce.number().int().positive().default(500),
});

const ENGINE_KEYS = ["OPENAI_API_KEY", "GEMINI_API_KEY", "PERPLEXITY_API_KEY", "ANTHROPIC_API_KEY"] as const;

export const envSchema = base.superRefine((env, ctx) => {
  if (env.MOCK_ENGINES) return;
  for (const key of ENGINE_KEYS) {
    if (!env[key]) {
      ctx.addIssue({ code: "custom", path: [key], message: `${key} is required unless MOCK_ENGINES=1` });
    }
  }
});

export type Env = z.infer<typeof envSchema>;

/**
 * Just the AI engine settings, for command-line tools (brand studies) that don't need the database.
 * Keys are all optional here: the caller asks only the engines whose key is set.
 */
export const engineEnvSchema = base.pick({
  MOCK_ENGINES: true,
  OPENAI_API_KEY: true,
  GEMINI_API_KEY: true,
  PERPLEXITY_API_KEY: true,
  ANTHROPIC_API_KEY: true,
  XAI_API_KEY: true,
  OPENAI_MODEL: true,
  GEMINI_MODEL: true,
  ANALYSIS_MODEL: true,
  CLAUDE_MODEL: true,
  GROK_MODEL: true,
  OPENAI_COST_PENCE: true,
  GEMINI_COST_PENCE: true,
  PERPLEXITY_COST_PENCE: true,
  CLAUDE_COST_PENCE: true,
  GROK_COST_PENCE: true,
});
export type EngineEnv = z.infer<typeof engineEnvSchema>;

export function parseEngineEnv(source: Record<string, string | undefined>): EngineEnv {
  const cleaned = Object.fromEntries(Object.entries(source).filter(([, v]) => v !== undefined && v.trim() !== ""));
  return engineEnvSchema.parse(cleaned);
}

export function parseEnv(source: Record<string, string | undefined>): Env {
  // An empty value (e.g. `ADMIN_EMAIL=` copied from .env.example) means "not set", so defaults apply.
  const cleaned = Object.fromEntries(Object.entries(source).filter(([, v]) => v !== undefined && v.trim() !== ""));
  const result = envSchema.safeParse(cleaned);
  if (!result.success) {
    const lines = result.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`);
    throw new Error(`Invalid environment configuration:\n${lines.join("\n")}`);
  }
  return result.data;
}

let cached: Env | undefined;
export function env(): Env {
  cached ??= parseEnv(process.env);
  return cached;
}
