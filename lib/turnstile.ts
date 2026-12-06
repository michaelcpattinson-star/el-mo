import "server-only";

/** Verify a Cloudflare Turnstile token. Skipped (returns true) when no secret is configured, e.g. locally. */
export async function verifyTurnstile(secret: string | undefined, token: string | undefined, ip: string | null) {
  if (!secret) return true;
  if (!token) return false;
  const body = new URLSearchParams({ secret, response: token });
  if (ip) body.set("remoteip", ip);
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      signal: AbortSignal.timeout(5_000),
    });
    const json = (await res.json()) as { success?: boolean };
    return json.success === true;
  } catch {
    return false;
  }
}
