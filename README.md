# Insurance Agent Copilot

CRM dan asisten follow-up untuk agen asuransi independen. Phase 1 menyediakan shell demo responsif, health check FastAPI, serta skema dan fixture Supabase untuk review.

| Bagian | Lokasi | Status Phase 1 |
| --- | --- | --- |
| Web | `apps/web/` | Dashboard, daftar dan pencarian prospek, detail, dan riwayat menggunakan data sintetis. Navigasi berfungsi. |
| API | `apps/api/` | `GET /health` berfungsi tanpa kredensial. |
| Database | `supabase/` | Migrasi PostgreSQL, seed dua akun sintetis, dan tes isolasi disediakan terpisah dari web. |
| Automation | `automation/` | Kontrak pengingat internal dan template env. Workflow n8n belum diaktifkan. |
| Produk dan arsitektur | `docs/` | [PRD](docs/PRD.md), [diagram dan keputusan arsitektur](docs/architecture.md). |

Pipeline, penjadwalan follow-up, analytics, dan pengaturan tampil sebagai placeholder berlabel. Login Supabase, CRUD persistif, integrasi LLM, dan peninjauan hasil AI dijadwalkan setelah fondasi. Pesan WhatsApp dikirim manual oleh agen.

## Menjalankan demo web

Prasyaratnya Node.js 22 atau lebih baru dan npm. Perintah berikut dijalankan dari root repo di PowerShell.

```powershell
npm.cmd ci
npm.cmd run dev
```

Buka [localhost:3000](http://localhost:3000). Pilih follow-up pada Dashboard untuk membuka detail prospek, atau gunakan pencarian di menu Prospek. Shell berjalan tanpa file env, database, LLM, atau n8n.

## Menjalankan API

Gunakan Python 3.12. Buka terminal kedua di root repo.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r apps/api/requirements-dev.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir apps/api --reload --port 8000
```

Buka [localhost:8000/health](http://localhost:8000/health) untuk memeriksa respons `{"status":"ok"}`. Dokumentasi API tersedia di [localhost:8000/docs](http://localhost:8000/docs).

## Menyiapkan Supabase lokal

Mulai runtime Docker yang kompatibel dan gunakan Supabase CLI. Perintah `npm exec` di bawah menjalankan CLI tanpa menambahkannya ke dependensi proyek. Konfigurasi Supabase sudah tersedia. Reset menghapus data database **lokal** dan mengisinya ulang dengan fixture sintetis. [Panduan Supabase lokal](https://supabase.com/docs/guides/local-development) · [Referensi reset](https://supabase.com/docs/reference/cli/supabase-db-reset)

```powershell
npm.cmd exec --yes --package=supabase -- supabase start
npm.cmd exec --yes --package=supabase -- supabase db reset --local
npm.cmd exec --yes --package=supabase -- supabase test db
```

Seed membuat dua identitas khusus untuk pengujian RLS. Identitas tersebut tidak memiliki kredensial login. Tes pgTAP menggunakan SQL role dan klaim sintetis untuk memeriksa akses pengguna dan anonim pada stack lokal. [Panduan tes database Supabase](https://supabase.com/docs/guides/database/testing)

## Konfigurasi

Template tersedia di `apps/web/.env.example`, `apps/api/.env.example`, dan `automation/.env.example`. Semuanya opsional untuk Phase 1. Saat integrasi berikutnya membaca konfigurasi, gunakan env lokal yang diabaikan Git atau pengelola rahasia. Hanya URL Supabase dan publishable key yang direncanakan untuk browser. Simpan LLM API key dan rahasia pengingat di lingkungan server.

## Build, lint, dan tes

```powershell
npm.cmd run lint
npm.cmd run build
npm.cmd run typecheck
npm.cmd exec -w @copilot/web -- playwright install chromium --only-shell
npm.cmd run test:e2e

Push-Location apps/api
..\..\.venv\Scripts\python.exe -m pytest
..\..\.venv\Scripts\python.exe -m ruff check .
Pop-Location
```

Playwright memakai hasil build produksi dan menjalankan server uji pada port 3100. Jika port itu terpakai, set `$env:PLAYWRIGHT_PORT = "3101"` sebelum menjalankan tes. Jika Chromium bawaan gagal diluncurkan di Windows dan Chrome sudah terpasang, set `$env:PLAYWRIGHT_CHANNEL = "chrome"`. Jalankan perintah database terpisah setelah Supabase lokal aktif.

## Hasil verifikasi Phase 1

Diperiksa pada Windows dengan Node.js 24.18.0, npm 11.16.0, Python 3.12.10, dan Git 2.56.0.

| Pemeriksaan | Hasil |
| --- | --- |
| Next.js build, ESLint, TypeScript | Lulus. Delapan pemeriksaan respons HTTP pada build produksi lulus, dan dashboard dev merespons HTTP 200. |
| Playwright | Tiga tes lulus dalam dua putaran (6/6), mencakup navigasi dan riwayat prospek, pencarian dan halaman kosong, serta drawer keyboard pada lebar 375 px. |
| Pytest dan Ruff | 1 tes health check lulus. Ruff lulus. |
| Mermaid | 6 blok diagram di PRD dan dokumen arsitektur berhasil diparse. |
| SQL dan kepemilikan | Migrasi, dua kali seed, dan 13 pemeriksaan fixture, RLS, dan constraint lulus pada PostgreSQL 19 tertanam dengan role dan fungsi Supabase Auth simulasi. |
| Supabase lokal | Tertunda. Docker dan Supabase CLI belum tersedia di mesin verifikasi. Jalankan reset dan suite pgTAP pada stack Supabase PostgreSQL 17 menggunakan perintah di atas. |
