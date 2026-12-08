import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import type { DraftContext } from "./context";

export type DraftKind = "faq_page" | "gbp_description" | "gbp_post" | "review_request" | "outreach";

export interface FixDraftInput {
  kind: DraftKind;
  title: string;
  content: string;
  reason: string;
}

export interface Drafter {
  draft(ctx: DraftContext): Promise<FixDraftInput[]>;
}

const DraftSchema = z.object({
  faq: z.object({
    reason: z.string(),
    items: z.array(z.object({ question: z.string(), answer: z.string() })),
  }),
  gbpDescription: z.object({ reason: z.string(), text: z.string() }),
  gbpPost: z.object({ reason: z.string(), text: z.string() }),
  reviewRequest: z.object({ reason: z.string(), subject: z.string(), body: z.string() }),
  outreach: z.array(z.object({ site: z.string(), reason: z.string(), email: z.string() })),
});

const SYSTEM = `You write the monthly fixes for a UK private dental or aesthetics clinic that wants AI assistants (ChatGPT, Gemini, Perplexity, Claude, Grok) to recommend it. You get the clinic's tracking data: the web searches the assistants ran before answering patient questions, the questions where the clinic was not named, the clinics named instead, and the sites the assistants quoted.

Write in plain British English. No marketing fluff, no superlatives ("best", "leading", "world-class"), no em dashes.

Never invent facts about the clinic: prices, names of clinicians, registrations, opening hours, treatments offered, years in business, awards, numbers of patients. Where a fact is needed, write a [BRACKETED PLACEHOLDER] such as [PRICE FOR ONE AREA] or [DENTIST NAME AND GDC NUMBER] for the clinic to fill in.

faq: 6 to 10 questions taken from the searches and missed questions, phrased the way a patient asks. Each answer opens with a sentence that answers the question directly and names the clinic and town, then adds one or two plain facts (placeholders where needed). These get quoted by AI assistants, so be specific and factual.
gbpDescription: a Google Business Profile description under 700 characters naming the town and the treatments patients search for. No phone numbers or links.
gbpPost: a short Google Business Profile update (under 1,000 characters) on one treatment patients searched for this month.
reviewRequest: an email asking for a Google review, to send to EVERY patient after a visit. Never only happy patients (that is review gating and is unlawful under UK consumer law) and never offer anything in return. Use [GOOGLE REVIEW LINK] and [FIRST NAME].
outreach: for up to 3 of the quoted sites that are directories, local guides, review sites or local news, a short polite email asking to be listed or corrected there. Skip sites that are a competitor's own website. Use [YOUR NAME] and the clinic name. If none fit, return an empty list.
Each reason: one sentence saying which data led to it, e.g. "ChatGPT searched 'emergency dentist Harrogate' 4 times and named Harbour Dental, not you."`;

function contextText(ctx: DraftContext): string {
  const lines = [
    `Clinic: ${ctx.clinic.name}, ${ctx.clinic.town} (${ctx.clinic.type})${ctx.clinic.website ? `, ${ctx.clinic.website}` : ""}`,
    `Searches the assistants ran (count):\n${ctx.topSearches.map((s) => `- ${s.query} (${s.count})`).join("\n") || "- none recorded"}`,
    `Questions where the clinic was not named:\n${ctx.missedQuestions.map((q) => `- ${q}`).join("\n") || "- none"}`,
    `Clinics named instead (count):\n${ctx.competitors.map((c) => `- ${c.name} (${c.count})`).join("\n") || "- none"}`,
    `Sites quoted in answers that named others but not the clinic (count):\n${ctx.quotedSites.map((s) => `- ${s.domain} (${s.count})`).join("\n") || "- none"}`,
  ];
  return lines.join("\n\n");
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Turn the model's structured output into stored drafts. Exported for tests. */
export function toDrafts(ctx: DraftContext, out: z.infer<typeof DraftSchema>): FixDraftInput[] {
  const { name, town } = ctx.clinic;
  const faqHtml = [
    `<h1>Questions patients ask | ${esc(name)}, ${esc(town)}</h1>`,
    ...out.faq.items.slice(0, 10).map((i) => `<h2>${esc(i.question)}</h2>\n<p>${esc(i.answer)}</p>`),
  ].join("\n\n");
  const drafts: FixDraftInput[] = [
    { kind: "faq_page", title: "FAQ page answering this month's searches", content: faqHtml, reason: out.faq.reason },
    {
      kind: "gbp_description",
      title: "Google Business Profile description",
      content: out.gbpDescription.text.slice(0, 750),
      reason: out.gbpDescription.reason,
    },
    {
      kind: "gbp_post",
      title: "Google Business Profile post",
      content: out.gbpPost.text.slice(0, 1500),
      reason: out.gbpPost.reason,
    },
    {
      kind: "review_request",
      title: "Review request email (send to every patient)",
      content: `Subject: ${out.reviewRequest.subject}\n\n${out.reviewRequest.body}`,
      reason: out.reviewRequest.reason,
    },
    ...out.outreach.slice(0, 3).map((o) => ({
      kind: "outreach" as const,
      title: `Get listed on ${o.site}`,
      content: o.email,
      reason: o.reason,
    })),
  ];
  return drafts.filter((d) => d.content.trim());
}

export function createClaudeDrafter(opts: { model: string; client?: Anthropic }): Drafter {
  const client = opts.client ?? new Anthropic();
  return {
    async draft(ctx) {
      const res = await client.messages.parse({
        model: opts.model,
        max_tokens: 8000,
        output_config: { format: zodOutputFormat(DraftSchema) },
        system: SYSTEM,
        messages: [{ role: "user", content: contextText(ctx) }],
      });
      if (res.stop_reason === "refusal") throw new Error("drafting refused");
      if (!res.parsed_output) throw new Error(`drafting returned no parsable output (stop: ${res.stop_reason})`);
      return toDrafts(ctx, res.parsed_output);
    },
  };
}

/** Template drafter for mock mode and tests: no AI call, same shape. */
export function createTemplateDrafter(): Drafter {
  return {
    async draft(ctx) {
      const { name, town } = ctx.clinic;
      const top = ctx.topSearches[0]?.query ?? `private dentist ${town}`;
      const questions = (
        ctx.missedQuestions.length ? ctx.missedQuestions : [`Who is a good private dentist in ${town}?`]
      ).slice(0, 6);
      return toDrafts(ctx, {
        faq: {
          reason: `${ctx.missedQuestions.length} patient questions did not name you.`,
          items: questions.map((q) => ({
            question: q,
            answer: `${name} in ${town} [ANSWER IN ONE PLAIN SENTENCE, THEN ONE FACT].`,
          })),
        },
        gbpDescription: {
          reason: `Patients' AI searches mention "${top}".`,
          text: `${name} is a private clinic in ${town} offering [TREATMENTS]. [ONE LINE ON WHO TREATS PATIENTS].`,
        },
        gbpPost: {
          reason: `"${top}" was the most common search.`,
          text: `[TREATMENT] at ${name}, ${town}: [WHAT IT IS, PRICE FROM, HOW TO BOOK].`,
        },
        reviewRequest: {
          reason: "Reviews feed the profiles these assistants read.",
          subject: `How was your visit to ${name}?`,
          body: `Hi [FIRST NAME],\n\nThank you for visiting ${name}. Would you leave us a Google review? It helps other people in ${town} choose a clinic.\n\n[GOOGLE REVIEW LINK]\n\nThank you,\n[YOUR NAME]`,
        },
        outreach: ctx.quotedSites.slice(0, 2).map((s) => ({
          site: s.domain,
          reason: `${s.domain} was quoted ${s.count} times in answers that named other clinics.`,
          email: `Hello,\n\n${name} is a private clinic in ${town}. Could we be listed on ${s.domain}? Our details are [ADDRESS, PHONE, WEBSITE].\n\nThank you,\n[YOUR NAME]`,
        })),
      });
    },
  };
}
