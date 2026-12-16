import { expect, test } from "@playwright/test";

test("a private workspace requires sign-in", async ({page}) => {
  await page.goto("/workspace");
  await expect(page).toHaveURL(/\/workspace\/login/);
  await expect(page.getByRole("heading", {name: "Masuk ke workspace"})).toBeVisible();
});

test("pilot users can save a follow-up without exposing it to another agent", async ({page}) => {
  const email = process.env.CRM_TEST_EMAIL;
  const password = process.env.CRM_TEST_PASSWORD;
  const otherEmail = process.env.CRM_SECOND_EMAIL;
  const otherPassword = process.env.CRM_SECOND_PASSWORD;
  test.skip(!email || !password || !otherEmail || !otherPassword, "Requires two dedicated Supabase test accounts.");
  const name = "Synthetic CRM test " + Date.now();
  async function signIn(user: string, secret: string) {
    await page.goto("/workspace/login");
    await page.getByLabel("Email", {exact:true}).fill(user);
    await page.getByLabel("Kata sandi").fill(secret);
    await page.getByRole("button", {name:"Masuk",exact:true}).click();
  }
  await signIn(email!, password!);
  await page.getByLabel("Nama prospek").fill(name);
  await page.getByRole("button", {name:"Simpan prospek"}).click();
  await expect(page.getByRole("heading", {name,exact:true})).toBeVisible();
  await page.getByLabel("Catatan interaksi").fill("Synthetic call note");
  await page.getByRole("button", {name:"Simpan catatan"}).click();
  await expect(page.getByText("Synthetic call note",{exact:true})).toBeVisible();
  await page.getByLabel("Tindakan berikutnya").fill("Synthetic follow-up");
  await page.getByLabel("Waktu follow-up").fill("2030-01-12T10:00");
  await page.getByRole("button", {name:"Jadwalkan follow-up"}).click();
  await page.getByRole("button", {name:"Tandai selesai"}).click();
  await page.reload();
  await expect(page.getByText(/· Selesai/)).toBeVisible();
  await page.getByRole("link", {name:"← Workspace"}).click();
  await expect(page.getByRole("link", {name,exact:true})).toBeVisible();
  await page.getByRole("button", {name:"Keluar"}).click();
  await signIn(otherEmail!, otherPassword!);
  await expect(page.getByRole("heading", {name:"Workspace agen"})).toBeVisible();
  await expect(page.getByRole("link", {name,exact:true})).toHaveCount(0);
});
