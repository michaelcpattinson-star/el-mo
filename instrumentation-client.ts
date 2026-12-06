import * as Sentry from "@sentry/nextjs";
import { SENTRY_DATA_COLLECTION } from "./lib/sentry-options";

// Browser errors, without session replay or user details. Off unless NEXT_PUBLIC_SENTRY_DSN is set.
if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
  Sentry.init({ dsn: process.env.NEXT_PUBLIC_SENTRY_DSN, tracesSampleRate: 0, dataCollection: { ...SENTRY_DATA_COLLECTION, httpBodies: [] } });
}

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
