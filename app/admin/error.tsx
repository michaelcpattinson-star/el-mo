"use client";

import { ErrorView } from "@/components/error-view";

export default function AdminError({ error, retry }: { error: unknown; retry: () => void }) {
  const detail = error instanceof Error ? error.message : String(error);
  return (
    <ErrorView
      error={error}
      retry={retry}
      home={{ href: "/admin", label: "Back to leads" }}
      message={`The admin page failed: ${detail}`}
    />
  );
}
