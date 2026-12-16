/**
 * Brand study: ask the AI assistants a brand's question set several times and write a report.
 *
 *   pnpm brand:study brands/appointedd.json --mock          # simulated answers, free
 *   pnpm brand:study brands/appointedd.json --dry-run       # show what a live run would cost
 *   pnpm brand:study brands/appointedd.json                 # live, every engine with a key in .env.local
 *   pnpm brand:study --report reports/appointedd-2026-12-16/study.json   # rebuild the report from saved answers
 *
 * Options: --samples N, --engines openai,gemini,perplexity, --max-pounds 30, --concurrency 4, --out DIR,
 *   --extractor claude|openai|gemini (which model reads the answers; BRAND_EXTRACT_MODEL overrides the model)
 * See docs/BRAND_MODE.md.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import {
  createClaudeExtractor,
  createGeminiExtractor,
  createHeuristicExtractor,
  createOpenAIExtractor,
} from "@/lib/analysis/extract";
import { parseBrandConfig } from "@/lib/brand/config";
import { renderBrandReportHtml } from "@/lib/brand/report";
import { type BrandAnswer, type BrandStudy, estimateStudyPence, runBrandStudy } from "@/lib/brand/run";
import { summariseStudy } from "@/lib/brand/summary";
import { engineCostPence, enginesWithKeys, getEngines } from "@/lib/engines";
import { ENGINE_IDS, ENGINE_LABELS, type EngineId } from "@/lib/engines/types";
import { parseEngineEnv } from "@/lib/env";

/** Rough cost of one extraction call with the analysis model, in pence. */
const EXTRACT_PENCE = 0.3;
/** Rough cost of one extraction call with a small OpenAI model (gpt-6-luna), in pence. */
const OPENAI_EXTRACT_PENCE = 0.05;

function writeReport(study: BrandStudy, outDir: string) {
  mkdirSync(outDir, { recursive: true });
  const summary = summariseStudy(study);
  writeFileSync(path.join(outDir, "summary.json"), JSON.stringify(summary, null, 2));
  writeFileSync(path.join(outDir, "report.html"), renderBrandReportHtml(summary));
  const head = summary.killTest ?? summary.headline;
  console.log(
    `\n${summary.brand}: named in ${Math.round(head.share * 100)}% of core answers (likely ${Math.round(head.low * 100)}% to ${Math.round(head.high * 100)}%).`,
  );
  console.log(`Report: ${path.join(outDir, "report.html")}`);
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      mock: { type: "boolean", default: false },
      "dry-run": { type: "boolean", default: false },
      report: { type: "string" },
      samples: { type: "string" },
      engines: { type: "string" },
      "max-pounds": { type: "string", default: "30" },
      concurrency: { type: "string", default: "4" },
      extractor: { type: "string" },
      out: { type: "string" },
    },
  });

  if (values.report) {
    const study = JSON.parse(readFileSync(values.report, "utf8")) as BrandStudy;
    writeReport(study, values.out ?? path.dirname(values.report));
    return;
  }

  const configPath = positionals[0];
  if (!configPath) throw new Error("Usage: pnpm brand:study <brand config .json> [--mock] [--dry-run]");
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  const env = parseEngineEnv({ ...process.env, ...(values.mock ? { MOCK_ENGINES: "1" } : {}) });
  const config = parseBrandConfig(JSON.parse(readFileSync(configPath, "utf8")));
  if (values.samples) config.samples = Number(values.samples);

  const wanted = (values.engines?.split(",").map((e) => e.trim()) ?? config.engines ?? ENGINE_IDS) as EngineId[];
  const bad = wanted.filter((e) => !ENGINE_IDS.includes(e));
  if (bad.length) throw new Error(`Unknown engine(s): ${bad.join(", ")}. Use: ${ENGINE_IDS.join(", ")}`);
  const available = enginesWithKeys(env);
  const dryRun = values["dry-run"];
  // A dry run prices every engine asked for, keys or not, so you can see the cost before opening accounts.
  const engines = dryRun ? wanted : wanted.filter((e) => available.includes(e));
  const missing = wanted.filter((e) => !available.includes(e));
  if (missing.length)
    console.warn(
      `${dryRun ? "No API key set yet" : "Skipping (no API key set)"}: ${missing.map((e) => ENGINE_LABELS[e]).join(", ")}`,
    );
  if (!engines.length) throw new Error("No engines to ask. Add API keys to .env.local, or use --mock.");
  // Which model reads the answers: Claude by default, or OpenAI (cheaper, or when there's no Anthropic key).
  const extractorKind = values.extractor ?? (env.ANTHROPIC_API_KEY ? "claude" : "openai");
  if (!["claude", "openai", "gemini"].includes(extractorKind))
    throw new Error("--extractor must be claude, openai or gemini");
  if (!dryRun && !env.MOCK_ENGINES && extractorKind === "gemini" && !env.GEMINI_API_KEY)
    throw new Error("GEMINI_API_KEY is needed to read the answers with Gemini.");
  if (!dryRun && !env.MOCK_ENGINES && extractorKind === "claude" && !env.ANTHROPIC_API_KEY)
    throw new Error("ANTHROPIC_API_KEY is needed to read the answers with Claude. Use --extractor openai instead.");
  if (!dryRun && !env.MOCK_ENGINES && extractorKind === "openai" && !env.OPENAI_API_KEY)
    throw new Error("OPENAI_API_KEY is needed to read the answers with OpenAI.");
  const extractModel =
    process.env.BRAND_EXTRACT_MODEL ??
    (extractorKind === "openai"
      ? "gpt-6-luna"
      : extractorKind === "gemini"
        ? "gemini-3.5-flash-lite"
        : env.ANALYSIS_MODEL);

  const costOf = (e: EngineId) => engineCostPence(env, e);
  const extractPence = env.MOCK_ENGINES ? 0 : extractorKind === "claude" ? EXTRACT_PENCE : OPENAI_EXTRACT_PENCE;
  const questions = config.questionSets.reduce((s, q) => s + q.questions.length, 0);
  const calls = questions * engines.length * config.samples;
  const estimate = estimateStudyPence(config, engines, costOf, extractPence);
  const budgetPence = Math.round(Number(values["max-pounds"]) * 100);
  console.log(
    `${config.brand.name}: ${questions} questions x ${engines.length} engines (${engines.map((e) => ENGINE_LABELS[e]).join(", ")}) x ${config.samples} = ${calls} answers.`,
  );
  console.log(
    `Estimated cost £${(estimate / 100).toFixed(2)} (cap £${(budgetPence / 100).toFixed(2)}).${env.MOCK_ENGINES ? " Mock answers: free." : ""}`,
  );
  if (dryRun) return;

  const extractor = env.MOCK_ENGINES
    ? createHeuristicExtractor()
    : extractorKind === "gemini"
      ? createGeminiExtractor({ apiKey: env.GEMINI_API_KEY!, model: extractModel, kind: "brand" })
      : extractorKind === "openai"
        ? createOpenAIExtractor({ apiKey: env.OPENAI_API_KEY!, model: extractModel, kind: "brand" })
        : createClaudeExtractor({ model: extractModel, kind: "brand" });
  if (!env.MOCK_ENGINES) console.log(`Answers read by ${extractorKind} (${extractModel}).`);
  // Every answer is appended to answers.jsonl as it arrives, so an interrupted run loses nothing:
  // run the same command again (same --out) and only the missing answers are asked.
  const slug = config.brand.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const outDir =
    values.out ??
    path.join("reports", `${slug}-${new Date().toISOString().slice(0, 10)}${env.MOCK_ENGINES ? "-mock" : ""}`);
  mkdirSync(outDir, { recursive: true });
  const partial = path.join(outDir, "answers.jsonl");
  const previous: BrandAnswer[] = existsSync(partial)
    ? readFileSync(partial, "utf8")
        .split("\n")
        .filter(Boolean)
        .map((l) => JSON.parse(l) as BrandAnswer)
        .filter((a) => a.status !== "error")
    : [];
  if (previous.length) console.log(`Resuming: ${previous.length} answers already saved in ${partial}.`);
  const study = await runBrandStudy(config, engines, {
    previous,
    engines: getEngines(env, engines),
    extractor,
    costOf,
    extractCostPence: extractPence,
    budgetPence,
    concurrency: Number(values.concurrency),
    mock: env.MOCK_ENGINES,
    onProgress: (done, total, a) => {
      appendFileSync(partial, `${JSON.stringify(a)}\n`);
      if (a.status !== "ok") console.warn(`  ${ENGINE_LABELS[a.engine]} ${a.status}: ${a.error}`);
      if (done % 25 === 0 || done === total) console.log(`  ${done}/${total}`);
    },
  });

  writeFileSync(path.join(outDir, "study.json"), JSON.stringify(study, null, 2));
  writeReport(study, outDir);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
