import { ArrowDownRight, ArrowRight, ArrowUpRight, CalendarDays, Clock3, Users, Workflow } from "lucide-react";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { followUpStatus, leads, stageTone, stages } from "@/lib/fixtures";

export default function Dashboard() {
  const queue = leads.flatMap((lead) => lead.followUp ? [{ lead, followUp: lead.followUp }] : []);
  const overdue = queue.filter(({ followUp }) => followUp.bucket === "overdue").length;
  const today = queue.filter(({ followUp }) => followUp.bucket === "today").length;
  const stats = [
    { label: "Prospek aktif", value: leads.filter(({ stage }) => stage !== "won" && stage !== "lost").length, note: "Dalam proses", icon: Users, tone: "lilac" },
    { label: "Jatuh tempo hari ini", value: today, note: "Follow-up terbuka", icon: CalendarDays, tone: "blue" },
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
            {queue.map(({ lead, followUp }) => {
              const status = followUpStatus[followUp.bucket];
              return (
                <li key={lead.id}>
                  <Link className="queue-row" href={`/leads/${lead.id}`}>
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
                    <span className={stageTone[stage as keyof typeof stages]} style={{ width: `${100 * count / leads.length}%` }} />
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
