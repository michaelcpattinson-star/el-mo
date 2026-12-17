export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`font-display text-[1.45rem] leading-none tracking-[-0.045em] ${className}`}>
      Asked<span className="marker">For</span>
    </span>
  );
}
