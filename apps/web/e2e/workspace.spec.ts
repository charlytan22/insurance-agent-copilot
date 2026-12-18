import { expect, test } from "@playwright/test";

test("mobile agent views agree with the signed-in prospect list", async ({page}) => {
  const {CRM_DEMO_EMAIL, CRM_DEMO_PASSWORD} = process.env;
  test.skip(!CRM_DEMO_EMAIL || !CRM_DEMO_PASSWORD, "Optional read-only demo check");
  test.setTimeout(90000);
  await page.setViewportSize({width:375,height:812});
  await page.goto("/workspace/login");
  await page.getByLabel("Email", {exact:true}).fill(CRM_DEMO_EMAIL!);
  await page.getByLabel("Kata sandi").fill(CRM_DEMO_PASSWORD!);
  await page.getByRole("button", {name:"Masuk",exact:true}).click();
  await page.getByRole("heading", {name:"Workspace agen"}).waitFor();
  const total = await page.locator("tbody tr").count();
  await page.goto("/");
  await expect(page.getByText(total + " prospek pada semua tahap.")).toBeVisible();
  await expect(page.locator(".queue-row[href^='/leads/']")).toHaveCount(0);
  await page.goto("/leads/nadia-aruna");
  await expect(page).toHaveURL(/\/leads$/);
  await expect(page.locator("tbody tr")).toHaveCount(total);
  await expect(page.getByText("Data akun")).toBeAttached();
  for (const path of ["pipeline","analytics","settings","follow-ups"]) {
    await page.goto("/" + path);
    await expect(page.getByText("Data akun")).toBeAttached();
    if (path === "pipeline") {
      await expect(page.locator("article")).toHaveCount(total);
    } else if (path === "analytics") {
      await expect(page.getByText(total + " prospek aktif",{exact:true})).toBeVisible();
      if (total) await expect(page.locator(".recharts-surface").first()).toBeVisible();
    } else if (path === "settings") {
      await expect(page.getByLabel("Zona waktu")).toBeVisible();
    } else {
      await expect(page.getByText("Antrean follow-up")).toBeVisible();
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  }
});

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
  await page.goto("/leads");
  await expect(page.getByRole("link", {name,exact:true})).toBeVisible();
  await page.goto("/pipeline");
  const card = page.getByRole("article").filter({hasText:name});
  await card.getByRole("combobox").selectOption("won");
  await card.getByRole("button", {name:"Simpan tahap"}).click();
  await expect(page.locator("section").filter({has:page.getByRole("heading",{name:/Berhasil/})}).filter({has:card})).toHaveCount(1);
  await page.goto("/analytics");
  await page.getByRole("link", {name:"7 hari", exact:true}).click();
  await expect(page).toHaveURL(/period=7/);
  await expect(page.getByText("1 prospek aktif", {exact:true})).toBeVisible();
  await page.getByRole("link", {name:"Semua waktu"}).click();
  await expect(page.getByText("1 dari 1 jadwal selesai, di luar pembatalan.")).toBeVisible();
  await page.goto("/settings");
  await page.getByLabel("Zona waktu").selectOption("Asia/Makassar");
  await page.getByLabel("Pengingat follow-up").uncheck();
  await page.getByRole("button", {name:"Simpan pengaturan"}).click();
  await expect(page.getByRole("status")).toHaveText("Pengaturan tersimpan.");
  await page.reload();
  await expect(page.getByLabel("Pengingat follow-up")).not.toBeChecked();
  await page.goto("/pipeline");
  await card.getByRole("link").click();
  await expect(page.getByLabel("Tahap")).toHaveValue("won");
  await expect(page.getByLabel("Waktu follow-up (Asia/Makassar)")).toBeVisible();
  await page.getByRole("link", {name:"← Workspace"}).click();
  await expect(page.getByRole("link", {name,exact:true})).toBeVisible();
  await page.getByRole("button", {name:"Keluar"}).click();
  await signIn(otherEmail!, otherPassword!);
  await expect(page.getByRole("heading", {name:"Workspace agen"})).toBeVisible();
  await expect(page.getByRole("link", {name,exact:true})).toHaveCount(0);
  await page.goto("/pipeline");
  await expect(card).toHaveCount(0);
  await page.goto("/settings");
  await expect(page.getByLabel("Pengingat follow-up")).toBeChecked();
});
