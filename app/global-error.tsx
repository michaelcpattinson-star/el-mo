"use client";

import "./globals.css";
import { ErrorView } from "@/components/error-view";

export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en-GB">
      <body className="px-4">
        <ErrorView
          error={error}
          retry={retry}
          home={{ href: "/", label: "Back to the home page" }}
          message="We couldn't load this page. Please try again in a moment."
        />
      </body>
    </html>
  );
}
