import Link from "next/link";
import { dateLabel, taskBucket, type QueueItem } from "@/lib/crm";

export function Queue({tasks, zone, enabled}: {tasks: QueueItem[]; zone: string; enabled: boolean}) {
  const bucket = taskBucket(zone);
  const groups = {overdue:"Terlambat", today:"Hari ini", upcoming:"Mendatang"};
  return <section className="panel crm-card"><h2>Antrean follow-up</h2>
    {Object.entries(groups).map(([key,label]) => {
      const items = tasks.filter(task => bucket(task.due_at) === key);
      return <section key={label}><h3>{label}</h3>{items.length ? items.map(t => <p key={t.id}>
        <Link href={"/workspace/"+t.lead_id}>{t.title}</Link>
        {enabled && t.reminder_events?.some(event => event.scheduled_for === t.due_at) &&
          <strong className="ml-2 rounded bg-amber-100 px-2 py-1 text-xs text-amber-950">Pengingat aktif</strong>}
        <small>{t.leads.display_name} · {dateLabel(t.due_at,zone)}</small></p>) : <p>Tidak ada follow-up.</p>}</section>;
    })}</section>;
}
