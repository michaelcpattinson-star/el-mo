import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import { purchasesForEmail } from "@/lib/db/purchase-store";
import { serviceDb } from "@/lib/db/service";
import { requireUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Your reports", robots: { index: false } };

const dateUK = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "");

async function Reports() {
  const { user } = await requireUser("/account");
  // Matched on the email they signed in with, which is the one they paid with.
  const purchases = user.email ? await purchasesForEmail(serviceDb(), user.email) : [];
  return (
    <>
      <p className="label text-xl">Signed in as {user.email}</p>
      <h1 className="mt-4 text-[2.4rem] sm:text-[4rem]">Your reports</h1>
      {purchases.length === 0 ? (
        <p className="mt-8 max-w-2xl text-xl">
          Nothing bought with this email yet. Start with a{" "}
          <Link href="/start" className="font-bold underline decoration-2 underline-offset-4">
            free check
          </Link>
          .
        </p>
      ) : (
        <ul className="mt-10 grid max-w-3xl gap-4" data-testid="purchases">
          {purchases.map((p) => (
            <li key={p.id} className="bubble flex flex-wrap items-center justify-between gap-4 bg-white p-6 outline outline-[3px] outline-[var(--ink)]">
              <span>
                <span className="block text-2xl font-extrabold">{p.business.name}</span>
                <span className="block text-lg">Full AI comparison · {dateUK(p.paid_at)}</span>
              </span>
              {p.paid_run_id ? (
                <Link href={`/results/${p.paid_run_id}`} className="label text-lg underline decoration-2 underline-offset-4">
                  Open report
                </Link>
              ) : (
                <span className="label text-lg">Starting…</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function AccountPage() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
      <Suspense fallback={<PageSkeleton />}>
        <Reports />
      </Suspense>
    </section>
  );
}
