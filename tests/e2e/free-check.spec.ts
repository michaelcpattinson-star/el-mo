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

test("prospect runs a free check and sees competitors named instead of them", async ({ page }) => {
  await page.route("**/api/places/search", (route) =>
    route.fulfill({
      json: {
        candidates: [
          { placeId: "abc", name: "Smile Dental", address: "1 High St, Harrogate HG1 1AA", town: "Harrogate", postcode: "HG1 1AA", website: null, phone: null, rating: 4.8, reviewCount: 120, lat: null, lng: null },
        ],
      },
    }),
  );
  let checkBody: Record<string, unknown> | null = null;
  await page.route("**/api/check", async (route) => {
    checkBody = route.request().postDataJSON();
    await route.fulfill({ json: { runId: RUN_ID, cached: false } });
  });
  let polls = 0;
  await page.route(`**/api/check/${RUN_ID}`, (route) => route.fulfill({ json: polls++ < 1 ? running : finished }));

  await page.goto("/clinics");
  await page.getByLabel("Business name").fill("Smile Dental");
  await page.getByLabel("Town or postcode").fill("Harrogate");
  await page.getByRole("button", { name: "Check my AI visibility" }).click();

  await expect(page.getByRole("heading", { name: "Is this you?" })).toBeVisible();
  await page.getByRole("button", { name: /Smile Dental.*1 High St/ }).click();

  await expect(page).toHaveURL(new RegExp(`/results/${RUN_ID}$`));
  await expect(page.getByText("Asking ChatGPT, Gemini and Perplexity")).toBeVisible();
  await expect(page.getByTestId("score")).toHaveText("23", { timeout: 10_000 });
  await expect(page.getByTestId("mentioned")).toHaveText("Mentioned in 6 of 30 answers");
  await expect(page.getByTestId("competitors")).toContainText("Harbour Dental");
  await expect(page.getByRole("heading", { name: "What Gemini said" })).toBeVisible();
  await expect(page.locator("blockquote")).toHaveText("Try Harbour Dental or Oakwood Smile Clinic.");

  expect(checkBody).toMatchObject({ business: { placeId: "abc", town: "Harrogate" }, serviceType: "dental" });
});

test("manual entry works when the business isn't on Google, and errors are shown", async ({ page }) => {
  await page.route("**/api/places/search", (route) => route.fulfill({ json: { candidates: [] } }));
  await page.route("**/api/check", (route) =>
    route.fulfill({ status: 429, json: { error: "You've run the maximum number of free checks today. Please try again tomorrow.", code: "rate_limited" } }),
  );
  await page.goto("/clinics");
  await page.getByLabel("Business name").fill("New Clinic");
  await page.getByLabel("Town or postcode").fill("Ripon");
  await page.getByRole("button", { name: "Check my AI visibility" }).click();
  await expect(page.getByText("We couldn't find you on Google")).toBeVisible();
  await page.getByRole("button", { name: "Run the check for New Clinic, Ripon" }).click();
  await expect(page.locator("main [role=alert]")).toHaveText(/maximum number of free checks/);
});

test("unknown results show a friendly error", async ({ page }) => {
  await page.route("**/api/check/*", (route) => route.fulfill({ status: 404, json: { error: "Not found" } }));
  await page.goto(`/results/${RUN_ID}`);
  await expect(page.locator("main [role=alert]")).toHaveText("We couldn't find this check.");
});

test("prospect gets the full report by email and sees the fix list", async ({ page }) => {
  await page.route(`**/api/check/${RUN_ID}`, (route) => route.fulfill({ json: finished }));
  let reportBody: Record<string, unknown> | null = null;
  await page.route(`**/api/check/${RUN_ID}/report`, async (route) => {
    if (route.request().method() === "POST") {
      reportBody = route.request().postDataJSON();
      return route.fulfill({ json: { ok: true, reportUrl: `/report/${RUN_ID}` } });
    }
    return route.fulfill({
      json: {
        audit: {
          checks: [{ key: "schema", label: "Business schema markup", status: "fail", detail: "No LocalBusiness, Dentist or MedicalClinic markup found." }],
          fixes: [{ key: "few_reviews", title: "Get more Google reviews", why: "Reviews matter.", how: "Ask every patient.", impact: 85 }],
        },
      },
    });
  });

  await page.goto(`/results/${RUN_ID}`);
  await page.getByLabel("Email address").fill("owner@smiledental.co.uk");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Email me the report" }).click();
  await expect(page.getByText("Your report is on its way to owner@smiledental.co.uk.")).toBeVisible();
  expect(reportBody).toEqual({ email: "owner@smiledental.co.uk", consent: true });

  await page.getByRole("link", { name: "open the full report now" }).click();
  await expect(page).toHaveURL(new RegExp(`/report/${RUN_ID}$`));
  await expect(page.getByTestId("fixes")).toContainText("Get more Google reviews");
  await expect(page.getByRole("link", { name: "Download PDF" })).toHaveAttribute("href", `/report/${RUN_ID}/pdf`);
  await expect(page.getByRole("button", { name: "Email me the report" })).toHaveCount(0);
});
