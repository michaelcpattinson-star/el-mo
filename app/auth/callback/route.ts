import { type NextRequest, NextResponse } from "next/server";
import { userDb } from "@/lib/supabase/server";

/** Magic-link landing: swap the one-time code for a session cookie. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const next = request.nextUrl.searchParams.get("next") ?? "/app";
  const safeNext = next.startsWith("/app") || next.startsWith("/admin") || next.startsWith("/account") ? next : "/app";
  if (code) {
    const db = await userDb();
    const { error } = await db.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(safeNext, request.url));
  }
  return NextResponse.redirect(new URL("/login?error=expired", request.url));
}
