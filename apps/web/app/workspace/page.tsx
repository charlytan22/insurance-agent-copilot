import Link from "next/link";
import { crm, agentZone, dateLabel, type Lead, type QueueItem } from "@/lib/crm";
import { LeadForm } from "./lead-form";
import { logout } from "./actions";

export default async function Workspace({searchParams}: {searchParams: Promise<{q?:string; arsip?:string}>}) {
  const [leads, tasks, zone, params] = await Promise.all([crm<Lead[]>("leads"), crm<QueueItem[]>("tasks"), agentZone(), searchParams]);
  const now = new Date();
  const day = new Intl.DateTimeFormat("en-CA", {timeZone: zone});
  const groups = ["Terlambat","Hari ini","Mendatang"];
  const matching = leads.filter(l => Boolean(l.archived_at) === (params.arsip === "1") &&
    l.display_name.toLowerCase().includes((params.q || "").trim().toLowerCase()));
  return <><header className="page-heading"><h1>Workspace agen</h1><form action={logout}><button>Keluar</button></form></header>
    <div className="dashboard-grid"><section className="panel crm-card"><h2>Antrean follow-up</h2>
    {groups.map((label,i) => {
      const items = tasks.filter(t => {
        const date = new Date(t.due_at);
        return (date < now ? 0 : day.format(date) === day.format(now) ? 1 : 2) === i;
      });
      return <section key={label}><h3>{label}</h3>{items.length ? items.map(t => <p key={t.id}>
        <Link href={"/workspace/"+t.lead_id}>{t.title}</Link><small>{t.leads.display_name} · {dateLabel(t.due_at,zone)}</small></p>) : <p>Tidak ada follow-up.</p>}</section>;
    })}</section><section className="panel crm-card"><h2>Tambah prospek</h2><LeadForm/></section></div>
    <section className="panel crm-card"><h2>Daftar prospek</h2><form><label>Cari nama<input name="q" defaultValue={params.q}/></label>
      <label>Daftar<select name="arsip" defaultValue={params.arsip || "0"}><option value="0">Aktif</option><option value="1">Arsip</option></select></label><button>Tampilkan</button></form>
      {matching.length ? matching.map(l => <p key={l.id}><Link href={"/workspace/"+l.id}>{l.display_name}</Link></p>) : <p>Belum ada prospek yang cocok.</p>}</section></>;
}
