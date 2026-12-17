/** A hand-drawn loop around whatever sits inside it: the "that's you" mark used across the site. */
export function Circled({ children, color = "var(--coral)" }: { children: React.ReactNode; color?: string }) {
  return (
    <span className="relative inline-block whitespace-nowrap">
      {children}
      <svg
        aria-hidden
        viewBox="0 0 200 60"
        preserveAspectRatio="none"
        className="pointer-events-none absolute -left-[7%] -top-[30%] h-[160%] w-[114%] overflow-visible"
      >
        <path
          pathLength={1}
          className="draw-on"
          d="M150 8C113 1 48 2 20 14 0 23 4 44 36 52c38 9 112 8 145-6 22-10 16-31-14-38-23-5-68-6-104 1"
          fill="none"
          stroke={color}
          strokeWidth="3.2"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </span>
  );
}

/** A short hand-drawn arrow, curving down-right. */
export function Arrow({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 80 60" className={className}>
      <path
        d="M6 8c18-4 44 2 54 30M48 30l12 10 6-15"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
