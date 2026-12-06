import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-lg px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="mt-2 text-muted-foreground">That link may have expired or been mistyped.</p>
      <Link
        href="/"
        className="mt-6 inline-block rounded-lg bg-primary px-4 py-2 font-semibold text-primary-foreground"
      >
        Check your clinic&apos;s AI visibility
      </Link>
    </main>
  );
}
