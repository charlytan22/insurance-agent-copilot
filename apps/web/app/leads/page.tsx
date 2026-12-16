import type { Metadata } from "next";
import { LeadList } from "@/components/lead-list";

export const metadata: Metadata = { title: "Prospek" };

export default function LeadsPage() {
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
