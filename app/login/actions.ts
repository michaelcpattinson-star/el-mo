"use server";

import { z } from "zod";
import { userDb } from "@/lib/supabase/server";

export interface LoginState {
  sent: boolean;
  error: string | null;
}

/** Send a magic link. Only existing users (invited clients, buyers) can sign in: no self sign-up. */
export async function sendMagicLink(_prev: LoginState, form: FormData): Promise<LoginState> {
  const email = z.email().safeParse(String(form.get("email") ?? "").trim().toLowerCase());
  if (!email.success) return { sent: false, error: "Please enter a valid email address." };
  const next = String(form.get("next") ?? "/app");
  const safeNext = next.startsWith("/app") || next.startsWith("/admin") || next.startsWith("/account") ? next : "/app";
  const db = await userDb();
  const appUrl = process.env.APP_URL ?? "http://localhost:3000";
  const { error } = await db.auth.signInWithOtp({
    email: email.data,
    options: { shouldCreateUser: false, emailRedirectTo: `${appUrl}/auth/callback?next=${encodeURIComponent(safeNext)}` },
  });
  // Don't reveal whether an account exists.
  if (error && !/signups not allowed|user not found/i.test(error.message)) {
    console.error(JSON.stringify({ msg: "magic link failed", err: error.message }));
    return { sent: false, error: "We couldn't send the link just now. Please try again." };
  }
  return { sent: true, error: null };
}
