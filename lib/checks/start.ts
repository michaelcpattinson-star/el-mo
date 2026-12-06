import { z } from "zod";
import type { PlaceCandidate } from "@/lib/places";

export const SERVICE_TYPES = ["dental", "aesthetics", "dental_and_aesthetics"] as const;

export const StartCheckInput = z.object({
  business: z.object({
    placeId: z.string().min(1).max(300),
    name: z.string().trim().min(2).max(120),
    address: z.string().max(300).default(""),
    town: z.string().trim().min(2).max(80),
    postcode: z.string().max(12).nullable().default(null),
    website: z.string().max(300).nullable().default(null),
    phone: z.string().max(40).nullable().default(null),
    rating: z.number().min(0).max(5).nullable().default(null),
    reviewCount: z.number().int().min(0).nullable().default(null),
    lat: z.number().nullable().default(null),
    lng: z.number().nullable().default(null),
  }),
  serviceType: z.enum(SERVICE_TYPES),
  turnstileToken: z.string().max(4096).optional(),
});
export type StartCheckInput = z.infer<typeof StartCheckInput>;

export interface CheckStore {
  countRequestsSince(ipHash: string, since: Date): Promise<number>;
  freeCheckSpendSince(since: Date): Promise<number>;
  upsertBusiness(b: PlaceCandidate): Promise<string>;
  findRecentFreeCheck(businessId: string, since: Date): Promise<string | null>;
  createFreeCheckRun(businessId: string): Promise<string>;
  recordRequest(ipHash: string, businessId: string, runId: string): Promise<void>;
}

export interface StartCheckDeps {
  store: CheckStore;
  now: Date;
  ipHash: string;
  /** Returns true when the bot check passes. */
  verifyHuman: () => Promise<boolean>;
  sendRunRequested: (runId: string) => Promise<void>;
  limits: { perIpPerDay: number; dailyBudgetPence: number; cacheDays: number };
}

export type StartCheckResult =
  | { ok: true; runId: string; cached: boolean }
  | { ok: false; code: "bot_check_failed" | "rate_limited" | "busy"; message: string };

const DAY = 24 * 60 * 60 * 1000;

/** Start a free check, or reuse a recent one for the same business. */
export async function startFreeCheck(input: StartCheckInput, deps: StartCheckDeps): Promise<StartCheckResult> {
  if (!(await deps.verifyHuman())) {
    return { ok: false, code: "bot_check_failed", message: "We couldn't confirm you're human. Please try again." };
  }
  const dayAgo = new Date(deps.now.getTime() - DAY);
  if ((await deps.store.countRequestsSince(deps.ipHash, dayAgo)) >= deps.limits.perIpPerDay) {
    return { ok: false, code: "rate_limited", message: "You've run the maximum number of free checks today. Please try again tomorrow." };
  }

  const businessId = await deps.store.upsertBusiness(input.business);
  const cacheFrom = new Date(deps.now.getTime() - deps.limits.cacheDays * DAY);
  const cached = await deps.store.findRecentFreeCheck(businessId, cacheFrom);
  if (cached) {
    await deps.store.recordRequest(deps.ipHash, businessId, cached);
    return { ok: true, runId: cached, cached: true };
  }

  const startOfDay = new Date(deps.now);
  startOfDay.setUTCHours(0, 0, 0, 0);
  if ((await deps.store.freeCheckSpendSince(startOfDay)) >= deps.limits.dailyBudgetPence) {
    return { ok: false, code: "busy", message: "We're very busy today. Leave your email and we'll send your results tomorrow." };
  }

  const runId = await deps.store.createFreeCheckRun(businessId);
  await deps.store.recordRequest(deps.ipHash, businessId, runId);
  await deps.sendRunRequested(runId);
  return { ok: true, runId, cached: false };
}
