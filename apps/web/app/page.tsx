import { Suspense } from "react";
import Loading from "./loading-data";
import { ArrowDownRight, ArrowRight, ArrowUpRight, CalendarDays, Clock3, Users, Workflow } from "lucide-react";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { followUpStatus, leads as demoLeads, stageTone, stages } from "@/lib/fixtures";

import { agentZone, crm, dateLabel, hasSession, taskBucket, type Lead, type QueueItem } from "@/lib/crm";

type OverviewRow = {
  id: string;
  href: string;
  lead: { name: string; initials: string; color: string };
  followUp: { title: string; bucket: keyof typeof followUpStatus; time: string };
};

async function overview(): Promise<{leads: {stage: string}[]; queue: OverviewRow[]}> {
  if (!await hasSession()) {
    return {
      leads: demoLeads,
      queue: demoLeads.flatMap(lead => lead.followUp ? [{
        id: lead.id, href: "/leads/" + lead.id, lead, followUp: lead.followUp,
      }] : []),
    };
  }
  const [all, tasks, zone] = await Promise.all([
    crm<Lead[]>("leads"), crm<QueueItem[]>("tasks"), agentZone(),
  ]);
  const bucket = taskBucket(zone);
  const leads = all.filter(lead => !lead.archived_at);
  const queue = tasks.map(task => {
    const name = task.leads.display_name;
    const initials = name.trim().split(/\s+/).slice(0,2).map(part => part[0]).join("").toUpperCase();
    return {
      id: task.id, href: "/workspace/" + task.lead_id,
      lead: {name, initials, color: "lilac"},
      followUp: {title: task.title, bucket: bucket(task.due_at), time: dateLabel(task.due_at, zone)},
    };
  });
  return {leads, queue};
}

export default function DashboardPage() {
  return <Suspense fallback={<Loading/>}><Dashboard/></Suspense>;
}

async function Dashboard() {
  const {leads, queue} = await overview();
  const overdue = queue.filter(({ followUp }) => followUp.bucket === "overdue").length;
  const today = queue.filter(({ followUp }) => followUp.bucket === "today").length;
  const stats = [
    { label: "Prospek berjalan", value: leads.filter(({ stage }) => stage !== "won" && stage !== "lost").length, note: "Dalam proses", icon: Users, tone: "lilac" },
    { label: "Sisa hari ini", value: today, note: "Follow-up terbuka", icon: CalendarDays, tone: "blue" },
    { label: "Terlambat", value: overdue, note: "Perlu ditindaklanjuti", icon: Clock3, tone: "rose" },
    { label: "Dalam diskusi", value: leads.filter(({ stage }) => stage === "in_discussion").length, note: "Tahap pipeline", icon: Workflow, tone: "mint" },
  ];

  return (
    <>
      <section className="hero" aria-labelledby="overview-title">
        <div className="hero-content">
          <p className="hero-kicker"><CalendarDays size={15} aria-hidden="true" /> Ringkasan kerja</p>
          <h1 id="overview-title">Overview agen</h1>
          <p>Lihat prospek yang perlu dihubungi dan follow-up berikutnya.</p>
          <Link className={buttonClass("primary")} href="#antrean">Lihat antrean <ArrowDownRight size={17} aria-hidden="true" /></Link>
        </div>
      </section>

      <section className="stats-grid" aria-label="Ringkasan prospek dan follow-up">
        {stats.map(({ label, value, note, icon: Icon, tone }) => (
          <div className="stat-card" key={label}>
            <span className={`tile-icon ${tone}`}><Icon size={19} aria-hidden="true" /></span>
            <div><p>{label}</p><strong>{value}</strong><small>{note}</small></div>
          </div>
        ))}
      </section>

      <div className="dashboard-grid">
        <section aria-labelledby="antrean" className="panel">
          <div className="panel-header">
            <div><h2 id="antrean">Antrean follow-up</h2><p>Prospek yang perlu kamu hubungi.</p></div>
            <span className="count-label">{queue.length} terbuka</span>
          </div>
          <ul className="queue">
            {!queue.length && <li className="p-5 text-muted">Tidak ada follow-up terbuka.</li>}
            {queue.map(({ id, href, lead, followUp }) => {
              const status = followUpStatus[followUp.bucket];
              return (
                <li key={id}>
                  <Link className="queue-row" href={href}>
                    <span className={`avatar ${lead.color}`} aria-hidden="true">{lead.initials}</span>
                    <span className="row-title"><strong>{followUp.title}</strong><small>{lead.name} · {followUp.time}</small></span>
                    <span className={`status ${status.tone}`}>{status.label}</span>
                    <ArrowUpRight className="row-arrow" size={16} aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="pipeline-title" className="panel">
          <div className="panel-header">
            <div><h2 id="pipeline-title">Sebaran pipeline</h2><p>{leads.length} prospek pada semua tahap.</p></div>
          </div>
          <ul className="pipeline-list">
            {Object.entries(stages).map(([stage, label]) => {
              const count = leads.filter((lead) => lead.stage === stage).length;
              return (
                <li key={stage}>
                  <span className="pipeline-label">{label}</span>
                  <span className="pipeline-track" aria-hidden="true">
                    <span className={stageTone[stage as keyof typeof stages]} style={{ width: `${leads.length ? 100 * count / leads.length : 0}%` }} />
                  </span>
                  <strong>{count}</strong>
                </li>
              );
            })}
          </ul>
          <Link className="panel-link" href="/leads">Buka daftar prospek <ArrowRight size={15} aria-hidden="true" /></Link>
        </section>
      </div>
    </>
  );
}
