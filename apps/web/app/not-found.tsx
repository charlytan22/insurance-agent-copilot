import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";

export default function NotFound() {
  return (
    <section className="panel placeholder">
      <h1>Halaman tidak ditemukan</h1>
      <p>Gunakan daftar prospek untuk membuka data demo yang tersedia.</p>
      <Link className={buttonClass("outline")} href="/leads"><ArrowLeft size={16} aria-hidden="true" /> Daftar prospek</Link>
    </section>
  );
}
