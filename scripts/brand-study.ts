/**
 * Brand study: ask the AI assistants a brand's question set several times and write a report.
 *
 *   pnpm brand:study brands/appointedd.json --mock          # simulated answers, free
 *   pnpm brand:study brands/appointedd.json --dry-run       # show what a live run would cost
 *   pnpm brand:study brands/appointedd.json                 # live, every engine with a key in .env.local
 *   pnpm brand:study --report reports/appointedd-2026-12-16/study.json   # rebuild the report from saved answers
 *
 * Options: --samples N, --engine-samples grok=1,claude=1 (fewer asks on some engines), --engines openai,gemini,perplexity, --max-pounds 30, --concurrency 4, --out DIR,
 *   --extractor claude|openai (which model reads the answers; BRAND_EXTRACT_MODEL overrides the model)
 * See docs/BRAND_MODE.md.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { createClaudeExtractor, createHeuristicExtractor, createOpenAIExtractor } from "@/lib/analysis/extract";
import { parseBrandConfig } from "@/lib/brand/config";
import { renderBrandReportHtml } from "@/lib/brand/report";
import { brandTasks, type BrandStudy, estimateStudyPence, runBrandStudy } from "@/lib/brand/run";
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
  console.log(`\n${summary.brand}: named in ${Math.round(head.share * 100)}% of core answers (likely ${Math.round(head.low * 100)}% to ${Math.round(head.high * 100)}%).`);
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
      "engine-samples": { type: "string" },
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
  if (values["engine-samples"]) {
    config.engineSamples = { ...config.engineSamples };
    for (const pair of values["engine-samples"].split(",")) {
      const [e, n] = pair.split("=").map((x) => x.trim());
      if (!ENGINE_IDS.includes(e as EngineId) || !(Number(n) >= 1)) throw new Error(`Bad --engine-samples entry: ${pair}. Use e.g. grok=1`);
      config.engineSamples[e as EngineId] = Number(n);
    }
  }

  const wanted = (values.engines?.split(",").map((e) => e.trim()) ?? config.engines ?? ENGINE_IDS) as EngineId[];
  const bad = wanted.filter((e) => !ENGINE_IDS.includes(e));
  if (bad.length) throw new Error(`Unknown engine(s): ${bad.join(", ")}. Use: ${ENGINE_IDS.join(", ")}`);
  const available = enginesWithKeys(env);
  const dryRun = values["dry-run"];
  // A dry run prices every engine asked for, keys or not, so you can see the cost before opening accounts.
  const engines = dryRun ? wanted : wanted.filter((e) => available.includes(e));
  const missing = wanted.filter((e) => !available.includes(e));
  if (missing.length) console.warn(`${dryRun ? "No API key set yet" : "Skipping (no API key set)"}: ${missing.map((e) => ENGINE_LABELS[e]).join(", ")}`);
  if (!engines.length) throw new Error("No engines to ask. Add API keys to .env.local, or use --mock.");
  // Which model reads the answers: Claude by default, or OpenAI (cheaper, or when there's no Anthropic key).
  const extractorKind = values.extractor ?? (env.ANTHROPIC_API_KEY ? "claude" : "openai");
  if (!["claude", "openai"].includes(extractorKind)) throw new Error("--extractor must be claude or openai");
  if (!dryRun && !env.MOCK_ENGINES && extractorKind === "claude" && !env.ANTHROPIC_API_KEY)
    throw new Error("ANTHROPIC_API_KEY is needed to read the answers with Claude. Use --extractor openai instead.");
  if (!dryRun && !env.MOCK_ENGINES && extractorKind === "openai" && !env.OPENAI_API_KEY)
    throw new Error("OPENAI_API_KEY is needed to read the answers with OpenAI.");
  const extractModel = process.env.BRAND_EXTRACT_MODEL ?? (extractorKind === "openai" ? "gpt-6-luna" : env.ANALYSIS_MODEL);

  const costOf = (e: EngineId) => engineCostPence(env, e);
  const extractPence = env.MOCK_ENGINES ? 0 : extractorKind === "openai" ? OPENAI_EXTRACT_PENCE : EXTRACT_PENCE;
  const questions = config.questionSets.reduce((s, q) => s + q.questions.length, 0);
  const calls = brandTasks(config, engines).length;
  const estimate = estimateStudyPence(config, engines, costOf, extractPence);
  const budgetPence = Math.round(Number(values["max-pounds"]) * 100);
  console.log(
    `${config.brand.name}: ${questions} questions x ${engines.length} engines (${engines.map((e) => ENGINE_LABELS[e]).join(", ")}) x ${config.samples}${config.engineSamples ? " (fewer on some engines)" : ""} = ${calls} answers.`,
  );
  console.log(`Estimated cost £${(estimate / 100).toFixed(2)} (cap £${(budgetPence / 100).toFixed(2)}).${env.MOCK_ENGINES ? " Mock answers: free." : ""}`);
  if (dryRun) return;

  const extractor = env.MOCK_ENGINES
    ? createHeuristicExtractor()
    : extractorKind === "openai"
      ? createOpenAIExtractor({ apiKey: env.OPENAI_API_KEY!, model: extractModel, kind: "brand" })
      : createClaudeExtractor({ model: extractModel, kind: "brand" });
  if (!env.MOCK_ENGINES) console.log(`Answers read by ${extractorKind} (${extractModel}).`);
  const study = await runBrandStudy(config, engines, {
    engines: getEngines(env, engines),
    extractor,
    costOf,
    extractCostPence: extractPence,
    budgetPence,
    concurrency: Number(values.concurrency),
    mock: env.MOCK_ENGINES,
    onProgress: (done, total, a) => {
      if (a.status !== "ok") console.warn(`  ${ENGINE_LABELS[a.engine]} ${a.status}: ${a.error}`);
      if (done % 25 === 0 || done === total) console.log(`  ${done}/${total}`);
    },
  });

  const slug = config.brand.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const outDir = values.out ?? path.join("reports", `${slug}-${study.startedAt.slice(0, 10)}${study.mock ? "-mock" : ""}`);
  mkdirSync(outDir, { recursive: true });
  writeFileSync(path.join(outDir, "study.json"), JSON.stringify(study, null, 2));
  printCosts(study);
  writeReport(study, outDir);
}

/** Real spend per engine, so pricing can be based on what runs actually cost. */
function printCosts(study: BrandStudy) {
  if (study.mock) return;
  console.log("\nCost per engine (measured where the provider reported usage):");
  for (const e of study.engines) {
    const rows = study.answers.filter((a) => a.engine === e);
    if (!rows.length) continue;
    const pence = rows.reduce((s, a) => s + a.costPence, 0);
    const measured = rows.filter((a) => a.costMeasured).length;
    const tokens = rows.reduce((s, a) => s + (a.usage ? a.usage.inputTokens + (a.usage.cachedInputTokens ?? 0) : 0), 0);
    const searches = rows.reduce((s, a) => s + (a.usage?.searches ?? 0), 0);
    console.log(
      `  ${ENGINE_LABELS[e].padEnd(10)} ${rows.length} answers, £${(pence / 100).toFixed(2)} (${(pence / rows.length).toFixed(1)}p each, ${measured} measured), ` +
        `avg ${Math.round(tokens / Math.max(1, measured))} input tokens, ${(searches / Math.max(1, measured)).toFixed(1)} searches`,
    );
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
