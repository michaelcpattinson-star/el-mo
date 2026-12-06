import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Does ChatGPT recommend your clinic? | AskedFor", template: "%s | AskedFor" },
  description: "Free AI visibility check for UK dental and aesthetics clinics.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
