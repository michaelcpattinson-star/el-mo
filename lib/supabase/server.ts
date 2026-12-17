import "server-only";
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

/** Supabase client acting as the signed-in user, so row-level security applies. New per request. */
export async function userDb(): Promise<SupabaseClient> {
  const store = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Called from a server component, where cookies are read-only. proxy.ts refreshes the session instead.
        }
      },
    },
  });
}

export const isAdmin = (user: User | null) => user?.app_metadata?.role === "admin";

export async function currentUser(): Promise<{ db: SupabaseClient; user: User | null }> {
  const db = await userDb();
  const { data } = await db.auth.getUser();
  return { db, user: data.user };
}

/** Admin pages and actions: signed-in admin or redirect to login. */
export async function requireAdmin() {
  const { db, user } = await currentUser();
  if (!user) redirect("/login?next=/admin");
  if (!isAdmin(user)) redirect("/app");
  return { db, user };
}

/** Signed-in user, for pages any login can see (a buyer's reports). */
export async function requireUser(next: string) {
  const { db, user } = await currentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return { db, user };
}

/** Client dashboard: signed-in user linked to a client. */
export async function requireClientUser() {
  const { db, user } = await currentUser();
  if (!user) redirect("/login?next=/app");
  if (isAdmin(user)) redirect("/admin");
  const link = await db.from("client_user").select("client_id").eq("auth_user_id", user.id).maybeSingle();
  if (link.error) throw new Error(`load client link: ${link.error.message}`);
  // Not a monthly client: buyers of one-off reports have their own page.
  if (!link.data) redirect("/account");
  return { db, user, clientId: link.data.client_id as string };
}
