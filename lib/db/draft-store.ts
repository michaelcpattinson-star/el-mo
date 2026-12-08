import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { buildDraftContext, type DraftAnswer, type DraftContext } from "@/lib/drafts/context";
import type { FixDraftInput } from "@/lib/drafts/generate";
import { must } from "./service";

export interface FixDraftRow {
  id: string;
  client_id: string;
  month: string;
  kind: FixDraftInput["kind"];
  title: string;
  content: string;
  reason: string;
  status: "draft" | "approved" | "rejected";
  created_at: string;
  emailed_at: string | null;
}

/** Guess the clinic type from its name. Only steers the wording of drafts. */
export const clinicTypeFromName = (name: string): "dental" | "aesthetics" =>
  /aesthetic|skin|beauty|botox|filler|cosmetic clinic|medispa|laser/i.test(name) &&
  !/dental|dentist|teeth|smile/i.test(name)
    ? "aesthetics"
    : "dental";

/** The client's latest finished tracking run, boiled down for the drafter. Null when there is no run yet. */
export async function loadDraftContext(db: SupabaseClient, clientId: string): Promise<DraftContext | null> {
  const overview = must(
    await db
      .from("client_overview")
      .select("business_id, business_name, town, last_run_id")
      .eq("id", clientId)
      .maybeSingle(),
    "load client",
  );
  if (!overview?.last_run_id) return null;
  const business = must(
    await db.from("business").select("website").eq("id", overview.business_id).maybeSingle(),
    "load business",
  );
  const rows = must(
    await db
      .from("answer")
      .select("engine, prompt_text, status, search_queries, citations, mention(entity_name, is_target)")
      .eq("run_id", overview.last_run_id),
    "load answers",
  );
  const answers: DraftAnswer[] = (rows ?? []).map((a) => ({
    engine: a.engine,
    promptText: a.prompt_text,
    status: a.status,
    searchQueries: (a.search_queries ?? []) as string[],
    citations: (a.citations ?? []) as DraftAnswer["citations"],
    mentions: ((a.mention ?? []) as { entity_name: string; is_target: boolean }[]).map((m) => ({
      entityName: m.entity_name,
      isTarget: m.is_target,
    })),
  }));
  return buildDraftContext(
    {
      name: overview.business_name,
      town: overview.town,
      type: clinicTypeFromName(overview.business_name),
      website: business?.website ?? null,
    },
    answers,
  );
}

/** Replace this month's undecided drafts with a fresh set. Approved or rejected drafts are kept. */
export async function saveDrafts(
  db: SupabaseClient,
  clientId: string,
  month: string,
  drafts: FixDraftInput[],
): Promise<number> {
  must(
    await db.from("fix_draft").delete().eq("client_id", clientId).eq("month", month).eq("status", "draft"),
    "clear drafts",
  );
  if (drafts.length === 0) return 0;
  must(
    await db
      .from("fix_draft")
      .insert(
        drafts.map((d) => ({
          client_id: clientId,
          month,
          kind: d.kind,
          title: d.title,
          content: d.content,
          reason: d.reason,
        })),
      ),
    "save drafts",
  );
  return drafts.length;
}

/** What the approval email needs: the draft and every login on the client's account. */
export async function loadApprovedDraft(db: SupabaseClient, id: string) {
  const draft = must(
    await db
      .from("fix_draft")
      .select("id, client_id, kind, title, content, reason, status, emailed_at")
      .eq("id", id)
      .maybeSingle(),
    "load draft",
  );
  if (!draft) return null;
  const users = must(
    await db.from("client_user").select("email").eq("client_id", draft.client_id),
    "load client users",
  );
  const name = must(
    await db.from("client_overview").select("business_name").eq("id", draft.client_id).maybeSingle(),
    "load client name",
  );
  return {
    ...(draft as Omit<FixDraftRow, "month" | "created_at">),
    businessName: (name?.business_name as string | undefined) ?? "your clinic",
    recipients: (users ?? []).map((u) => u.email as string).filter(Boolean),
  };
}

export async function markDraftEmailed(db: SupabaseClient, id: string) {
  must(await db.from("fix_draft").update({ emailed_at: new Date().toISOString() }).eq("id", id), "mark emailed");
}
