import { expect, test } from "@playwright/test";

test("home page loads and the Preact island is interactive", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("tt-setup");
  const button = page.getByRole("button", { name: /clicked 0 times/i });
  await button.click();
  await expect(page.getByRole("button", { name: /clicked 1 times/i })).toBeVisible();
});
