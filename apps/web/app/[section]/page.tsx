import { Suspense } from "react";
import Loading from "../loading-data";
import Link from "next/link";
import { notFound } from "next/navigation";
import { agentZone, crm, getPreferences, type Lead, type QueueItem } from "@/lib/crm";
import { stages, stageTone, type Stage } from "@/lib/fixtures";
import { moveLead, savePreferences } from "../workspace/actions";
import { Queue } from "../workspace/queue";
import { StageChart } from "./stage-chart";

const titles = {
  pipeline: "Pipeline", analytics: "Analytics", settings: "Pengaturan", "follow-ups": "Follow-up"
};
type Props = {params: Promise<{section: string}>; searchParams: Promise<{saved?: string; period?: string}>};
const keys = Object.keys(stages) as Stage[];

export async function generateMetadata({params}: Props) {
  return {title: titles[(await params).section as keyof typeof titles]};
}

async function Pipeline() {
  const leads = (await crm<Lead[]>("leads")).filter(lead => !lead.archived_at);
  return <>
    <p className="mb-5 text-muted">{leads.length} prospek aktif · <Link className="back-link underline" href="/workspace">Tambah prospek</Link></p>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      {keys.map(key => {
        const items = leads.filter(lead => lead.stage === key);
        return <section className="min-w-0" key={key}>
          <h2 className={"flex justify-between rounded-lg px-3 py-3 font-semibold " + stageTone[key]}>
            {stages[key]} <span>{items.length}</span>
          </h2>
          {!items.length && <p className="mt-3 rounded-xl border border-dashed border-line p-4 text-sm text-muted">Belum ada prospek</p>}
          {items.map(lead => <article key={lead.id} className="panel mt-3 p-3">
            <Link className="flex min-h-11 items-center wrap-anywhere font-semibold hover:underline" href={"/workspace/" + lead.id}>{lead.display_name}</Link>
            <form className="mt-1 grid gap-2" action={moveLead.bind(null,lead.id)}>
              <select className="min-h-11 w-full rounded-lg border border-line px-2" name="stage" defaultValue={key} aria-label={"Tahap " + lead.display_name}>
                {keys.map(k => <option key={k} value={k}>{stages[k]}</option>)}
              </select>
              <button className="min-h-11 rounded-lg bg-surface font-semibold text-primary hover:bg-violet-100">Simpan tahap</button>
            </form>
          </article>)}
        </section>;
      })}
    </div>
  </>;
}

const periods = ["all", "7", "30", "90"];
async function Analytics({range}: {range?: string}) {
  const period = periods.find(value => value === range) ?? "all";
  const zone = await agentZone();
  const query = new URLSearchParams({period, zone});
  const {stages: counts, tasks} = await crm<{stages: Record<string,number>; tasks: Record<string,number>}>("analytics?" + query);
  const data = keys.map(key => ({name: stages[key], count: counts[key] ?? 0}));
  const total = data.reduce((sum, item) => sum + item.count, 0);
  const completed = tasks.completed ?? 0;
  const open = tasks.open ?? 0;
  return <>
    <nav aria-label="Periode analisis" className="mb-3 flex flex-wrap gap-2">
      {periods.map(value => <Link key={value} href={"/analytics?period=" + value}
        aria-current={period === value ? "page" : undefined}
        className="rounded-lg border border-line bg-white px-4 py-3 text-sm hover:underline aria-[current=page]:bg-primary aria-[current=page]:font-bold aria-[current=page]:text-white">
        {value === "all" ? "Semua waktu" : value + " hari"}
      </Link>)}
    </nav>
    <p className="mb-5 text-muted">Prospek aktif berdasarkan tanggal masuk. Follow-up berdasarkan jatuh tempo ({zone}).</p>
    <div className="dashboard-grid">
      <section className="panel p-5">
        <h2 className="text-lg font-semibold">Prospek per tahap</h2>
        <p className="mb-6 text-muted">{total} prospek aktif</p>
        {total ? <StageChart data={data}/> : <p>Belum ada prospek dalam periode ini.</p>}
      </section>
      <section className="panel p-5">
        <h2 className="text-lg font-semibold">Penyelesaian follow-up</h2>
        <p className="my-5 text-4xl font-bold text-primary">{open + completed ? Math.round(100 * completed / (open + completed)) + "%" : "—"}</p>
        <p className="mb-5 text-muted">{completed} dari {open + completed} jadwal selesai, di luar pembatalan.</p>
        <dl>{[["Terbuka",open],["Selesai",completed],["Dibatalkan",tasks.cancelled ?? 0]].map(([label,value]) =>
          <div key={label} className="flex justify-between border-t border-line py-3"><dt>{label}</dt><dd className="font-semibold">{value}</dd></div>)}</dl>
      </section>
    </div>
  </>;
}

export default async function SectionPage({params, searchParams}: Props) {
  const {section} = await params;
  if (!Object.hasOwn(titles,section)) notFound();
  const title = titles[section as keyof typeof titles];
  const heading = <header className="page-heading"><h1>{title}</h1></header>;
  if (section === "pipeline") return <>{heading}<Suspense fallback={<Loading/>}><Pipeline/></Suspense></>;
  if (section === "analytics") return <>{heading}<Analytics range={(await searchParams).period}/></>;
  const profile = getPreferences();
  const zone = await agentZone(profile);
  const {timezone, reminders_enabled} = await profile;
  if (section === "follow-ups") return <>{heading}<Queue tasks={await crm<QueueItem[]>("tasks")} zone={zone} enabled={reminders_enabled}/></>;
  return <>{heading}
    <section className="panel crm-card max-w-2xl">
      <h2>Preferensi agen</h2>
      <form action={savePreferences}>
        <label>Zona waktu<select name="timezone" defaultValue={timezone}>
          <option value="UTC">Ikuti perangkat saat masuk</option>
          <option value="Asia/Jakarta">WIB · Jakarta</option>
          <option value="Asia/Makassar">WITA · Makassar</option>
          <option value="Asia/Jayapura">WIT · Jayapura</option>
          <option value="Etc/UTC">UTC</option>
        </select></label>
        <small>Zona aktif untuk jadwal dan riwayat interaksi · {zone}</small>
        <label className="!flex items-center gap-3"><input className="w-5 accent-primary" type="checkbox" name="reminders" defaultChecked={reminders_enabled}/>Pengingat follow-up</label>
        <p className="text-muted">Tampilkan pengingat di antrean saat jadwal jatuh tempo. Pemeriksaan berjalan setiap lima menit.</p>
        <button>Simpan pengaturan</button>
        {(await searchParams).saved === "1" && <p role="status">Pengaturan tersimpan.</p>}
      </form>
    </section>
  </>;
}
