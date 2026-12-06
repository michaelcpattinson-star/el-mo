"use client";

import { ErrorView } from "@/components/error-view";

export default function RootError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <ErrorView
      error={error}
      retry={retry}
      home={{ href: "/", label: "Back to the home page" }}
      message="We couldn't load this page. Please try again in a moment."
    />
  );
}
