import { crm, hasSession, type Lead } from "@/lib/crm";
import { LeadForm } from "../workspace/lead-form";
import { ProspectTable, type Filters } from "../workspace/prospect-table";
import type { Metadata } from "next";
import { LeadList } from "@/components/lead-list";

export const metadata: Metadata = { title: "Prospek" };

export default async function LeadsPage({searchParams}: {searchParams: Promise<Filters>}) {
  if (await hasSession()) {
    const leads = await crm<Lead[]>("leads");
    return <>
      <header className="page-heading"><h1>Prospek</h1></header>
      <ProspectTable leads={leads} params={await searchParams}/>
      <section className="panel crm-card"><h2>Tambah prospek</h2><LeadForm/></section>
    </>;
  }
  return (
    <>
      <header className="page-heading">
        <h1>Prospek</h1>
        <p>Cari prospek demo dan lihat riwayat percakapannya.</p>
      </header>
      <LeadList />
    </>
  );
}
