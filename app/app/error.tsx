"use client";

import { ErrorView } from "@/components/error-view";

export default function DashboardError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <ErrorView
      error={error}
      retry={retry}
      home={{ href: "/app", label: "Back to your dashboard" }}
      message="We couldn't load your dashboard. Your data is safe. Please try again, and if it keeps happening, reply to any of our emails."
    />
  );
}
