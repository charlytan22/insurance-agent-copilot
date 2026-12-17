import { ArrowLeft, CalendarClock, MessageSquareText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { hasSession } from "@/lib/crm";
import { redirect, notFound } from "next/navigation";
import { followUpStatus, leads, stageTone, stages } from "@/lib/fixtures";

type LeadPageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: LeadPageProps): Promise<Metadata> {
  const { id } = await params;
  if (await hasSession()) return {title: "Prospek"};
  return { title: leads.find((lead) => lead.id === id)?.name ?? "Prospek tidak ditemukan" };
}

export default async function LeadDetail({ params }: LeadPageProps) {
  const { id } = await params;
  if (await hasSession()) redirect(/^[0-9a-f-]{36}$/i.test(id) ? "/workspace/" + id : "/leads");
  const lead = leads.find((item) => item.id === id);
  if (!lead) notFound();
  const followUp = lead.followUp;
  const status = followUp ? followUpStatus[followUp.bucket] : undefined;

  return (
    <>
      <Link className="back-link" href="/leads"><ArrowLeft size={16} aria-hidden="true" /> Daftar prospek</Link>
      <header className="page-heading lead-heading">
        <span className={`avatar ${lead.color}`} aria-hidden="true">{lead.initials}</span>
        <div><h1>{lead.name}</h1><p>Sumber prospek · {lead.source}</p></div>
        <span className={`status ${stageTone[lead.stage]}`}>{stages[lead.stage]}</span>
      </header>
      <div className="dashboard-grid">
        <section className="panel" aria-labelledby="history-title">
          <div className="panel-header"><h2 id="history-title">Riwayat interaksi</h2></div>
          {lead.history.length === 0 ? <p className="empty-state">Belum ada interaksi.</p> : (
            <ol className="history">
              {lead.history.map(({ channel, date, note }) => (
                <li key={`${channel}-${date}`}>
                  <span className="tile-icon lilac"><MessageSquareText size={17} aria-hidden="true" /></span>
                  <div><strong>{channel}</strong><small>{date}</small><p>{note}</p></div>
                </li>
              ))}
            </ol>
          )}
        </section>
        <section className="panel detail-follow-up" aria-labelledby="follow-up-title">
          <div className="panel-header"><h2 id="follow-up-title">Follow-up berikutnya</h2></div>
          {followUp && status ? (
            <div className="detail-task">
              <span className={`status ${status.tone}`}>{status.label}</span>
              <strong>{followUp.title}</strong>
              <p><CalendarClock size={16} aria-hidden="true" /> {followUp.time}</p>
            </div>
          ) : <p className="empty-state">Belum ada jadwal follow-up.</p>}
        </section>
      </div>
    </>
  );
}
