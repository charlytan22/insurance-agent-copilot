import Link from "next/link";
import { dateLabel, type QueueItem } from "@/lib/crm";

export function Queue({tasks, zone, enabled}: {tasks: QueueItem[]; zone: string; enabled: boolean}) {
  const now = new Date();
  const day = new Intl.DateTimeFormat("en-CA", {timeZone: zone});
  const groups = ["Terlambat","Hari ini","Mendatang"];
  return <section className="panel crm-card"><h2>Antrean follow-up</h2>
    {groups.map((label,i) => {
      const items = tasks.filter(t => {
        const date = new Date(t.due_at);
        return (date < now ? 0 : day.format(date) === day.format(now) ? 1 : 2) === i;
      });
      return <section key={label}><h3>{label}</h3>{items.length ? items.map(t => <p key={t.id}>
        <Link href={"/workspace/"+t.lead_id}>{t.title}</Link>
        {enabled && t.reminder_events?.some(event => event.scheduled_for === t.due_at) &&
          <strong className="ml-2 rounded bg-amber-100 px-2 py-1 text-xs text-amber-950">Pengingat aktif</strong>}
        <small>{t.leads.display_name} · {dateLabel(t.due_at,zone)}</small></p>) : <p>Tidak ada follow-up.</p>}</section>;
    })}</section>;
}
