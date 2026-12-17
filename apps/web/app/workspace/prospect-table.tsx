import Link from "next/link";
import type { Lead } from "@/lib/crm";
import { stages, type Stage } from "@/lib/fixtures";

export type Filters = {q?: string; arsip?: string};

export function ProspectTable({leads, params}: {leads: Lead[]; params: Filters}) {
  const matching = leads.filter(l => Boolean(l.archived_at) === (params.arsip === "1") &&
    l.display_name.toLowerCase().includes((params.q || "").trim().toLowerCase()));
  const nameCounts = new Map<string, number>();
  for (const lead of matching) {
    const name = lead.display_name.trim().toLowerCase();
    nameCounts.set(name, (nameCounts.get(name) ?? 0) + 1);
  }
  return <section className="panel crm-card"><h2 id="prospect-list">Daftar prospek</h2><form className="prospect-filters"><label>Cari nama<input name="q" defaultValue={params.q}/></label>
      <label>Daftar<select name="arsip" defaultValue={params.arsip || "0"}><option value="0">Aktif</option><option value="1">Arsip</option></select></label><button>Tampilkan</button></form>
      {matching.length ? (
        <>
          <small>{matching.length} prospek</small>
          <div className="prospect-scroll" role="region" aria-labelledby="prospect-list" tabIndex={0}>
            <table className="prospect-table" aria-labelledby="prospect-list">
              <thead><tr><th scope="col">Nama prospek</th><th scope="col">Tahap</th><th scope="col">Kontak</th></tr></thead>
              <tbody>
                {matching.map(lead => (
                  <tr key={lead.id}>
                    <td>
                      <Link href={`/workspace/${lead.id}`}>{lead.display_name}</Link>
                      {(nameCounts.get(lead.display_name.trim().toLowerCase()) ?? 0) > 1 &&
                        <span className="prospect-id">ID {lead.id.slice(-8)}</span>}
                    </td>
                    <td>{stages[lead.stage as Stage] ?? lead.stage}</td>
                    <td>{lead.contact || "\u2014"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : <p>Belum ada prospek yang cocok.</p>}
    </section>;
}
