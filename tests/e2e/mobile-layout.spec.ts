import { expect, test } from "@playwright/test";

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


/** Most prospects arrive on phones: nothing may scroll sideways at 360px, and tap targets stay big enough. */
test.use({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });

async function noSideways(page: import("@playwright/test").Page, name: string) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, `${name} scrolls sideways by ${overflow}px`).toBeLessThanOrEqual(0);
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `test-results/mobile-${name}.png`, fullPage: true });
}

test("landing, confirm and results fit a small phone", async ({ page }) => {
  await page.route("**/api/places/search", (route) =>
    route.fulfill({
      json: {
        candidates: [
          { placeId: "abc", name: "Smile Dental and Facial Aesthetics Studio", address: "Unit 4, The Very Long Business Park Name, Harrogate HG1 1AA", town: "Harrogate", postcode: "HG1 1AA", website: null, phone: null, rating: 4.8, reviewCount: 120, lat: null, lng: null },
        ],
      },
    }),
  );
  await page.route("**/api/check", (route) => route.fulfill({ json: { runId: RUN_ID, cached: false } }));
  await page.route(`**/api/check/${RUN_ID}`, (route) => route.fulfill({ json: finished }));

  for (const path of ["/", "/local", "/brands", "/professional-services", "/agencies", "/start"]) {
    await page.goto(path);
    await noSideways(page, path);
  }
  await page.goto("/clinics");
  await noSideways(page, "clinic landing");
  const cta = page.getByRole("button", { name: "Check my AI visibility" });
  expect((await cta.boundingBox())!.height).toBeGreaterThanOrEqual(44);

  await page.getByLabel("Business name").fill("Smile Dental");
  await page.getByLabel("Town or postcode").fill("Harrogate");
  await cta.click();
  await expect(page.getByRole("heading", { name: "Is this you?" })).toBeVisible();
  await noSideways(page, "confirm");
  for (const name of [/None of these/, /^Back$/]) {
    expect((await page.getByRole("button", { name }).boundingBox())!.height, `${name} tap target`).toBeGreaterThanOrEqual(44);
  }

  await page.getByRole("button", { name: /Smile Dental/ }).click();
  await expect(page.getByTestId("score")).toHaveText("23", { timeout: 10_000 });
  await noSideways(page, "results");
});

test("sign-in and not-found fit a small phone", async ({ page }) => {
  await page.goto("/login");
  await noSideways(page, "login");
  await page.goto("/no-such-page");
  await noSideways(page, "not-found");
});
