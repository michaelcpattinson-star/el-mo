import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { renderPrompt } from "@/lib/runs/execute";
import type { LoadedRun, RunRepo } from "@/lib/runs/repo";
import { must } from "./service";

const RunRow = z.object({
  id: z.string(),
  type: z.enum(["free_check", "baseline", "weekly"]),
  status: z.string(),
  business: z.object({
    id: z.string(),
    name: z.string(),
    town: z.string(),
    website: z.string().nullable(),
    vertical: z.string(),
  }),
});
const PromptRow = z.object({ id: z.string(), template_text: z.string() });

export function createRunRepo(db: SupabaseClient): RunRepo {
  return {
    async loadRun(runId): Promise<LoadedRun | null> {
      const row = must(
        await db.from("run").select("id, type, status, business:business_id (id, name, town, website, vertical)").eq("id", runId).maybeSingle(),
        "load run",
      );
      if (!row) return null;
      const run = RunRow.parse(row);
      const b = run.business;

      let templates: z.infer<typeof PromptRow>[] = [];
      if (run.type !== "free_check") {
        // Client-specific prompts win; fall back to the vertical's tracking templates.
        const client = must(await db.from("client").select("id").eq("business_id", b.id).maybeSingle(), "load client");
        if (client) {
          templates = z.array(PromptRow).parse(
            must(await db.from("prompt").select("id, template_text").eq("client_id", client.id).eq("active", true), "load client prompts"),
          );
        }
      }
      if (templates.length === 0) {
        const kind = run.type === "free_check" ? "free_check" : "tracking";
        templates = z.array(PromptRow).parse(
          must(
            await db
              .from("prompt")
              .select("id, template_text")
              .is("client_id", null)
              .eq("vertical", b.vertical)
              .eq("kind", kind)
              .eq("active", true)
              .order("created_at"),
            "load template prompts",
          ),
        );
      }
      return {
        run: { id: run.id, type: run.type, status: run.status },
        business: b,
        prompts: templates.map((t) => ({ id: t.id, text: renderPrompt(t.template_text, b.town) })),
      };
    },

    async markRunning(runId) {
      must(await db.from("run").update({ status: "running", started_at: new Date().toISOString() }).eq("id", runId), "mark running");
    },

    async saveAnswer(input) {
      const answer = must(
        await db
          .from("answer")
          .insert({
            run_id: input.runId,
            prompt_id: input.promptId,
            prompt_text: input.promptText,
            engine: input.engine,
            model_version: input.model,
            raw_text: input.rawText,
            citations: input.citations,
            search_queries: input.searchQueries,
            status: input.status,
            error: input.error,
            cost_pence: Math.round(input.costPence),
          })
          .select("id")
          .single(),
        "save answer",
      );
      if (!answer) throw new Error("save answer: no row returned");
      if (input.mentions.length > 0) {
        must(
          await db.from("mention").insert(
            input.mentions.map((m) => ({
              answer_id: answer.id,
              entity_name: m.entityName,
              position: m.position,
              is_target: m.isTarget,
              matched_business_id: m.isTarget ? input.targetBusinessId : null,
            })),
          ),
          "save mentions",
        );
      }
    },

    async finishRun(runId, outcome) {
      const snapshot = (engine: string | null, s: typeof outcome.overall) => ({
        run_id: runId,
        engine,
        mention_rate: s.mentionRate,
        score: s.score,
        answers_ok: s.answersOk,
        answers_total: s.answersTotal,
      });
      must(
        await db.from("score_snapshot").upsert(
          [snapshot(null, outcome.overall), ...Object.entries(outcome.byEngine).map(([e, s]) => snapshot(e, s!))],
          { onConflict: "run_id,engine" },
        ),
        "save scores",
      );
      must(
        await db
          .from("run")
          .update({ status: outcome.status, finished_at: new Date().toISOString(), api_cost_pence: Math.round(outcome.costPence) })
          .eq("id", runId),
        "finish run",
      );
    },
  };
}
