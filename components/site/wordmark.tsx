/** The AskedFor wordmark: heavy lowercase, with the "for" in pink. */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`big text-[1.7rem] sm:text-[2rem] lowercase leading-none ${className}`}>
      asked<span className="text-[var(--c-pink)]">for</span>
    </span>
  );
}
