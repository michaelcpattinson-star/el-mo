import { z } from "zod";
import { ENGINE_IDS } from "@/lib/engines/types";

/**
 * Brand mode: measure a national brand (a software company, a retailer, a chain) rather than one
 * local business. No town, no Google Maps: the brand is identified by its names and website, and
 * the questions are written per category. See docs/BRAND_MODE.md.
 */

const Company = z.object({
  name: z.string().min(1),
  website: z.string().optional(),
  /** Other ways the answers may write the name (old names, product names, misspellings). */
  aliases: z.array(z.string().min(1)).default([]),
});

const QuestionSet = z.object({
  id: z.string().regex(/^[a-z0-9_]+$/, "lower case letters, digits and _ only"),
  label: z.string().min(1),
  /**
   * Scored sets count towards the headline share of answers and the kill test. Tracked sets are
   * reported but not scored (e.g. very broad questions the brand cannot realistically win yet).
   */
  scored: z.boolean().default(true),
  /**
   * "recommendation": questions where AI lists options (the default).
   * "brand_facts": questions about the brand itself ("What is X?"), shown as quotes for a person to
   * check for accuracy, never scored.
   */
  kind: z.enum(["recommendation", "brand_facts"]).default("recommendation"),
  questions: z.array(z.string().min(5)).min(1),
});

export const BrandConfigSchema = z
  .object({
    brand: Company,
    /** One line on what the brand sells, for the report. */
    category: z.string().min(1),
    country: z.literal("GB").default("GB"),
    competitors: z.array(Company).default([]),
    questionSets: z.array(QuestionSet).min(1),
    /** How many times each question is asked on each engine. Answers vary run to run, so 3 or more. */
    samples: z.number().int().min(1).max(20).default(3),
    engines: z.array(z.enum(ENGINE_IDS)).optional(),
    /** The agreed success measure: share of answers on the scored sets, on these engines. */
    killTest: z
      .object({
        engines: z.array(z.enum(ENGINE_IDS)).min(1),
        targetShare: z.number().min(0).max(1),
        byMonth: z.number().int().positive().optional(),
      })
      .optional(),
  })
  .superRefine((c, ctx) => {
    const ids = c.questionSets.map((s) => s.id);
    if (new Set(ids).size !== ids.length)
      ctx.addIssue({ code: "custom", path: ["questionSets"], message: "set ids must be unique" });
    if (c.questionSets.some((s) => s.kind === "brand_facts" && s.scored))
      ctx.addIssue({ code: "custom", path: ["questionSets"], message: "brand_facts sets cannot be scored" });
  });

export type BrandConfig = z.infer<typeof BrandConfigSchema>;
export type BrandQuestionSet = BrandConfig["questionSets"][number];
export type BrandCompany = BrandConfig["brand"];

export function parseBrandConfig(json: unknown): BrandConfig {
  const r = BrandConfigSchema.safeParse(json);
  if (!r.success) {
    const lines = r.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`);
    throw new Error(`Invalid brand config:\n${lines.join("\n")}`);
  }
  return r.data;
}
