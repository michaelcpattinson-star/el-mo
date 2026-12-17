import { inngest } from "@/inngest/client";
import { BUDGET_HIT } from "@/inngest/ops";
import { RUN_REQUESTED } from "@/inngest/run-execute";
import { track } from "@/lib/analytics-server";
import { checkKey, GeneralCheckInput, generalBusinessId } from "@/lib/checks/general";
import { startFreeCheck } from "@/lib/checks/start";
import { createCheckStore } from "@/lib/db/check-store";
import { serviceDb } from "@/lib/db/service";
import { env } from "@/lib/env";
import { clientIp, hashIp } from "@/lib/request";
import { verifyTurnstile } from "@/lib/turnstile";
import { capMessage } from "@/lib/checks/cap";

const STATUS = { bot_check_failed: 403, rate_limited: 429, busy: 503 } as const;

/** Start the free check for any business: its own questions, on one assistant. */
export async function POST(request: Request) {
  const parsed = GeneralCheckInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? "Some details are missing." }, { status: 400 });
  }
  const input = parsed.data;
  const e = env();
  const ip = clientIp(request.headers);
  const local = input.kind === "local";
  const result = await startFreeCheck(
    {
      business: {
        placeId: generalBusinessId(input),
        name: input.name,
        address: "",
        // National checks have no town; the column is required, so it holds the market code.
        town: local ? input.town! : input.market,
        postcode: null,
        website: input.website,
        phone: null,
        rating: null,
        reviewCount: null,
        lat: null,
        lng: null,
      },
      vertical: input.kind,
      spec: {
        questions: input.questions,
        engines: [input.engine],
        profile: { kind: input.kind, market: input.market, category: input.category, unique: input.unique },
        key: checkKey(input),
      },
    },
    {
      store: createCheckStore(serviceDb()),
      now: new Date(),
      ipHash: hashIp(ip, e.IP_HASH_SALT),
      verifyHuman: () => verifyTurnstile(e.TURNSTILE_SECRET_KEY, input.turnstileToken, ip),
      sendRunRequested: async (runId) => {
        await inngest.send({ name: RUN_REQUESTED, data: { runId } });
      },
      limits: {
        perIpPerDay: e.FREE_CHECKS_PER_IP_PER_DAY,
        dailyBudgetPence: e.FREE_CHECK_DAILY_BUDGET_PENCE,
        cacheDays: e.FREE_CHECK_CACHE_DAYS,
      },
    },
  );
  if (!result.ok) {
    if (result.code === "busy") {
      const day = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/London" });
      await inngest.send({ id: `budget-${day}`, name: BUDGET_HIT, data: { day } }).catch((err) => console.error("budget alert failed", err));
    }
    // Hitting a spending cap gets Michael's own note, not an error.
    const body = result.code === "bot_check_failed" ? { error: result.message } : capMessage();
    return Response.json({ ...body, code: result.code }, { status: STATUS[result.code] });
  }
  await track("check_started", result.runId, { cached: result.cached, kind: input.kind, engine: input.engine });
  return Response.json({ runId: result.runId, cached: result.cached });
}
