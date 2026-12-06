import { Suspense } from "react";
import { LoginForm } from "./login-form";

async function Login({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : "/app";
  const error = sp.error === "no_account" ? "That email isn't linked to a client account yet." : sp.error ? "That sign-in link has expired. Please request a new one." : null;
  return (
    <>
      {error && <p role="alert" className="mb-4 text-sm text-danger">{error}</p>}
      <LoginForm next={next} />
    </>
  );
}

export default function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <section className="mx-auto w-full max-w-sm flex-1 px-4 py-20">
      <h1 className="mb-6 text-2xl font-semibold">Sign in</h1>
      <Suspense fallback={null}>
        <Login searchParams={searchParams} />
      </Suspense>
    </section>
  );
}
