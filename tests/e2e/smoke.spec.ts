import { expect, test } from "@playwright/test";

test("landing page shows the core question", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Does ChatGPT recommend your clinic?");
  await expect(page.getByRole("button", { name: "Check my AI visibility" })).toBeVisible();
});

for (const area of ["/app", "/app/fixes", "/admin", "/admin/clients"]) {
  test(`signed-out visitors to ${area} are sent to sign in`, async ({ page }) => {
    await page.goto(area);
    await expect(page).toHaveURL(new RegExp(`/login\\?next=${encodeURIComponent(area)}`));
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
    await expect(page.getByLabel(/email/i)).toBeVisible();
  });
}

test("Inngest endpoint is mounted", async ({ request }) => {
  const res = await request.get("/api/inngest");
  expect(res.ok()).toBeTruthy();
});
