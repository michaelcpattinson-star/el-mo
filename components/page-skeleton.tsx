/** Placeholder blocks while a page streams in. Announced once to screen readers. */
export function PageSkeleton({ label = "Loading" }: { label?: string }) {
  return (
    <div aria-busy="true" aria-live="polite" className="space-y-4">
      <span className="sr-only">{label}…</span>
      <div className="h-8 w-2/3 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
      <div className="h-4 w-1/3 animate-pulse rounded bg-muted motion-reduce:animate-none" />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="h-28 animate-pulse rounded-card bg-muted motion-reduce:animate-none" />
        <div className="h-28 animate-pulse rounded-card bg-muted motion-reduce:animate-none" />
      </div>
      <div className="h-64 animate-pulse rounded-card bg-muted motion-reduce:animate-none" />
    </div>
  );
}
