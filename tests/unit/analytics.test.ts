import { describe, expect, it, vi } from "vitest";
import { analyticsPayload, track } from "@/lib/analytics";

describe("analytics", () => {
  it("sends anonymous server events to PostHog EU", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response("{}"));
    await track({ key: "phc_x", host: "https://eu.i.posthog.com/", fetchImpl }, "check_completed", "biz-1", { score: 40, engines_ok: 3 });
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe("https://eu.i.posthog.com/i/v0/e/");
    const body = JSON.parse(init.body);
    expect(body).toMatchObject({ api_key: "phc_x", event: "check_completed", distinct_id: "biz-1", properties: { score: 40, engines_ok: 3, $process_person_profile: false } });
  });

  it("does nothing without a key and never throws", async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new Error("down"));
    await track({ host: "https://eu.i.posthog.com", fetchImpl }, "fix_logged", "c-1");
    expect(fetchImpl).not.toHaveBeenCalled();
    await expect(track({ key: "k", host: "https://eu.i.posthog.com", fetchImpl }, "fix_logged", "c-1")).resolves.toBeUndefined();
  });

  it("refuses properties that look like personal data", () => {
    expect(() => analyticsPayload("k", "report_email_captured", "b", { email: "x@y.z" })).toThrow(/personal data/);
  });
});
