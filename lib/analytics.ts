/**
 * Product analytics from the SPEC event list, sent to PostHog from the server only.
 * No cookies and no person profiles: the distinct id is a business or client id, never an email.
 * Never throws, so analytics can't break a user flow.
 */
export type AnalyticsEvent =
  | "check_started"
  | "check_completed"
  | "report_email_captured"
  | "call_booked"
  | "client_created"
  | "client_cancelled"
  | "weekly_run_completed"
  | "fix_logged"
  | "api_cost_recorded"
  | "checkout_started"
  | "full_check_paid";

type Props = Record<string, string | number | boolean | null>;

export interface AnalyticsConfig {
  key?: string;
  host: string;
  fetchImpl?: typeof fetch;
}

const PII = /email|phone|name|address|ip/i;

export function analyticsPayload(key: string, event: AnalyticsEvent, distinctId: string, properties: Props = {}) {
  for (const k of Object.keys(properties)) {
    if (PII.test(k)) throw new Error(`analytics property "${k}" looks like personal data`);
  }
  return { api_key: key, event, distinct_id: distinctId, properties: { ...properties, $process_person_profile: false }, timestamp: new Date().toISOString() };
}

export async function track(cfg: AnalyticsConfig, event: AnalyticsEvent, distinctId: string, properties: Props = {}): Promise<void> {
  if (!cfg.key) return;
  try {
    const body = analyticsPayload(cfg.key, event, distinctId, properties);
    await (cfg.fetchImpl ?? fetch)(`${cfg.host.replace(/\/$/, "")}/i/v0/e/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(3_000),
    });
  } catch (err) {
    console.warn(JSON.stringify({ msg: "analytics failed", event, error: String(err) }));
  }
}
