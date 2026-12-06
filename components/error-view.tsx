"use client";

import Link from "next/link";
import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

/** Shared fallback for error boundaries: says what happened in plain words and offers a way on. */
export function ErrorView({
  error,
  retry,
  home,
  message,
}: {
  error: unknown;
  retry: () => void;
  home: { href: string; label: string };
  message: string;
}) {
  useEffect(() => {
    console.error(error);
    Sentry.captureException(error);
  }, [error]);
  return (
    <div role="alert" className="mx-auto max-w-lg py-16 text-center">
      <h1 className="text-2xl font-semibold">Something went wrong</h1>
      <p className="mt-2 text-muted-foreground">{message}</p>
      <div className="mt-6 flex justify-center gap-3">
        <button
          onClick={() => retry()}
          className="rounded-lg bg-primary px-4 py-2 font-semibold text-primary-foreground"
        >
          Try again
        </button>
        <Link href={home.href} className="rounded-lg border border-border px-4 py-2 font-semibold">
          {home.label}
        </Link>
      </div>
    </div>
  );
}
