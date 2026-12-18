"use client";

export default function PageError({reset}: {reset: () => void}) {
  return <section role="alert" className="panel crm-card">
    <h1>Data belum bisa dimuat</h1>
    <p>Periksa koneksi lalu coba lagi.</p>
    <button onClick={reset}>Coba lagi</button>
  </section>;
}
