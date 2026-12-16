# Insurance Agent Copilot — Product Requirements Document

**Status** — v0.1, draft untuk review · 15 Desember 2026  
**Pengguna utama** — agen asuransi independen yang mengelola prospek dan follow-up sendiri  
**Deliverable saat ini** — PRD. Spesifikasi Phase 1 di bawah menjadi acuan implementasi setelah review.

## 1. Masalah dan hasil yang dituju

Catatan prospek tersebar di buku, catatan ponsel, dan WhatsApp. Saat membuka kembali percakapan, agen harus mencari konteks dan mengingat sendiri janji follow-up. Akibatnya, agen bisa terlambat menghubungi prospek atau mengulang pertanyaan yang sudah dijawab.

Insurance Agent Copilot memberi agen satu tempat untuk mencatat prospek, membaca riwayat interaksi, dan menentukan tindakan berikutnya. Dashboard menjawab “siapa yang perlu saya hubungi hari ini?” Halaman lead menjawab “apa yang terakhir dibicarakan dan apa tindak lanjut yang disepakati?” Agen dapat meminta ekstraksi catatan dan draf pesan, lalu memeriksa dan mengedit hasilnya sebelum digunakan.

### Ukuran keberhasilan pilot

Target awal berikut adalah hipotesis produk. Ambil baseline dari satu minggu kerja sebelum pilot dan evaluasi lagi setelah dua minggu pemakaian dengan peserta yang sama.

| Ukuran | Definisi | Usulan target |
| --- | --- | --- |
| Cakupan tindakan berikutnya | Persentase lead aktif dengan minimal satu follow-up terbuka dan bertanggal pada akhir hari kerja | ≥80% |
| Ketepatan follow-up | Persentase follow-up yang jatuh tempo selama periode pengukuran dan ditandai selesai pada atau sebelum waktu jatuh tempo. Follow-up yang dibatalkan dikeluarkan. Gunakan tenggat pertama yang sudah terlewati saat jadwal itu masih berlaku agar penjadwalan ulang setelah terlambat tidak mengubah hasil. CRM inti perlu merekam riwayat penjadwalan sebelum metrik ini dipakai. | Naik ≥15 poin persentase dari baseline |
| Waktu mencatat prospek | Median waktu dari mulai menambah lead sampai menyimpan interaksi pertama dan follow-up | ≤90 detik pada skenario uji yang sama |

## 2. Cakupan dan pendekatan

| Tahap | Ruang lingkup | Hasil yang dapat diperiksa |
| --- | --- | --- |
| Phase 1 · Fondasi | Monorepo, PRD, diagram Mermaid, migrasi PostgreSQL, data sintetis, shell responsif, template konfigurasi, panduan setup dan verifikasi | Reviewer dapat membuka shell dengan fixture sintetis, memahami arsitektur, dan menguji skema secara terpisah bila lingkungan database tersedia |
| Milestone berikutnya · CRM inti | Auth, lead CRUD, detail dan riwayat, follow-up manual, serta dashboard dari data tersimpan | Agen dapat menyelesaikan alur prospek hingga follow-up tanpa bantuan AI |
| Setelah CRM inti · Bantuan dan visibilitas | Ekstraksi dan draf AI, Kanban persistif, pengingat n8n, analytics, serta pengaturan terkait | Agen dapat meninjau hasil AI, melihat pergerakan pipeline, dan menerima pengingat internal |

**Batas produk** — WhatsApp dikirim secara manual oleh agen. Sistem tidak mengimpor riwayat WhatsApp, mengirim pesan otomatis, mengarang detail produk asuransi, atau menghasilkan rekomendasi produk maupun pertanggungan. Portal nasabah, pembayaran, dokumen klaim, dan kolaborasi tim berada di luar MVP.

| Pendekatan | Trade-off |
| --- | --- |
| **CRM dan follow-up sebagai inti, usulan untuk MVP** | Agen mendapat riwayat dan antrean follow-up yang dapat digunakan setiap hari. Input manual diperlukan hingga ekstraksi tersedia. |
| Mulai dari ekstraksi catatan AI | Mempercepat demonstrasi AI. Nilai hariannya masih bergantung pada riwayat, antrean, dan kontrol akses yang perlu dibangun juga. |
| Mulai dari pipeline Kanban | Memberi gambaran status prospek lebih awal. Manfaatnya bergantung pada kedisiplinan pembaruan status dan belum langsung menyelesaikan follow-up yang terlambat. |

## 3. User stories dan acceptance criteria MVP

Semua kriteria pada bagian ini menggambarkan perilaku produk setelah modul terkait diimplementasikan. Kriteria penerimaan Phase 1 ada di bagian 7.

| ID | User story | Acceptance criteria |
| --- | --- | --- |
| AUTH-01 | Sebagai agen, saya ingin masuk agar hanya saya yang bisa melihat catatan CRM saya. | Agen dengan akun valid dapat membuka CRM dan bisa keluar. Sesi yang kedaluwarsa kembali ke layar masuk. Permintaan tanpa sesi ditolak. Akun A tidak dapat menemukan, membaca, atau mengubah data akun B melalui UI, API, atau akses database sebagai pengguna. |
| DASH-01 | Sebagai agen, saya ingin melihat siapa yang perlu dihubungi hari ini. | Dashboard menampilkan follow-up terbuka yang terlambat, jatuh tempo hari ini, dan mendatang menurut zona waktu agen. Kartu membuka detail lead terkait. Kegagalan memuat data, loading, dan antrean kosong memiliki tampilan berbeda. |
| LEAD-01 | Sebagai agen, saya ingin menyimpan dan menemukan prospek tanpa membuka beberapa aplikasi. | Agen dapat membuat, mencari berdasarkan nama tampilan, mengedit, dan mengarsipkan lead. Nama tampilan wajib. Kontak opsional. Lead yang diarsipkan hilang dari daftar aktif dan pengingat, sementara riwayatnya tetap dapat dibuka melalui daftar arsip. |
| PIPE-01 | Sebagai agen, saya ingin memindahkan prospek sesuai tahap percakapan. | Board menampilkan tahap `New`, `Contacted`, `In discussion`, `Won`, dan `Lost`. Agen dapat berpindah tahap melalui kontrol yang dapat diakses dengan keyboard dan layar sentuh. Perubahan tersimpan setelah reload. Pemindahan gagal menampilkan kesalahan dan mengembalikan kartu ke tahap yang tersimpan. |
| HIST-01 | Sebagai agen, saya ingin membaca dan menambahkan riwayat interaksi. | Detail lead menampilkan interaksi terbaru lebih dulu, dengan waktu, kanal, dan isi catatan. Agen dapat mencatat interaksi manual. Catatan yang sudah disimpan terlihat setelah reload. Tampilan kosong memberi tindakan untuk menambah catatan. |
| AI-01 | Sebagai agen, saya ingin mengubah catatan bebas menjadi usulan data CRM yang bisa saya periksa. | Agen memilih catatan dan memulai ekstraksi. UI menampilkan catatan sumber, nilai usulan, dan bidang yang masih kosong. Agen dapat mengedit, memilih bidang yang akan diterapkan, atau membuang usulan. Hanya bidang yang disetujui berubah setelah penyimpanan. Timeout, output tidak valid, atau penyimpanan gagal tidak mengubah lead. |
| FUP-01 | Sebagai agen, saya ingin menjadwalkan, menjadwalkan ulang, menyelesaikan, atau membatalkan follow-up. | Agen dapat membuat lebih dari satu follow-up untuk sebuah lead. Judul dan waktu jatuh tempo wajib. Yang terbuka muncul di dashboard. Follow-up selesai atau batal keluar dari antrean aktif. Memuat ulang halaman mempertahankan jadwal dan status. |
| FUP-02 | Sebagai agen, saya ingin diingatkan saat follow-up jatuh tempo. | n8n memicu pengecekan terjadwal dan aplikasi mencatat pengingat dalam aplikasi. Retry untuk jadwal yang sama hanya menghasilkan satu pengingat. Lead arsip serta follow-up selesai atau batal dikecualikan saat pemeriksaan. |
| AI-02 | Sebagai agen, saya ingin mendapatkan draf pesan yang dapat saya edit sebelum menghubungi prospek. | Draf dibuat berdasarkan konteks yang dipilih dan diberi label AI. Agen dapat mengedit, membuang, atau menyetujui dan menyalin teks. Klaim produk yang belum terverifikasi tidak boleh masuk dalam draf. Waktu atau fakta yang tidak diketahui dihilangkan atau ditandai untuk dikonfirmasi. CRM tidak menyediakan pengiriman otomatis maupun mencatat draf yang disalin sebagai pesan terkirim. |
| ANA-01 | Sebagai agen, saya ingin melihat beban follow-up dan sebaran prospek. | Recharts menampilkan jumlah lead aktif per tahap dan status follow-up pada periode yang dipilih. Filter memakai zona waktu agen dan hanya mencakup datanya. Jumlah untuk fixture yang diketahui dapat dicocokkan dengan catatan sumber. Jika tidak ada data, UI menampilkan keadaan kosong. |
| SET-01 | Sebagai agen, saya ingin mengatur zona waktu dan pengingat internal. | Zona waktu dipilih dari nama zona IANA yang valid dan berlaku setelah disimpan. Timestamp asli tetap sama. Pengingat internal dapat dinonaktifkan tanpa menghapus jadwal follow-up. |

## 4. Alur utama MVP

```mermaid
flowchart TD
    A[Tambahkan lead] --> B[Catat interaksi]
    B --> C{Minta ekstraksi AI?}
    C -->|Ya| D[Periksa usulan dan edit bila perlu]
    D -->|Setujui bidang| E[Simpan perubahan terpilih]
    D -->|Buang| F[Jadwalkan follow-up]
    E --> F
    C -->|Tidak| F
    F --> G[Follow-up muncul di dashboard]
    G --> H{Minta draf AI?}
    H -->|Ya| I[Periksa, edit, dan salin draf]
    H -->|Tidak| J[Hubungi prospek secara manual]
    I --> J
    J --> K[Selesaikan follow-up dan catat hasil]
```

### Pengalaman shell Phase 1

Gunakan desain SaaS orisinal dengan konten yang mendahulukan daftar follow-up. Sidebar desktop menyediakan rute yang sama dengan drawer di ponsel. Dashboard, daftar Leads, dan detail lead menampilkan fixture dengan label `Demo · data sintetis`. Detail lead dibuka dari daftar atau dashboard. Pipeline, Follow-ups, Analytics, dan Settings dapat dibuka sebagai halaman placeholder yang menyatakan statusnya. Shell dan navigasi berfungsi. Tindakan yang belum tersambung tidak menampilkan konfirmasi berhasil.

## 5. Arsitektur usulan

```mermaid
flowchart LR
    Agent[Agen] --> Web[Next.js, TypeScript, Tailwind, shadcn/ui]
    Web -->|Sesi agen| Auth[Supabase Auth]
    Web -->|Bearer token dan operasi CRM| API[FastAPI]
    API -->|Operasi pengguna dalam konteks RLS| DB[(Supabase PostgreSQL)]
    API -->|Konteks minimum yang dipilih agen| AI[LLM API]
    N8N[n8n scheduler] -->|Jalur internal terautentikasi| API
    Web --> Charts[Recharts]
    Web -.->|Fixture Phase 1| Demo[Data sintetis lokal]
```

- Monorepo yang diusulkan memakai `apps/web/`, `apps/api/`, `supabase/`, `automation/`, dan `docs/`. Supabase CLI dapat menjadi jalur untuk menjalankan migrasi dan seed dari sumber skema yang sama. Phase 1 dapat mendemokan shell tanpa Supabase, penyedia LLM, atau n8n.
- FastAPI menjadi batas bisnis untuk operasi CRM. Ia memvalidasi token Supabase dan menggunakan konteks pengguna untuk akses CRM agar row-level security (RLS) tetap berlaku. Rahasia server hanya berada di backend. Jalur scheduler memakai kredensial internal terpisah dan dibatasi pada proses pengingat.
- Pemilik data MVP adalah satu akun agen per ruang data. Semua entitas CRM membawa `agent_id`. Foreign key gabungan menjaga agar catatan anak dan lead induk dimiliki agen yang sama. Kebijakan RLS diperlukan sejak migrasi awal untuk data privat. Perlu dua identitas uji untuk membuktikan isolasi sebelum fitur data nyata dirilis.
- Simpan waktu sebagai `timestamptz` dan tentukan “hari ini” dari zona waktu agen. Zona waktu awal diusulkan menggunakan pilihan browser dengan fallback UTC. Indeks mencakup lookup lead menurut pemilik dan tahap, riwayat menurut lead dan waktu, serta antrean follow-up menurut pemilik dan waktu jatuh tempo.
- Analitik awal dihitung dari data operasional yang sudah difilter per pemilik. Ini menghindari infrastruktur analitik terpisah, dengan konsekuensi query perlu ditinjau jika volume bertambah.

## 6. Model data konseptual

```mermaid
erDiagram
    AUTH_USER ||--o| AGENT_PROFILE : has
    AGENT_PROFILE ||--o{ LEAD : owns
    LEAD ||--o{ INTERACTION : records
    LEAD ||--o{ FOLLOW_UP : schedules
    LEAD ||--o{ AI_ARTIFACT : has
    INTERACTION o|--o{ AI_ARTIFACT : provides_context
    FOLLOW_UP ||--o{ REMINDER_EVENT : generates
```

| Entitas | Aturan yang perlu dijaga |
| --- | --- |
| `agent_profiles` | ID unik merujuk ke pengguna Supabase Auth. Menyimpan zona waktu dan preferensi pengingat. Relasi opsional pada diagram mengakomodasi akun yang belum selesai diprovisikan. |
| `leads` | Nama tampilan nonkosong. Tahap dari himpunan yang ditetapkan. `archived_at` menandai arsip. Validasi arsip pada operasi penjadwalan dan pengingat. |
| `interactions` | Lead wajib. Waktu kejadian dan isi catatan wajib. Kanal dari himpunan yang disetujui. |
| `follow_ups` | Lead, judul, waktu jatuh tempo, dan status wajib. Status `open`, `completed`, atau `cancelled`. Waktu selesai hanya diisi untuk status `completed`. |
| `ai_artifacts` | Jenis `extraction` atau `message_draft`. Status `pending_review`, `approved`, atau `discarded`. Riwayat sumber yang dirujuk harus berasal dari lead dan agen yang sama. Catatan sumber tersimpan terpisah dari hasil usulan. |
| `reminder_events` | Follow-up wajib. Kombinasi ID follow-up dan waktu jadwal yang diperiksa bersifat unik untuk mencegah duplikasi ketika scheduler dijalankan ulang. |

Migrasi Phase 1 mencakup seluruh entitas pada diagram, termasuk tabel untuk AI dan pengingat. Transaksi persetujuan AI, penjadwalan n8n, dan riwayat perubahan tenggat untuk metrik pilot dibangun pada milestone masing-masing.

Data contoh mencakup dua akun sintetis untuk pengujian isolasi, lead di setiap tahap, serta follow-up terlambat, hari ini, mendatang, selesai, dan batal. Pakai identitas fiktif dan hindari nomor kontak yang bisa dihubungi. Pemindahan tahap atau pengarsipan tidak menghapus histori. Aturan retensi dan penghapusan permanen ditetapkan sebelum pilot dengan data nyata.

### Kontrol data dan AI

- Fixture, dokumentasi, dan tangkapan layar demo hanya memakai data sintetis. Aplikasi tidak mencetak rahasia, catatan prospek, atau hasil AI mentah ke log, analitik penggunaan, atau pesan error.
- Permintaan ke penyedia LLM hanya memuat konteks yang agen pilih dan diperlukan untuk tugasnya. Gunakan validasi skema dan daftar field yang boleh diubah. Nilai yang tidak ditemukan dibiarkan kosong. Catatan sumber diperlakukan sebagai data, termasuk bila berisi instruksi yang menyerupai prompt.
- Persetujuan ekstraksi dan pembaruan CRM terjadi dalam satu transaksi. Permintaan persetujuan ulang tidak menerapkan perubahan dua kali. Untuk penyalinan draf, salin versi yang sudah diperiksa agen. Pembuatan draf tidak dicatat sebagai interaksi terkirim.
- Gunakan status error yang membantu agen melanjutkan pekerjaan manual ketika layanan AI tidak tersedia. Jangan sertakan kalkulasi atau klaim premi, manfaat, pengecualian, kelayakan, dan rekomendasi produk yang dibuat AI.

## 7. Acceptance criteria Phase 1

| ID | Bukti penerimaan |
| --- | --- |
| P1-01 | Inventaris workspace dan versi alat lokal dicatat. Panduan menandai dependensi yang belum tersedia. |
| P1-02 | Monorepo memiliki direktori frontend, backend, database, automation, dan dokumentasi. Frontend dapat dimulai dengan satu skrip yang terdokumentasi. Backend menyediakan health check yang dapat dijalankan tanpa rahasia. |
| P1-03 | PRD mencakup cerita pengguna, kriteria per modul, alur, batas fase, asumsi, dan trade-off. |
| P1-04 | Diagram workflow, arsitektur, dan ERD dapat dibaca di renderer yang mendukung Mermaid dan konsisten dengan nomenklatur skema yang diimplementasikan. |
| P1-05 | Migration dapat diterapkan berurutan pada database Supabase kosong. Skema memuat primary key, foreign key, aturan pemilik, status yang valid, indeks yang relevan, dan RLS. |
| P1-06 | Layout lulus smoke check desktop dan ponsel. Sidebar atau drawer dapat dipakai dengan keyboard. Navigasi aktif terlihat dan konten dapat diakses tanpa scroll horizontal pada lebar 375 px. Data demo dan fitur yang belum tersambung ditandai. |
| P1-07 | Template env menjelaskan variabel publik, rahasia backend, dan konfigurasi opsional. File env lokal diabaikan Git. Shell demo dan health check dapat dijalankan tanpa mengisi kredensial nyata. |
| P1-08 | Seed sintetis dapat diulang dari reset database, memuat kasus yang tercantum di bagian 6, dan mendukung verifikasi lintas pemilik. |
| P1-09 | README berisi prasyarat, cara memasang dependensi, perintah menjalankan layanan, konfigurasi, migrasi, seed, dan cara membuka demo. |
| P1-10 | Jalankan dan catat hasil lint serta build frontend. Jalankan smoke test backend dengan Pytest dan navigasi dengan Playwright jika lingkungan mendukung. Sebelum menyatakan verifikasi database selesai, jalankan migrasi, seed, dan cek RLS dengan dua akun sintetis pada Supabase lokal yang baru di-reset atau lingkungan uji terisolasi yang telah disetujui. Jika lingkungan itu belum tersedia, catat verifikasi database sebagai tertunda. |
| P1-11 | Phase 1 tidak membutuhkan koneksi AI, aktivasi workflow n8n, atau integrasi pengiriman WhatsApp. Review Phase 1 menjadi titik berhenti sebelum CRM inti dibangun. |

## 8. Asumsi untuk review dan kondisi lingkungan

| Keputusan | Usulan dan konsekuensi |
| --- | --- |
| Kepemilikan | Satu akun per agen memberi model akses yang sederhana. Dukungan tim kelak membutuhkan entitas workspace, keanggotaan, dan migrasi kepemilikan. |
| Pengingat | Mulai dari notifikasi dalam aplikasi. Agen menerima pengingat saat membuka aplikasi. Kanal email atau push memerlukan keputusan produk tersendiri. |
| Onboarding | Pilot memakai akun yang disiapkan untuk peserta. Registrasi publik dan kebijakan undangan dibahas sebelum akses diperluas. |
| Bahasa | Pilot diasumsikan memakai antarmuka berbahasa Indonesia. Label tahap berbahasa Inggris di dokumen adalah nama kerja untuk skema dan dapat diberi padanan di UI. |
| Data dan penyedia AI | Pemilihan penyedia, batas retensi, dan aturan pemrosesan data dievaluasi sebelum integrasi AI digunakan dengan data prospek nyata. Keputusan ini tidak diperlukan untuk shell sintetis. |

Saat ditelaah, workspace masih kosong dan belum memiliki repositori Git. Node.js 24.18.0, npm 11.16.0, Python 3.12.10, dan Git 2.56.0 tersedia. Docker, Supabase CLI, dan `psql` tidak ditemukan di PATH. Ketersediaan database lokal perlu diverifikasi saat implementasi. Build, lint, dan tes aplikasi belum memiliki proyek untuk dijalankan.

**Urutan yang direkomendasikan** — setelah review PRD, bangun fondasi Phase 1 dan tinjau hasilnya. Milestone berikutnya membuat satu alur terverifikasi dari masuk, membuat lead, mencatat interaksi, menjadwalkan follow-up, hingga menyelesaikannya dari dashboard.
