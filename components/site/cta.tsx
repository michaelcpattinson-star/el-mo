import Link from "next/link";

export function PrimaryCta({
  href = "/start",
  children = "Get your free check",
  inverse = false,
}: {
  href?: string;
  children?: React.ReactNode;
  inverse?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`inline-flex min-h-13 items-center px-6 py-3.5 text-lg font-semibold ${
        inverse ? "bg-white text-[var(--ink)] hover:bg-neutral-100" : "bg-[var(--ink)] text-white hover:bg-black"
      }`}
    >
      {children}
    </Link>
  );
}

export function SecondaryCta({ href, children, inverse = false }: { href: string; children: React.ReactNode; inverse?: boolean }) {
  return (
    <Link href={href} className={`text-lg underline underline-offset-4 hover:no-underline ${inverse ? "text-white" : ""}`}>
      {children}
    </Link>
  );
}
