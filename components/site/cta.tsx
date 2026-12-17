import Link from "next/link";

/** Buttons are speech bubbles too. */
export function PrimaryCta({
  href = "/start",
  children = "Get your free check",
  dark = false,
}: {
  href?: string;
  children?: React.ReactNode;
  dark?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`bubble label inline-flex min-h-14 items-center px-7 text-xl transition-transform hover:-translate-y-1 ${
        dark ? "bg-[var(--ink)] text-white" : "bg-[var(--orange)] text-[var(--ink)]"
      }`}
    >
      {children}
    </Link>
  );
}

export function SecondaryCta({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="label inline-flex min-h-14 items-center px-2 text-xl underline decoration-[3px] underline-offset-[6px] hover:no-underline">
      {children}
    </Link>
  );
}
