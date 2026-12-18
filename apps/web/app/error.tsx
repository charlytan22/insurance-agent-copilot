"use client";

export default function PageError() {
  return <section role="alert" className="panel crm-card">
    <h1>Data belum bisa dimuat</h1>
    <p>Periksa koneksi lalu coba lagi.</p>
    <button onClick={() => window.location.reload()}>Coba lagi</button>
  </section>;
}
