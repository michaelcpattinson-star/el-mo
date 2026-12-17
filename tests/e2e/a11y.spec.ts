import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const pages = ["/", "/local", "/brands", "/professional-services", "/agencies", "/start", "/clinics", "/login", "/privacy", "/terms", "/no-such-page"];

for (const path of pages) {
  test(`no WCAG A/AA violations on ${path}`, async ({ page }) => {
    await page.goto(path);
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    const summary = results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
    expect(summary).toEqual([]);
  });
}

const RUN_ID = "11111111-1111-4111-8111-111111111111";

const progress = (n: number) => ({
  openai: { answered: n, failed: 0, total: 10 },
  gemini: { answered: n, failed: 0, total: 10 },
  perplexity: { answered: n, failed: 0, total: 10 },
});

const running = {
  runId: RUN_ID, status: "running", done: false, business: { name: "Smile Dental", town: "Harrogate" },
  progress: progress(4), summary: null, byEngine: {}, competitors: [], example: null, failedEngines: [],
};
const finished = {
  ...running,
  status: "completed",
  done: true,
  progress: progress(10),
  summary: { score: 23.33, mentionRate: 0.2, answersOk: 30, answersTotal: 30, mentionedIn: 6 },
  byEngine: {
    openai: { score: 30, mentionRate: 0.3, answersOk: 10, answersTotal: 10, mentionedIn: 3 },
    gemini: { score: 20, mentionRate: 0.2, answersOk: 10, answersTotal: 10, mentionedIn: 2 },
    perplexity: { score: 10, mentionRate: 0.1, answersOk: 10, answersTotal: 10, mentionedIn: 1 },
  },
  competitors: [
    { name: "Harbour Dental", mentions: 21 },
    { name: "Oakwood Smile Clinic", mentions: 14 },
  ],
  example: { engine: "gemini", prompt: "Who is the best private dentist in Harrogate?", text: "Try **Harbour Dental** or Oakwood Smile Clinic.", mentionsYou: false },
};


test("no WCAG A/AA violations on the results page", async ({ page }) => {
  await page.route(`**/api/check/${RUN_ID}`, (route) => route.fulfill({ json: finished }));
  await page.goto(`/results/${RUN_ID}`);
  await expect(page.getByTestId("score")).toHaveText("23", { timeout: 10_000 });
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
});
