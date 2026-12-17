/** The AskedFor wordmark: the name in a small orange speech bubble. */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`bubble big inline-block bg-[var(--orange)] px-4 py-2 text-lg text-[var(--ink)] sm:text-xl ${className}`}>
      AskedFor
    </span>
  );
}
