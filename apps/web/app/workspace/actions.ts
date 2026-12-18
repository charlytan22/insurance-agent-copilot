"use server";

import { cookies } from "next/headers";
import { redirect, unstable_rethrow } from "next/navigation";
import { revalidatePath } from "next/cache";
import { agentZone, crm, sessionCookie, type Lead } from "@/lib/crm";

const field = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
export async function aiAction(lead: string, note: string, _previous: string, form: FormData) {
  void _previous;
  const path = "leads/" + uuid(lead) + "/ai";
  const action = field(form,"action");
  const generating = action === "schedule" || action === "extraction" || action === "message_draft";
  try {
    if (generating) {
      const zone = action === "schedule" ? await agentZone() : undefined;
      await crm(path, "POST", {note_id: uuid(note), kind: action, zone});
    } else if (action === "approve_schedule") {
      await crm(path + "/" + uuid(field(form, "artifact")) + "/schedule", "POST", {
        title: field(form, "title"), zone: field(form, "zone"),
        local: field(form, "date") + "T" + field(form, "time"),
      });
    } else {
      const edits: Record<string,string> = {};
      if (action === "approved") {
        for (const key of ["display_name","contact","stage","message"]) {
          if (form.has("apply_" + key)) {
            if (!field(form,key)) return "Isi bidang yang dipilih terlebih dahulu.";
            edits[key] = field(form,key);
          }
        }
        if (!Object.keys(edits).length) return "Centang bidang yang ingin disimpan.";
      } else if (action !== "discarded") return "Tindakan tidak tersedia.";
      await crm(path + "/" + uuid(field(form,"artifact")) + "/" + action, "POST", edits);
    }
  } catch (error) {
    unstable_rethrow(error);
    if (action === "approve_schedule") {
      return "Periksa judul dan waktu. Pilih jadwal mendatang yang belum ada di antrean.";
    }
    if (action === "message_draft") {
      return "Draf belum bisa dibuat. Coba catatan singkat berisi agenda dan waktu yang disepakati, atau tulis pesan sendiri.";
    }
    return generating ? "AI lokal belum bisa memproses catatan. Coba lagi atau lanjutkan secara manual." :
      "Gagal menyimpan. Periksa kontak ganda atau muat ulang untuk melihat status terbaru.";
  }
  revalidatePath("/workspace/" + lead);
  return "";
}
export async function moveLead(id: string, form: FormData) {
  await crm("leads/" + uuid(id) + "/stage", "PATCH", {stage: field(form, "stage")});
  redirect("/pipeline");
}

export async function savePreferences(form: FormData) {
  await crm("preferences", "PATCH", {
    timezone: field(form, "timezone"),
    reminders_enabled: form.has("reminders"),
  });
  redirect("/settings?saved=1");
}
function uuid(value: string) {
  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value)) throw new Error("ID tidak valid.");
  return value;
}

export async function login(form: FormData) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) redirect("/workspace/login?config=1");
  const response = await fetch(url.replace(/\/$/, "") + "/auth/v1/token?grant_type=password", {
    method: "POST", cache: "no-store", headers: {apikey: key, "Content-Type": "application/json"},
    body: JSON.stringify({email: field(form, "email"), password: String(form.get("password") ?? "")}),
  });
  if (!response.ok) redirect("/workspace/login?failed=1");
  const session = await response.json();
  const jar = await cookies();
  const options = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/" };
  jar.set(sessionCookie, session.access_token, {...options, maxAge: session.expires_in});
  jar.set("copilot_zone", field(form, "zone") || "UTC", options);
  redirect("/workspace");
}

export async function logout() {
  const jar = await cookies();
  const token = jar.get(sessionCookie)?.value;
  jar.delete(sessionCookie);
  jar.delete("copilot_zone");
  if (token && process.env.NEXT_PUBLIC_SUPABASE_URL) {
    await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL + "/auth/v1/logout?scope=local", {
      method: "POST", headers: {Authorization: "Bearer " + token, apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || ""},
    }).catch(() => undefined);
  }
  redirect("/workspace/login");
}

export async function saveLead(form: FormData) {
  const id = field(form, "id");
  const payload = { display_name: field(form, "name"), contact: field(form, "contact") || null, stage: field(form, "stage") };
  if (id) await crm("leads/" + uuid(id), "PATCH", payload);
  const saved = id || (await crm<Lead>("leads", "POST", payload)).id;
  redirect("/workspace/" + saved);
}

export async function updateLead(id: string, form: FormData) {
  const path = "leads/" + uuid(id);
  const action = field(form, "action");
  if (action === "archive") {
    await crm(path + "/archive", "POST");
    redirect("/workspace");
  }
  if (action === "note") await crm(path + "/notes", "POST", {body: field(form, "body"), channel: field(form, "channel")});
  if (action === "schedule") await crm(path + "/tasks", "POST", {title: field(form, "title"), due_at: field(form, "instant")});
  if (["complete", "cancel", "reschedule"].includes(action)) {
    const params = action === "reschedule" ? "?" + new URLSearchParams({due_at: field(form, "instant")}) : "";
    await crm("tasks/" + uuid(field(form, "task")) + "/" + action + params, "POST");
  }
  redirect("/workspace/" + id);
}
