\# MASTER RESET PROMPT — ANTIGRAVITY (SKINCLUV SINTESIS PIVOT)

HENTIKAN seluruh asumsi, rencana kerja, dan memori dari sesi sebelumnya.

Proyek Skincluv telah melakukan pivot resmi pada 2026-12-24 dari aplikasi B2C Asisten Wajah menjadi **Skincluv Sintesis (B2B/Prosumer Compliance Checker + Hosted Link-in-Bio Widget + PLG Alat Gratis Tanpa Login)**.

\## Aturan Wajib Sebelum Menulis Satu Baris Kode Pun:

1\. **BACA DULU** secara berurutan dokumen otoritatif terbaru di repo:

   \- `docs/decisions.md` (khususnya **ADR 005** — ini sumber kebenaran tertinggi, menggantikan ADR 003/004 untuk arah produk).

   \- `AGENTS.md` (khususnya daftar **DO NOT RESURRECT**, revisi Invarian 2 & 19, serta **Invarian 24–28**).

   \- `docs/handoff/2026-12-24-pivot-skincluv-sintesis-mvp.md`.

2\. **ABAIKAN** arah lama B2C di `README.md`, `docs/project-brief.md`, `docs/glossary.md`, dan migrasi paket/misi lama jika bertentangan dengan ADR 005.

3\. **JANGAN** menghapus kode historis `/face-scan` atau constraint DB `universal_ai` & `face_validation = 0`—cukup bekukan melalui feature flag `VITE_ENABLE_FACE_SCAN=false` sesuai ADR 005.

4\. **DILARANG** mengerjakan fitur di luar backlog aktif atau menyentuh item **TAHAP 3 (STRICT HOLD)**.

5\. **KERJAKAN HANYA 1 TAHAP PER SESI.** Mulai dari **TAHAP 0** terlebih dahulu.

\## Format Kerja yang Saya Minta Sekarang:

1\. Konfirmasi bahwa kamu telah membaca `ADR 005`, `AGENTS.md`, dan `docs/handoff/2026-12-24-pivot-skincluv-sintesis-mvp.md`.

2\. Audit langsung isi repositori saat ini (`supabase/migrations/`, `supabase/functions/`, `src/routes/`, `src/components/faq/`, `src/components/legal/`, dan root config) untuk memetakan file persis mana saja yang terdampak oleh **TAHAP 0 (T0.1 s.d. T0.5)**.

3\. Tampilkan **rencana perubahan file per file** untuk TAHAP 0 saja dan tunggu persetujuan saya sebelum melakukan edit atau membuat migrasi.

4\. Setelah saya setujui dan kamu selesai mengeksekusi TAHAP 0, wajib jalankan dan laporkan hasil nyata dari:

   \- `npm run lint`

   \- `npx tsc -b && npm run build` (serta cek `build:app` dan `build:admin`)

   \- `npx vitest run`

   Jangan lanjut ke TAHAP 1 sebelum seluruh gerbang verifikasi TAHAP 0 lulus 100%.

