import { createCheckStore } from "@/lib/db/check-store";
import { serviceDb } from "@/lib/db/service";
import { env } from "@/lib/env";
import { StartCheckInput, startFreeCheck } from "@/lib/checks/start";
import { clientIp, hashIp } from "@/lib/request";
import { verifyTurnstile } from "@/lib/turnstile";
import { inngest } from "@/inngest/client";
import { track } from "@/lib/analytics-server";
import { RUN_REQUESTED } from "@/inngest/run-execute";

const STATUS = { bot_check_failed: 403, rate_limited: 429, busy: 503 } as const;

export async function POST(request: Request) {
  const parsed = StartCheckInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Some details are missing. Please check the form." }, { status: 400 });
  const e = env();
  const ip = clientIp(request.headers);
  const result = await startFreeCheck(parsed.data, {
    store: createCheckStore(serviceDb()),
    now: new Date(),
    ipHash: hashIp(ip, e.IP_HASH_SALT),
    verifyHuman: () => verifyTurnstile(e.TURNSTILE_SECRET_KEY, parsed.data.turnstileToken, ip),
    sendRunRequested: async (runId) => {
      await inngest.send({ name: RUN_REQUESTED, data: { runId } });
    },
    limits: {
      perIpPerDay: e.FREE_CHECKS_PER_IP_PER_DAY,
      dailyBudgetPence: e.FREE_CHECK_DAILY_BUDGET_PENCE,
      cacheDays: e.FREE_CHECK_CACHE_DAYS,
    },
  });
  if (!result.ok) return Response.json({ error: result.message, code: result.code }, { status: STATUS[result.code] });
  await track("check_started", result.runId, { cached: result.cached });
  return Response.json({ runId: result.runId, cached: result.cached });
}
