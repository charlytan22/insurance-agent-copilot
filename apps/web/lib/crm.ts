import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const sessionCookie = "copilot_session";
export async function hasSession() {
  return Boolean((await cookies()).get(sessionCookie)?.value);
}

export function taskBucket(zone: string, now = new Date()) {
  const day = new Intl.DateTimeFormat("en-CA", {timeZone: zone});
  const today = day.format(now);
  return (due: string): "overdue" | "today" | "upcoming" => {
    const date = new Date(due);
    return date < now ? "overdue" : day.format(date) === today ? "today" : "upcoming";
  };
}

export async function crm<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) redirect("/workspace/login");
  const base = process.env.COPILOT_API_URL || "http://127.0.0.1:8000";
  const response = await fetch(base + "/crm/" + path, {
    method, cache: "no-store", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (response.status === 401) redirect("/workspace/login?expired=1");
  if (!response.ok) throw new Error("Data gagal dimuat atau disimpan. Muat ulang dan coba lagi.");
  return response.json();
}

export type Lead = { id: string; display_name: string; stage: string; contact: string | null; archived_at: string | null };
export type Task = { id: string; lead_id: string; title: string; due_at: string; status: string };
export type QueueItem = Task & {
  leads: { display_name: string };
  reminder_events: { scheduled_for: string }[];
};
export type Proposal = {
  id: string; source_interaction_id: string;
  kind: "extraction" | "message_draft"; status: "pending_review" | "approved";
  proposal: {schedule?: {title: string; date: string; time: string; zone: string}; display_name?: string; contact?: string; stage?: string; message?: string; reviewed?: {message?: string}};
};
export type Detail = { lead: Lead; tasks: Task[]; artifacts: Proposal[]; notes: {id: string; occurred_at: string; channel: string; body: string}[] };
export type Preferences = {timezone: string; reminders_enabled: boolean};
export async function agentZone(profile = getPreferences()) {
  const {timezone} = await profile;
  if (timezone !== "UTC") return timezone;
  const zone = (await cookies()).get("copilot_zone")?.value || "UTC";
  try { new Intl.DateTimeFormat("id", {timeZone: zone}); return zone; } catch { return "UTC"; }
}
export function getPreferences() {
  return crm<Preferences>("preferences");
}
export function dateLabel(value: string, zone: string) {
  return new Intl.DateTimeFormat("id-ID", {timeZone: zone, dateStyle: "medium", timeStyle: "short"}).format(new Date(value));
}
