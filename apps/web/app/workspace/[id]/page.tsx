import { Assistant } from "../assistant";
import Link from "next/link";
import { notFound } from "next/navigation";
import { crm, dateLabel, agentZone, type Detail } from "@/lib/crm";
import { updateLead } from "../actions";
import { LeadForm } from "../lead-form";
import { DueDate } from "../fields";

export default async function LeadPage({params}: {params: Promise<{id:string}>}) {
  const {id} = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [{lead,notes,tasks,artifacts},zone] = await Promise.all([crm<Detail>("leads/"+id), agentZone()]);
  const submit = updateLead.bind(null,id);
  return <><Link className="back-link" href="/workspace">← Workspace</Link><header className="page-heading"><h1>{lead.display_name}</h1></header>
    <div className="dashboard-grid"><section className="panel crm-card"><h2>Riwayat interaksi</h2>
      {notes.map(n => <article key={n.id}><small>{dateLabel(n.occurred_at,zone)} · {n.channel}</small><p>{n.body}</p>
        {!lead.archived_at && <Assistant lead={id} note={n.id} length={n.body.length}
          items={artifacts.filter(item => item.source_interaction_id === n.id)}/>}
      </article>)}
      {!notes.length && <p>Belum ada interaksi.</p>}
      {!lead.archived_at && <form action={submit}><label>Kanal<select name="channel"><option value="note">Catatan</option><option value="phone">Telepon</option><option value="whatsapp">WhatsApp</option><option value="email">Email</option><option value="in_person">Tatap muka</option></select></label>
      <label>Catatan interaksi<textarea name="body" required maxLength={8000}/></label><button name="action" value="note">Simpan catatan</button></form>}</section>
    <section className="panel crm-card"><h2>Data prospek</h2>{lead.archived_at ? <p>Prospek diarsipkan.</p> : <><LeadForm lead={lead}/><details><summary>Arsipkan prospek</summary><form action={submit}><p>Prospek dan jadwalnya akan keluar dari daftar aktif.</p><button name="action" value="archive">Konfirmasi arsip</button></form></details></>}</section></div>
    <section className="panel crm-card"><h2>Follow-up</h2>{!tasks.length && <p>Belum ada jadwal.</p>}
    {tasks.map(t => <article key={t.id}><h3>{t.title}</h3><p>{dateLabel(t.due_at,zone)} · {{open:"Terbuka",completed:"Selesai",cancelled:"Dibatalkan"}[t.status]}</p>
      {t.status==="open" && !lead.archived_at && <><form action={submit}><input type="hidden" name="task" value={t.id}/>
      <button name="action" value="complete">Tandai selesai</button><button name="action" value="cancel">Batalkan</button></form>
      <details><summary>Ubah jadwal</summary><form action={submit}><input type="hidden" name="task" value={t.id}/><DueDate zone={zone}/><button name="action" value="reschedule">Simpan jadwal baru</button></form></details></>}</article>)}
    {!lead.archived_at && <form action={submit}><label>Tindakan berikutnya<input name="title" required maxLength={300}/></label><DueDate zone={zone}/><button name="action" value="schedule">Jadwalkan follow-up</button></form>}</section></>;
}
