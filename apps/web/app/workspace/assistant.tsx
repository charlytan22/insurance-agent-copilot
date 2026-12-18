"use client";

import { useActionState, useState } from "react";
import { Sparkles } from "lucide-react";
import { stages } from "@/lib/fixtures";
import type { Proposal } from "@/lib/crm";
import { aiAction } from "./actions";

type Context = {lead: string; note: string};
export function Assistant({lead, note, items, length}: Context & {items: Proposal[]; length: number}) {
  const [error, action, pending] = useActionState(aiAction.bind(null,lead,note),"");
  return <div className="mt-3">
    <strong className="flex items-center gap-2 text-primary"><Sparkles size={16}/>Asisten AI lokal</strong>
    {length > 1500 ? <p>Pilih catatan hingga 1.500 karakter.</p> :
      <form action={action} className="!flex flex-wrap">
        <button disabled={pending} name="action" value="extraction">Ekstrak data</button>
        <button disabled={pending} name="action" value="schedule">Usulkan jadwal</button>
        <button disabled={pending} name="action" value="message_draft">Buat draf pesan</button>
      </form>}
    {pending && <p role="status">Membaca catatan…</p>}
    {error && <p role="alert">{error}</p>}
    {items.map(item => <Review key={item.id} item={item} lead={lead} note={note}/>)}
  </div>;
}

function Review({item, lead, note}: Context & {item: Proposal}) {
  const [error, action, pending] = useActionState(aiAction.bind(null,lead,note),"");
  const [copied, setCopied] = useState("");
  const draft = item.kind === "message_draft";
  const data = item.proposal;
  if (item.status === "approved") {
    if (data.schedule) return <small>Jadwal disetujui. Lihat bagian Follow-up.</small>;
    const text = data.reviewed?.message;
    if (!draft || !text) return <small>Usulan AI sudah diterapkan.</small>;
    return <div className="my-3 rounded-lg bg-surface p-4">
      <strong>Draf AI disetujui</strong><p className="my-3">{text}</p>
      <button onClick={async () => {
        try { await navigator.clipboard.writeText(text); setCopied("Disalin. Pesan belum dikirim."); }
        catch { setCopied("Pilih teks di atas untuk menyalin secara manual."); }
      }}>Salin draf</button><small role="status">{copied}</small>
    </div>;
  }
  return <form action={action} className="rounded-xl border border-line bg-surface p-4">
    <input type="hidden" name="artifact" value={item.id}/>
    {data.schedule ? <>
      <strong>Tinjau jadwal follow-up</strong>
      <label>Tindakan usulan<input required name="title" maxLength={300} defaultValue={data.schedule.title}/></label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label>Tanggal usulan<input className="min-w-0" required type="date" name="date" defaultValue={data.schedule.date}/></label>
        <label>Jam usulan<input className="min-w-0" required type="time" name="time" defaultValue={data.schedule.time}/></label>
      </div>
      <input type="hidden" name="zone" value={data.schedule.zone}/>
      <small>Zona waktu · {data.schedule.zone}. Tanggal relatif dihitung dari waktu catatan.</small>
      {(!data.schedule.date || !data.schedule.time) && <p>Waktu belum jelas. Lengkapi jadwal sebelum menyetujui.</p>}
    </> : <>
    <strong>{draft ? "Tinjau draf AI" : "Tinjau usulan AI"}</strong>
    {draft ? <>
      <input type="hidden" name="apply_message" value="1"/>
      <label>Pesan<textarea rows={5} name="message" maxLength={2000} defaultValue={data.message}/></label>
      <small>Setujui untuk menyalin. Pesan tidak dikirim otomatis.</small>
    </> : <>
      <p>Centang hanya bidang yang ingin diubah. Isi bagian kosong setelah dikonfirmasi.</p>
      {(["display_name","contact","stage"] as const).map(key => {
        const label = {display_name:"Nama",contact:"Kontak",stage:"Tahap"}[key];
        return <div key={key} className="grid min-w-0 gap-1">
          <label className="!flex items-center"><input type="checkbox" className="w-5 accent-primary" name={"apply_"+key}/>Terapkan {label.toLowerCase()}</label>
          {key === "stage" ? <select name={key} aria-label={label+" usulan"} defaultValue={data.stage || ""}>
            <option value="">Belum diketahui</option>
            {Object.entries(stages).map(([value,title]) => <option value={value} key={value}>{title}</option>)}
          </select> : <input className="min-w-0" aria-label={label+" usulan"} name={key} maxLength={key==="contact"?500:200} defaultValue={data[key]} placeholder="Belum diketahui"/>}
        </div>;
      })}
    </>}
    </>}
    {error && <p role="alert">{error}</p>}
    <div className="flex flex-wrap gap-2">
      <button disabled={pending} name="action" value={data.schedule ? "approve_schedule" : "approved"}>{data.schedule ? "Setujui jadwal" : draft ? "Setujui draf" : "Simpan pilihan"}</button>
      <button formNoValidate className="!bg-white !text-primary" disabled={pending} name="action" value="discarded">Buang</button>
    </div>
  </form>;
}
