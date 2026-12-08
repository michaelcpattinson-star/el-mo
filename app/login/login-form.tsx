"use client";

import { useActionState } from "react";
import { sendMagicLink, type LoginState } from "./actions";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(sendMagicLink, { sent: false, error: null });
  if (state.sent) {
    return <p className="rounded-card bg-muted p-4">Check your inbox. If you have an account, we&apos;ve sent you a sign-in link.</p>;
  }
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="next" value={next} />
      <label htmlFor="email" className="block text-sm font-medium">
        Email address
      </label>
      <input id="email" name="email" type="email" required className="w-full rounded-md border border-stone-300 bg-background px-3 py-2" />
      <button type="submit" disabled={pending} className="w-full rounded-md bg-primary px-4 py-3 font-medium text-primary-foreground disabled:opacity-60">
        {pending ? "Sending…" : "Email me a sign-in link"}
      </button>
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
    </form>
  );
}
