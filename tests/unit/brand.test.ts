import { describe, expect, it, vi } from "vitest";
import { createHeuristicExtractor } from "@/lib/analysis/extract";
import { parseBrandConfig } from "@/lib/brand/config";
import { classify, isSameCompany } from "@/lib/brand/match";
import { renderBrandReportHtml } from "@/lib/brand/report";
import { brandTasks, estimateStudyPence, runBrandStudy, type BrandStudy } from "@/lib/brand/run";
import { clusterShare, wilson } from "@/lib/brand/stats";
import { citationDomain, summariseStudy } from "@/lib/brand/summary";
import { createMockAdapter } from "@/lib/engines/mock";
import { createOpenAIAdapter } from "@/lib/engines/openai";
import { type EngineAdapter, EngineError, searchLocation } from "@/lib/engines/types";
import appointedd from "../../brands/appointedd.json";

const config = parseBrandConfig({
  brand: { name: "Appointedd", website: "https://www.appointedd.com" },
  category: "Booking software",
  competitors: [
    { name: "JRNI", website: "https://www.jrni.com", aliases: ["BookingBug"] },
    { name: "Acuity Scheduling", aliases: ["Squarespace Scheduling"] },
    { name: "Square Appointments", aliases: ["Square"] },
    { name: "Microsoft Bookings" },
  ],
  samples: 2,
  killTest: { engines: ["openai", "gemini"], targetShare: 0.4 },
  questionSets: [
    { id: "core", label: "Core", questions: ["Best retail booking software?", "Best enterprise scheduling?"] },
    { id: "broad", label: "Broad", scored: false, questions: ["Best booking app?"] },
    { id: "facts", label: "Facts", scored: false, kind: "brand_facts", questions: ["What is Appointedd?"] },
  ],
});

/** An engine that names the brand in the answer to one question only, so shares are known exactly. */
function scriptedEngine(id: "openai" | "gemini"): EngineAdapter {
  return {
    id,
    async ask(prompt) {
      const names = prompt.startsWith("Best retail") ? ["Appointedd", "JRNI"] : ["BookingBug", "Calendly"];
      return {
        text: names.map((n, i) => `${i + 1}. **${n}**`).join("\n"),
        citations: [{ url: "https://www.g2.com/categories/scheduling", title: "G2" }],
        searchQueries: ["best booking software uk"],
        model: `test-${id}`,
        costPence: 2,
      };
    },
  };
}

describe("brand config", () => {
  it("fills defaults and parses the Appointedd config", () => {
    expect(config.country).toBe("GB");
    expect(config.questionSets[0].scored).toBe(true);
    const a = parseBrandConfig(appointedd);
    expect(a.brand.name).toBe("Appointedd");
    expect(a.questionSets.filter((s) => s.scored).flatMap((s) => s.questions).length).toBe(30);
  });
  it("rejects scored brand-fact sets and duplicate set ids", () => {
    const base = { brand: { name: "X" }, category: "c" };
    expect(() =>
      parseBrandConfig({ ...base, questionSets: [{ id: "f", label: "F", kind: "brand_facts", scored: true, questions: ["What is X?"] }] }),
    ).toThrow(/cannot be scored/);
    expect(() =>
      parseBrandConfig({
        ...base,
        questionSets: [
          { id: "a", label: "A", questions: ["What is best?"] },
          { id: "a", label: "B", questions: ["What is good?"] },
        ],
      }),
    ).toThrow(/unique/);
  });
});

describe("brand matching", () => {
  it("matches by website, whole-word name, alias and close spelling", () => {
    expect(isSameCompany({ name: "Some booking tool", url: "https://appointedd.com/retail" }, config.brand)).toBe(true);
    expect(isSameCompany({ name: "Appointedd Booking Platform" }, config.brand)).toBe(true);
    expect(isSameCompany({ name: "Appointed" }, config.brand)).toBe(true);
    expect(classify({ name: "BookingBug" }, config.brand, config.competitors)).toEqual({ kind: "competitor", name: "JRNI" });
    expect(classify({ name: "Square" }, config.brand, config.competitors)).toEqual({ kind: "competitor", name: "Square Appointments" });
    expect(classify({ name: "Squarespace Scheduling" }, config.brand, config.competitors)).toEqual({
      kind: "competitor",
      name: "Acuity Scheduling",
    });
  });
  it("does not confuse similar names or shared product words", () => {
    expect(isSameCompany({ name: "Appointy" }, config.brand)).toBe(false);
    expect(classify({ name: "Zoho Bookings" }, config.brand, config.competitors)).toEqual({ kind: "other" });
    expect(classify({ name: "Calendly" }, config.brand, config.competitors)).toEqual({ kind: "other" });
  });
});

describe("share statistics", () => {
  it("gives the Wilson interval", () => {
    expect(wilson(0, 0)).toEqual({ share: 0, low: 0, high: 0 });
    const w = wilson(5, 10);
    expect(w.share).toBe(0.5);
    expect(w.low).toBeCloseTo(0.237, 2);
    expect(w.high).toBeCloseTo(0.763, 2);
  });
  it("bootstraps over questions, reproducibly", () => {
    const clusters = [
      { k: 3, n: 3 },
      { k: 0, n: 3 },
      { k: 1, n: 3 },
      { k: 2, n: 3 },
    ];
    const a = clusterShare(clusters, { seed: 1 });
    expect(a).toEqual(clusterShare(clusters, { seed: 1 }));
    expect(a.share).toBe(0.5);
    expect(a.low).toBeLessThan(0.5);
    expect(a.high).toBeGreaterThan(0.5);
    // Every question the same: no uncertainty from which questions were picked.
    const flat = clusterShare([{ k: 1, n: 2 }, { k: 1, n: 2 }, { k: 1, n: 2 }]);
    expect(flat).toEqual({ share: 0.5, low: 0.5, high: 0.5 });
  });
});

describe("brand study run", () => {
  const engines = ["openai", "gemini"] as const;
  const deps = () => ({
    engines: { openai: scriptedEngine("openai"), gemini: scriptedEngine("gemini") },
    extractor: createHeuristicExtractor(),
    costOf: () => 2,
    budgetPence: 10_000,
    sleep: async () => {},
  });

  it("asks every question on every engine the configured number of times", async () => {
    expect(brandTasks(config, [...engines])).toHaveLength(4 * 2 * 2);
    expect(estimateStudyPence(config, [...engines], () => 2, 0.5)).toBe(16 * 2.5);
    const study = await runBrandStudy(config, [...engines], deps());
    expect(study.answers).toHaveLength(16);
    expect(study.skipped).toBe(0);
    const retail = study.answers.find((a) => a.question.startsWith("Best retail"))!;
    expect(retail.targetPosition).toBe(1);
    expect(retail.mentions[1]).toMatchObject({ kind: "competitor", competitor: "JRNI" });
    const other = study.answers.find((a) => a.question.startsWith("Best enterprise"))!;
    expect(other.targetPosition).toBeNull();
    expect(other.mentions.map((m) => m.kind)).toEqual(["competitor", "other"]);
  });

  it("stops at the budget and never counts failures as not named", async () => {
    const study = await runBrandStudy(config, [...engines], { ...deps(), budgetPence: 10, concurrency: 1 });
    expect(study.answers).toHaveLength(5);
    expect(study.skipped).toBe(11);

    const failing: EngineAdapter = {
      id: "gemini",
      ask: vi.fn().mockRejectedValue(new EngineError("gemini", "auth", "bad key")),
    };
    const s2 = await runBrandStudy(config, [...engines], { ...deps(), engines: { openai: scriptedEngine("openai"), gemini: failing } });
    const summary = summariseStudy(s2);
    expect(summary.totals.error).toBe(8);
    expect(summary.errorsByEngine).toEqual({ gemini: 8 });
    // Only ChatGPT answered: core questions are 1 of 2 named, so 50%, not 25%.
    expect(summary.headline.share).toBe(0.5);
    expect(summary.byEngine.gemini!.answers).toBe(0);
  });

  it("summarises share, competitors, sources and brand facts", async () => {
    const study = await runBrandStudy(config, [...engines], deps());
    const s = summariseStudy(study);
    // Scored = core only: retail named every time, enterprise never.
    expect(s.headline).toMatchObject({ share: 0.5, named: 4, answers: 8 });
    expect(s.killTest).toMatchObject({ share: 0.5, target: 0.4 });
    expect(s.avgPositionWhenNamed).toBe(1);
    expect(s.bySet.map((b) => b.id)).toEqual(["core", "broad"]);
    expect(s.questions).toHaveLength(3);
    expect(s.questions[0].byEngine.openai).toEqual({ named: 2, answers: 2 });
    const jrni = s.companies.find((c) => c.name === "JRNI")!;
    expect(jrni).toMatchObject({ listed: true, answers: 8, share: 1 });
    expect(s.companies.find((c) => c.name === "Calendly")).toMatchObject({ listed: false, answers: 4 });
    expect(s.companies.find((c) => c.name === "Microsoft Bookings")).toMatchObject({ answers: 0 });
    expect(s.citedDomains[0]).toMatchObject({ domain: "g2.com", share: 1 });
    expect(s.searchQueries[0]).toEqual({ query: "best booking software uk", count: 12 });
    expect(s.brandFacts[0].answers.map((a) => a.engine)).toEqual(["openai", "gemini"]);
  });

  it("varies mock answers between repeats and names the brand some of the time", async () => {
    const mock = createMockAdapter("openai");
    const loc = { country: "GB" as const };
    const hints = (sample: number) => ({ businessName: "Appointedd", competitors: ["JRNI", "Qudini", "Calendly", "Fresha"], sample });
    const a = await mock.ask("Best retail booking software?", loc, hints(1));
    const b = await mock.ask("Best retail booking software?", loc, hints(2));
    const c = await mock.ask("Best retail booking software?", loc, hints(3));
    expect(new Set([a.text, b.text, c.text]).size).toBeGreaterThan(1);
    expect(a.text).not.toContain("Harbour");
    const facts = await mock.ask("What is Appointedd?", loc, hints(1));
    expect(facts.text).toContain("Appointedd");
  });
});

describe("brand report", () => {
  it("renders an escaped, self-contained page and flags mock data", async () => {
    const study: BrandStudy = await runBrandStudy(config, ["openai"], {
      engines: { openai: scriptedEngine("openai") },
      extractor: createHeuristicExtractor(),
      costOf: () => 0,
      budgetPence: 100,
      mock: true,
    });
    study.config.brand.name = "Appointedd <script>";
    const html = renderBrandReportHtml(summariseStudy(study));
    expect(html).toContain("Sample data.");
    expect(html).toContain("Appointedd &lt;script&gt;");
    expect(html).not.toContain("<script>");
    expect(html).not.toMatch(/<link|src="http/);
    expect(html).toContain("Already met.");
  });
});

describe("national asks", () => {
  it("sends only the country when there is no town", async () => {
    expect(searchLocation({ country: "GB" })).toEqual({ type: "approximate", country: "GB", timezone: "Europe/London" });
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 401 }));
    vi.stubGlobal("fetch", fetchMock);
    await createOpenAIAdapter({ apiKey: "k", model: "m", costPence: 1 })
      .ask("best booking software", { country: "GB" })
      .catch(() => {});
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.tools[0].user_location).toEqual({ type: "approximate", country: "GB", timezone: "Europe/London" });
    vi.unstubAllGlobals();
  });
  it("reads Gemini's redirect links by their title", () => {
    expect(citationDomain({ url: "https://vertexaisearch.cloud.google.com/grounding-api-redirect/abc", title: "capterra.co.uk" })).toBe(
      "capterra.co.uk",
    );
    expect(citationDomain({ url: "https://www.g2.com/x" })).toBe("g2.com");
  });
});
