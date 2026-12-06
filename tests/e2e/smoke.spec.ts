import { expect, test } from "@playwright/test";

test("landing page shows the core question", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Does ChatGPT recommend your clinic?");
  await expect(page.getByRole("button", { name: "Check my AI visibility" })).toBeVisible();
});

test("client and admin areas render", async ({ page }) => {
  await page.goto("/app");
  await expect(page.getByRole("heading", { name: "Your AI visibility" })).toBeVisible();
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Leads and clients" })).toBeVisible();
});

test("Inngest endpoint is mounted", async ({ request }) => {
  const res = await request.get("/api/inngest");
  expect(res.ok()).toBeTruthy();
});
