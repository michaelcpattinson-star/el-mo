import { describe, expect, it } from "vitest";
import { parseEnv } from "@/lib/env";

const supabase = {
  NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon",
  SUPABASE_SERVICE_ROLE_KEY: "service",
};

describe("parseEnv", () => {
  it("accepts a mock setup with no AI keys", () => {
    const env = parseEnv({ ...supabase, MOCK_ENGINES: "1" });
    expect(env.MOCK_ENGINES).toBe(true);
    expect(env.RUN_BUDGET_PENCE).toBe(500);
  });

  it("requires every engine key when not mocking", () => {
    expect(() => parseEnv({ ...supabase, MOCK_ENGINES: "0" })).toThrow(/OPENAI_API_KEY[\s\S]*GEMINI_API_KEY/);
  });

  it("accepts a live setup when all engine keys are present", () => {
    const env = parseEnv({
      ...supabase,
      OPENAI_API_KEY: "a",
      GEMINI_API_KEY: "b",
      PERPLEXITY_API_KEY: "c",
      ANTHROPIC_API_KEY: "d",
    });
    expect(env.MOCK_ENGINES).toBe(false);
  });

  it("rejects a malformed Supabase URL", () => {
    expect(() => parseEnv({ ...supabase, NEXT_PUBLIC_SUPABASE_URL: "not a url", MOCK_ENGINES: "1" })).toThrow(
      /NEXT_PUBLIC_SUPABASE_URL/,
    );
  });

  it("coerces budget caps from strings", () => {
    const env = parseEnv({ ...supabase, MOCK_ENGINES: "1", FREE_CHECK_DAILY_BUDGET_PENCE: "1200" });
    expect(env.FREE_CHECK_DAILY_BUDGET_PENCE).toBe(1200);
  });
});

describe("empty values", () => {
  it("treats empty strings from .env.example as unset", () => {
    const e = parseEnv({ MOCK_ENGINES: "1", NEXT_PUBLIC_SUPABASE_URL: "http://localhost:54321", NEXT_PUBLIC_SUPABASE_ANON_KEY: "a", SUPABASE_SERVICE_ROLE_KEY: "s", ADMIN_EMAIL: "", STRIPE_LINK_STARTER: "" });
    expect(e.ADMIN_EMAIL).toBeUndefined();
    expect(e.STRIPE_LINK_STARTER).toBeUndefined();
  });
});
