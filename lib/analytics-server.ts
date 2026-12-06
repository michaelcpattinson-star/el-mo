import "server-only";
import { track as send, type AnalyticsEvent } from "@/lib/analytics";
import { env } from "@/lib/env";

/** Track with config from the environment. */
export function track(event: AnalyticsEvent, distinctId: string, properties?: Parameters<typeof send>[3]) {
  const e = env();
  return send({ key: e.POSTHOG_KEY, host: e.POSTHOG_HOST }, event, distinctId, properties);
}
