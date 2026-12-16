import { ArrowLeft, BarChart3, CalendarClock, Columns3, Settings } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonClass } from "@/components/ui/button";

const sections = {
  pipeline: { title: "Pipeline", icon: Columns3, description: "Board untuk melihat dan memindahkan tahap prospek akan tersedia setelah CRM inti." },
  "follow-ups": { title: "Follow-up", icon: CalendarClock, description: "Penjadwalan dan penyelesaian follow-up akan tersedia bersama CRM inti." },
  analytics: { title: "Analytics", icon: BarChart3, description: "Laporan pipeline dan aktivitas follow-up akan tersedia setelah CRM inti." },
  settings: { title: "Pengaturan", icon: Settings, description: "Preferensi zona waktu dan pengingat akan tersedia saat akun agen terhubung." },
} as const;

type SectionProps = { params: Promise<{ section: string }> };

function findSection(section: string) {
  return Object.hasOwn(sections, section) ? sections[section as keyof typeof sections] : undefined;
}

export function generateStaticParams() {
  return Object.keys(sections).map((section) => ({ section }));
}

export async function generateMetadata({ params }: SectionProps): Promise<Metadata> {
  const { section } = await params;
  return { title: findSection(section)?.title ?? "Halaman tidak ditemukan" };
}

export default async function SectionPage({ params }: SectionProps) {
  const { section } = await params;
  const page = findSection(section);
  if (!page) notFound();
  const { icon: Icon, title, description } = page;

  return (
    <>
      <header className="page-heading"><h1>{title}</h1></header>
      <section className="panel placeholder">
        <span className="tile-icon lilac"><Icon size={24} aria-hidden="true" /></span>
        <h2>Belum tersedia di Phase 1</h2>
        <p>{description}</p>
        <Link className={buttonClass("outline")} href="/"><ArrowLeft size={16} aria-hidden="true" /> Kembali ke Overview</Link>
      </section>
    </>
  );
}
