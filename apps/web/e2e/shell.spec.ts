import { expect, test } from "@playwright/test";

test("dashboard links to an explicitly synthetic lead and timeline", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Overview agen" })).toBeVisible();
  await expect(page.getByText("Demo · data sintetis")).toBeVisible();
  await page.getByRole("link", { name: /Konfirmasi agenda percakapan/ }).click();
  await expect(page.getByRole("heading", { name: "Nadia Aruna" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Riwayat interaksi" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Prospek", exact: true })).toHaveAttribute("aria-current", "page");
});

test("lead search, empty state, private pipeline and unknown lead", async ({ page }) => {
  await page.goto("/leads");
  const search = page.getByRole("searchbox", { name: "Cari nama prospek" });
  await search.fill("  BIMA  ");
  await expect(page.getByRole("link", { name: /Bima Pradana/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Nadia Aruna/ })).toHaveCount(0);
  await search.fill("no results");
  await expect(page.getByText("Tidak ada prospek dengan nama itu.")).toBeVisible();
  await page.getByRole("link", { name: "Pipeline" }).click();
  await expect(page).toHaveURL(/\/workspace\/login/);
  const response = await page.goto("/leads/unknown");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Halaman tidak ditemukan" })).toBeVisible();
});

test("375px mobile drawer is keyboard accessible and does not overflow", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  const toggle = page.getByRole("button", { name: "Buka menu" });
  const queueLink = page.getByRole("link", { name: "Lihat antrean" });
  await expect(queueLink).toBeVisible();
  expect((await queueLink.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await toggle.focus();
  await page.keyboard.press("Enter");
  const drawer = page.getByRole("dialog", { name: "Menu navigasi" });
  await expect(drawer).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(drawer).not.toBeVisible();
  await expect(toggle).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(drawer).toBeVisible();
  await drawer.getByRole("link", { name: "Prospek" }).click();
  await expect(drawer).not.toBeVisible();
  await expect(page.getByRole("heading", { name: "Prospek" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
});
