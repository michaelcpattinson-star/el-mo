import { expect, test } from "@playwright/test";

const RUN_ID = "22222222-2222-4222-8222-222222222222";

const questions = [
  "What's the best coffee shop in Olney?",
  "Coffee shop near Olney with room for a big group?",
  "Dog friendly café in Olney?",
];

const q = (text: string, position: number | null, others: string[], status = "ok", own = false) => ({ text, own, status, position, others });

const running = {
  runId: RUN_ID, kind: "local", status: "running", done: false, business: { name: "Copper Pot", town: "Olney" },
  questions: [q(questions[0], null, ["Mill House Café"]), q(questions[1], null, [], "pending"), q(questions[2], null, [], "pending"), q("Best brunch for a birthday in Olney?", null, [], "pending", true)],
  progress: { gemini: { answered: 1, failed: 0, total: 4 } }, summary: null, byEngine: {}, competitors: [], example: null, failedEngines: [],
};
const finished = {
  ...running,
  status: "completed",
  done: true,
  questions: [
    q(questions[0], null, ["Mill House Café", "The Corner Kitchen"]),
    q(questions[1], 2, ["The Corner Kitchen"]),
    q(questions[2], null, ["Mill House Café"]),
    q("Best brunch for a birthday in Olney?", 1, [], "ok", true),
  ],
  progress: { gemini: { answered: 4, failed: 0, total: 4 } },
  summary: { score: 20, mentionRate: 0.33, answersOk: 3, answersTotal: 3, mentionedIn: 1 },
  byEngine: { gemini: { score: 20, mentionRate: 0.33, answersOk: 3, answersTotal: 3, mentionedIn: 1 } },
  competitors: [{ name: "Mill House Café", mentions: 2 }, { name: "The Corner Kitchen", mentions: 2 }],
  example: { engine: "gemini", prompt: questions[0], text: "Try **Mill House Café** or The Corner Kitchen.", mentionsYou: false },
};

test("any business: drafts questions from the website, asks one assistant and shows who's named instead", async ({ page }) => {
  const drafts: Record<string, unknown>[] = [];
  await page.route("**/api/check/draft", async (route) => {
    const body = route.request().postDataJSON();
    drafts.push(body);
    await route.fulfill({
      json: {
        category: "coffee shop",
        summary: "A café on Olney market place serving brunch.",
        uniqueSuggestions: ["big upstairs room", "dog friendly"],
        questions,
        source: "model",
      },
    });
  });
  let checkBody: Record<string, unknown> | null = null;
  await page.route("**/api/check/general", async (route) => {
    checkBody = route.request().postDataJSON();
    await route.fulfill({ json: { runId: RUN_ID, cached: false } });
  });
  let polls = 0;
  await page.route(`**/api/check/${RUN_ID}`, (route) => route.fulfill({ json: polls++ < 1 ? running : finished }));

  await page.goto("/start");
  await page.getByRole("button", { name: /Local businesses/ }).click();
  await page.getByLabel("Business name").fill("Copper Pot");
  await page.getByLabel("Website").fill("copperpot.co.uk");
  await page.getByLabel("Town or village").fill("Olney");
  await page.getByRole("button", { name: "Next" }).click();

  await expect(page.getByRole("heading", { name: /What's unique about you/ })).toBeVisible();
  await expect(page.getByText("A café on Olney market place serving brunch.")).toBeVisible();
  await page.getByRole("button", { name: "+ big upstairs room" }).click();
  await expect(page.getByLabel("What's unique about you")).toHaveValue("big upstairs room");
  await page.getByRole("button", { name: "Next" }).click();

  await expect(page.getByRole("heading", { name: /The questions/ })).toBeVisible();
  await expect(page.getByText("3 of 10 ticked")).toBeVisible();
  await page.getByLabel("Add a question of your own").fill("Best brunch for a birthday in Olney?");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByText("4 of 10 ticked")).toBeVisible();
  await page.getByLabel(questions[2]).uncheck();
  await page.getByLabel("ChatGPT").check();
  await page.getByLabel("Gemini").check();
  await page.getByRole("button", { name: "Run my free check" }).click();

  await expect(page).toHaveURL(new RegExp(`/results/${RUN_ID}$`));
  await expect(page.getByRole("heading", { name: "Does Gemini name Copper Pot?" })).toBeVisible();
  await expect(page.getByTestId("mentioned")).toHaveText("1 of 3", { timeout: 10_000 });
  await expect(page.getByTestId("competitors")).toContainText("Mill House Café");
  await expect(page.getByTestId("questions")).toContainText("Named you at number 2.");
  await expect(page.getByTestId("questions")).toContainText("yours, not in the score");
  await expect(page.getByText("How you compare")).toBeVisible();

  expect(drafts[0]).toMatchObject({ kind: "local", name: "Copper Pot", town: "Olney", website: "copperpot.co.uk", unique: null });
  expect(drafts[1]).toMatchObject({ category: "coffee shop", unique: "big upstairs room" });
  expect(checkBody).toMatchObject({
    kind: "local",
    town: "Olney",
    engine: "gemini",
    category: "coffee shop",
    questions: [
      { text: questions[0], own: false },
      { text: questions[1], own: false },
      { text: "Best brunch for a birthday in Olney?", own: true },
    ],
  });
});

test("brands skip the first question from their page and pick a country", async ({ page }) => {
  let draftBody: Record<string, unknown> | null = null;
  await page.route("**/api/check/draft", async (route) => {
    draftBody = route.request().postDataJSON();
    await route.fulfill({
      status: 429,
      json: { error: "I've set a cap on this. If you're keen, email me at hello@example.com.", contactEmail: "hello@example.com", code: "capped" },
    });
  });
  await page.goto("/start?for=brands");
  await expect(page.getByRole("heading", { name: "Who are you?" })).toBeVisible();
  await page.getByLabel("Business name").fill("Brightside");
  await expect(page.getByLabel("Where are your customers?")).toHaveValue("WW");
  await page.getByLabel("Where are your customers?").selectOption("US");
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.locator("main [role=alert]")).toHaveText("I've set a cap on this. If you're keen, email me at hello@example.com.");
  await expect(page.locator("main [role=alert]").getByRole("link", { name: "hello@example.com" })).toHaveAttribute("href", "mailto:hello@example.com");
  expect(draftBody).toMatchObject({ kind: "brands", market: "US", town: null, website: null });
});
