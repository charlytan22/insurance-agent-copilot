"use client";
import { useFormStatus } from "react-dom";
import { stages } from "@/lib/fixtures";
import type { Lead } from "@/lib/crm";
import { saveLead } from "./actions";
function SubmitButton() {
  const {pending} = useFormStatus();
  return <button disabled={pending}>{pending ? "Menyimpan…" : "Simpan prospek"}</button>;
}
export function LeadForm({lead}: {lead?: Lead}) {
  return <form action={saveLead}><input type="hidden" name="id" value={lead?.id || ""}/>
    <label>Nama prospek<input name="name" required maxLength={200} defaultValue={lead?.display_name}/></label>
    <label>Kontak (opsional)<input name="contact" maxLength={500} defaultValue={lead?.contact || ""}/></label>
    <label>Tahap<select name="stage" defaultValue={lead?.stage || "new"}>{Object.entries(stages).map(([k,v]) => <option key={k} value={k}>{v}</option>)}</select></label>
    <SubmitButton/></form>;
}
