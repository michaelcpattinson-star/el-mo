import Link from "next/link";

export function PrimaryCta({ href = "/start", children = "Get your free check" }: { href?: string; children?: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[var(--ink-green)] px-6 text-[1.02rem] font-semibold text-[var(--primary-foreground)] shadow-[0_3px_0_#000] transition-transform hover:-translate-y-0.5 active:translate-y-0"
    >
      {children} <span aria-hidden>→</span>
    </Link>
  );
}

export function SecondaryCta({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-12 items-center rounded-full border-2 border-foreground px-6 text-[1.02rem] font-semibold hover:bg-foreground hover:text-background"
    >
      {children}
    </Link>
  );
}
