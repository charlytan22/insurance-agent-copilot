import { expect, test } from "@playwright/test";

test("local AI only applies reviewed fields and never sends a draft", async ({page}) => {
  const {CRM_AI_EMAIL, CRM_AI_PASSWORD} = process.env;
  test.skip(!CRM_AI_EMAIL || !CRM_AI_PASSWORD, "Requires a disposable agent and local model");
  test.setTimeout(240000);
  await page.goto("/workspace/login");
  await page.getByLabel("Email", {exact:true}).fill(CRM_AI_EMAIL!);
  await page.getByLabel("Kata sandi").fill(CRM_AI_PASSWORD!);
  await page.getByRole("button",{name:"Masuk",exact:true}).click();
  const name = "Synthetic AI " + Date.now();
  await page.getByLabel("Nama prospek").fill(name);
  await page.getByRole("button",{name:"Simpan prospek"}).click();
  await page.getByRole("heading",{name,exact:true}).waitFor();
  const detail = page.url();
  try {
    await page.getByLabel("Catatan interaksi").fill("Nama prospek: Rina Contoh. Email rina@example.com. Sedang diskusi, minta ditelepon Selasa pagi untuk membahas dokumen keluarga.");
    await page.getByText("Simpan catatan").click();
    await page.getByText("Ekstrak data").click();
    await expect(page.getByLabel("Kontak usulan")).toHaveValue("rina@example.com",{timeout:75000});
    await expect(page.locator('form').filter({hasText:"Simpan prospek"}).locator('select[name="stage"]')).toHaveValue("new");
    await page.getByLabel("Terapkan tahap").check();
    await page.getByLabel("Tahap usulan").selectOption("contacted");
    await page.getByText("Simpan pilihan").click();
    await expect(page.getByText("Usulan AI sudah diterapkan.")).toBeVisible({timeout:20000});
    await page.reload();
    await expect(page.locator('form').filter({hasText:"Simpan prospek"}).locator('select[name="stage"]')).toHaveValue("contacted");
    await expect(page.getByLabel("Kontak (opsional)")).toHaveValue("");
    await page.getByText("Buat draf pesan").click();
    const draft = page.locator('textarea[name="message"]');
    await expect(draft).toBeVisible({timeout:75000});
    await expect(draft).toHaveValue(/Selasa pagi/i);
    await expect(draft).toHaveValue(/dokumen keluarga/i);
    await expect(draft).not.toHaveValue(/rina|@/i);
    await draft.fill("Terima kasih. Kapan Anda bisa dihubungi?");
    await page.getByText("Setujui draf").click();
    await expect(page.getByText("Salin draf")).toBeVisible({timeout:20000});
    await expect(page.getByText("Terima kasih. Kapan Anda bisa dihubungi?")).toBeVisible();
    await expect(page.locator("article")).toHaveCount(1);
    await page.getByText("Ekstrak data").click();
    await page.getByText("Buang",{exact:true}).click({timeout:75000});
    await expect(page.getByText("Tinjau usulan AI")).toHaveCount(0,{timeout:20000});
    await page.getByLabel("Catatan interaksi").fill("Tolong telepon kembali besok jam 3 sore WIB.");
    await page.getByText("Simpan catatan").click();
    const note = page.locator("article").filter({hasText:"besok jam 3 sore WIB"});
    await note.getByText("Usulkan jadwal").click();
    await expect(note.getByLabel("Jam usulan")).toHaveValue("15:00",{timeout:75000});
    await expect(note.getByLabel("Tanggal usulan")).not.toHaveValue("");
    await expect(page.getByText("Belum ada jadwal.")).toBeVisible();
    await note.getByLabel("Tindakan usulan").fill(name + " call");
    await note.getByText("Setujui jadwal").click();
    await expect(page.getByRole("heading",{name:name + " call"})).toBeVisible({timeout:20000});
    await page.goto("/follow-ups");
    await expect(page.getByRole("link",{name:name + " call"})).toHaveCount(1);
  } finally {
    await page.goto(detail);
    if (await page.getByRole("heading",{name,exact:true}).count()) {
      await page.getByText("Arsipkan prospek",{exact:true}).click();
      await page.getByText("Konfirmasi arsip").click();
      await page.waitForURL("**/workspace");
    }
  }
});
