import { Queue } from "./queue";
import { ProspectTable, type Filters } from "./prospect-table";
import { crm, agentZone, getPreferences, type Lead, type QueueItem } from "@/lib/crm";
import { LeadForm } from "./lead-form";
import { logout } from "./actions";

export default async function Workspace({searchParams}: {searchParams: Promise<Filters>}) {
  const profile = getPreferences();
  const [leads, tasks, zone, params] = await Promise.all([crm<Lead[]>("leads"), crm<QueueItem[]>("tasks"), agentZone(profile), searchParams]);
  return <><header className="page-heading"><h1>Workspace agen</h1><form action={logout}><button>Keluar</button></form></header>
    <div className="dashboard-grid"><Queue tasks={tasks} zone={zone} enabled={(await profile).reminders_enabled}/><section className="panel crm-card"><h2>Tambah prospek</h2><LeadForm/></section></div>
    <ProspectTable leads={leads} params={params}/></>;
}
