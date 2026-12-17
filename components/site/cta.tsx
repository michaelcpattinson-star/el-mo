import Link from "next/link";

export function PrimaryCta({ href = "/start", children = "Get your free check" }: { href?: string; children?: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="label inline-flex min-h-14 items-center rounded-full bg-[var(--c-pink)] px-8 text-xl text-black transition-transform hover:-rotate-2 hover:scale-105"
    >
      {children}
    </Link>
  );
}

export function SecondaryCta({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="label inline-flex min-h-14 items-center rounded-full border-2 border-white px-8 text-xl hover:bg-white hover:text-black"
    >
      {children}
    </Link>
  );
}
