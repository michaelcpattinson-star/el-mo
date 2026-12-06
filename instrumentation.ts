import * as Sentry from "@sentry/nextjs";

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") await import("./sentry.server.config");
}

// Errors from server components, route handlers and proxy.ts
export const onRequestError = Sentry.captureRequestError;
