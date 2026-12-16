"use client";
export default function WorkspaceError({reset}: {reset: () => void}) {
  return <section className="panel crm-card"><h1>Workspace belum dapat dimuat</h1>
    <p>Periksa koneksi ke API dan Supabase. Muat ulang untuk melihat data terakhir sebelum mencoba lagi.</p>
    <button onClick={reset}>Muat ulang</button></section>;
}
