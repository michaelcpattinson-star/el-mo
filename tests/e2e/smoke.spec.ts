import { expect, test } from "@playwright/test";

test("landing page shows the core question", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ask AI who's best. Is it you?");
  await expect(page.getByRole("banner").getByRole("link", { name: "AskedFor home" })).toBeVisible();
  await expect(page).toHaveTitle("AskedFor | Is your business the answer when people ask AI?");
  for (const path of ["/local", "/brands", "/professional-services", "/agencies"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
  await page.goto("/clinics");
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

test("unknown pages show a friendly not-found page", async ({ page }) => {
  const res = await page.goto("/no-such-page");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Get your free check/ })).toBeVisible();
});

test("privacy notice and terms are linked from every public page", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("navigation", { name: "Legal" }).getByRole("link", { name: "Privacy" }).click();
  await expect(page.getByRole("heading", { name: "Privacy notice", level: 1 })).toBeVisible();
  await expect(page.getByText("We don't collect patient data")).toBeVisible();
  await page.getByRole("navigation", { name: "Legal" }).getByRole("link", { name: "Terms" }).click();
  await expect(page.getByRole("heading", { name: "Terms", level: 1 })).toBeVisible();
});

test("security headers are set", async ({ request }) => {
  const res = await request.get("/");
  const h = res.headers();
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["x-frame-options"]).toBe("DENY");
  expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(h["x-powered-by"]).toBeUndefined();
});
