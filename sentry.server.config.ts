import * as Sentry from "@sentry/nextjs";
import { SENTRY_DATA_COLLECTION } from "./lib/sentry-options";

// Server errors only go to Sentry when SENTRY_DSN is set (production). No request bodies or user details are sent.
if (process.env.SENTRY_DSN) {
  Sentry.init({ dsn: process.env.SENTRY_DSN, tracesSampleRate: 0.05, dataCollection: { ...SENTRY_DATA_COLLECTION, httpBodies: [] }, environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV });
}
