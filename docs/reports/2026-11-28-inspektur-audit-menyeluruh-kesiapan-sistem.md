# Laporan: `/role-inspektur` — Audit Menyeluruh Kesiapan Sistem, Skeptisisme Celah Kritis, Paritas FE-BE-DB, & Inventarisasi File Gemuk

- **Tanggal:** 2026-11-28
- **Auditor:** `/role-inspektur` (Mode: Audit-Only / Read-Only, 0 Modifikasi Kode)
- **Tujuan:** Menemukan celah sekecil mungkin pada paritas Frontend-Backend-Database, inkonsistensi arsitektur, potensi OOM/crash pada query tanpa batas, audit anti-AI-slop & aksesibilitas, serta memetakan file-file gemuk (*god components*) yang rawan regresi.

---

## 1. Ringkasan Eksekutif & Skor Kelayakan Kesiapan Sistem

| Aspek Penilaian | Skor (1–10) | Status | Keterangan Singkat |
| :--- | :---: | :---: | :--- |
| **Compiler & Linting** | **10.0** | 🟢 Lolos Sempurna | `tsc -b && vite build` 0 error (2.013 modul bersih). Linter bebas syntax error. |
| **Paritas DB ↔ RPC ↔ TS** | **9.6** | 🟢 Sangat Kuat | 15/15 RPC aktif memiliki signature dan RLS identik 1:1 antara SQL dan TypeScript. |
| **Integritas Finansial & Transaksi** | **9.5** | 🟢 Sangat Kuat | Derivasi harga murni dari `subscription_tiers.price_idr`, HMAC-SHA256 Tripay terproteksi, idempotensi teruji. |
| **Skalabilitas Query Admin (Memory Leak/OOM)** | **6.5** | 🔴 Kritis / Perlu Aksi | 4 halaman admin melakukan `.select()` tabel log & transaksi **tanpa `.limit()` dan tanpa filter tanggal**. |
| **Modularitas File & Struktur Kode** | **6.0** | 🟡 Utang Teknis | 8 file berukuran raksasa (>1.000 hingga 2.485 baris), memadukan logika bisnis, audio/video, SVG, dan multi-modal. |
| **Aksesibilitas & Standar Anti-AI-Slop** | **8.2** | 🟡 Perlu Polishing | 144 pemakaian `transition: all` di CSS, modal overlay tanpa tombol Escape keyboard, 2 kebocoran kata "koin". |
| **Skor Kesiapan Keseluruhan** | **8.3 / 10** | 🟢 Siap Uji Tim | **Sangat stabil untuk pengujian user/tim baru**, namun wajib segera menerapkan limit query sebelum peluncuran massal. |

---

## 2. Matriks Paritas End-to-End (UI ➔ Edge Function / RPC ➔ Database)

Pemeriksaan menyeluruh pada 15 RPC dan seluruh pemanggilan Edge Function membuktikan bahwa sistem berada pada kondisi sinkron tinggi tanpa tabel fiktif:

| Fitur / Halaman | Trigger Frontend (`src/`) | Jembatan Backend (`supabase/functions/` atau RPC) | Target Database | Status Paritas |
| :--- | :--- | :--- | :--- | :--- |
| **Scan Wajah AI** | `FaceScanPage.tsx` | Edge `invoke-ai` (`face_validation` & `face_analysis`) | `face_scans`, RPC `deduct_quota`, RPC `deduct_coins` | 🟢 **100% Sinkron** (Idempotensi SHA-256 aktif) |
| **Scan Komposisi Skincare** | `IngredientScanPage.tsx` | Edge `invoke-ai` (`ingredient_scan`) | `ingredient_scans`, `skincare_ingredients`, RPC `ingest_ingredient_scan_knowledge` | 🟢 **100% Sinkron** (Flywheel berjalan di background) |
| **Skinsistant AI Chatbot** | `ChatbotPage.tsx` | Edge `invoke-ai` (`chatbot`) | `chat_sessions`, `chat_messages`, `user_clinical_memories` | 🟢 **100% Sinkron** (Consent UU PDP aktif) |
| **Dashboard Pengguna** | `DashboardPage.tsx` | RPC `get_dashboard_overview` | `face_scans`, `ingredient_scans`, `user_missions` | 🟢 **100% Sinkron** (Semua field canonical cocok 1:1) |
| **Klaim & Tracking Misi** | `MissionsPage.tsx` | RPC `record_mission_progress`, RPC `claim_mission` | `missions`, `user_missions`, `coin_transactions` | 🟢 **100% Sinkron** |
| **Riwayat Transaksi & Topup** | `TransactionHistoryPage.tsx` | Query Supabase SDK + RPC `get_user_financial_profile` | `tripay_invoices`, `coin_transactions`, `subscriptions` | 🟢 **100% Sinkron** |
| **Pengaturan Kunci API Admin** | `AdminModelsPage.tsx` | Edge `admin-set-api-key` | Supabase Vault (`vault.decrypted_secrets`), `ai_models` | 🟡 **Inkonsisten Transport** *(Menggunakan raw `fetch` bukan `supabase.functions.invoke`)* |
| **Ledger Biaya Vendor Admin** | `AdminFinancialsPage.tsx` | Query Supabase SDK + RPC `record_provider_deposit` | `ai_request_logs`, `provider_deposits`, `provider_balances` | 🔴 **Risiko OOM** *(Unbounded query pada tabel log)* |

---

## 3. Investigasi Temuan & Bukti Empiris Celah (Skeptical Audit Findings)

### Celah #1: [KRITIS] Query Tanpa Batas (Unbounded Query) pada Halaman Admin Berisiko OOM / Browser Freeze
- **Tingkat Keparahan:** TINGGI (High Scalability & Denial-of-Service Risk)
- **Lokasi Kode:**
  1. [src/pages/admin/AdminFinancialsPage.tsx:188-205](file:///home/kangjessy/Documents/projects/skinscan/skincluv/src/pages/admin/AdminFinancialsPage.tsx#L188-L205):
     ```ts
     const { data: logsData, error: logsErr } = await supabase
       .from('ai_request_logs')
       .select('id, feature_id, model_config_id, tokens_used, cost_usd, latency_ms, status, created_at, ai_features(slug)')
       .order('created_at', { ascending: false })
     ```
     *Fakta:* Tidak ada `.limit()`, tidak ada `.range()`, dan tidak ada filter tanggal `.gte('created_at', ...)`.
  2. [src/pages/admin/AdminFinancialsPage.tsx:206-209](file:///home/kangjessy/Documents/projects/skinscan/skincluv/src/pages/admin/AdminFinancialsPage.tsx#L206-L209):
     ```ts
     const { data: invData } = await supabase
       .from('tripay_invoices')
       .select('id, amount, status, paid_at, created_at')
     ```
     *Fakta:* Mengambil seluruh invoice seumur hidup tanpa batas.
  3. [src/pages/admin/AdminUsersPage.tsx:93](file:///home/kangjessy/Documents/projects/skinscan/skincluv/src/pages/admin/AdminUsersPage.tsx#L93):
     ```ts
     .from('profiles').select('*') // Tanpa pagination limit
     ```
  4. [src/pages/admin/AdminTransactionsPage.tsx:82-108](file:///home/kangjessy/Documents/projects/skinscan/skincluv/src/pages/admin/AdminTransactionsPage.tsx#L82-L108):
     ```ts
     .from('tripay_invoices').select('...') // Tanpa limit
     ```
- **Dampak Nyata:** Ketika pengguna mulai banyak dan `ai_request_logs` mencapai puluhan ribu baris, browser admin akan mencoba mem-parse puluhan megabyte JSON sekaligus, menyebabkan tab browser macet (*Out of Memory* / freeze) dan konsumsi bandwidth egress Supabase melonjak tajam.
- **Rekomendasi:** Batasi query default ke 30 hari terakhir (`.gte('created_at', thirtyDaysAgoISO)`) atau pasang paginasi server-side / `.limit(500)`.

---

### Celah #2: [ARSITEKTUR] Penggunaan Raw `fetch` Mengabaikan Standar `supabase.functions.invoke`
- **Tingkat Keparahan:** SEDANG (Architectural Drift)
- **Lokasi Kode:** [src/pages/admin/AdminModelsPage.tsx:143](file:///home/kangjessy/Documents/projects/skinscan/skincluv/src/pages/admin/AdminModelsPage.tsx#L143) & [Baris 220](file:///home/kangjessy/Documents/projects/skinscan/skincluv/src/pages/admin/AdminModelsPage.tsx#L220)
- **Kutipan Kode:**
  ```ts
  const res = await fetch(`${supabaseUrl}/functions/v1/admin-set-api-key`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session?.access_token}`,
    },
    body: JSON.stringify({ ... }),
  })
  ```
- **Masalah:** Di seluruh aplikasi, komunikasi ke Edge Functions menggunakan `supabase.functions.invoke('nama-function', { body: { ... } })`. Penggunaan raw `fetch` dengan manual token parsing rentan gagal jika token sedang refresh di latar belakang atau jika base URL Supabase berubah.
- **Rekomendasi:** Refactor kedua pemanggilan tersebut ke `supabase.functions.invoke('admin-set-api-key', { body: { ... } })`.

---

### Celah #3: [RESILIENSI] Panggilan Background Asinkron Tanpa `EdgeRuntime.waitUntil`
- **Tingkat Keparahan:** SEDANG (Edge Function Premature Termination Risk)
- **Lokasi Kode:** [supabase/functions/invoke-ai/index.ts:180-192](file:///home/kangjessy/Documents/projects/skinscan/skincluv/supabase/functions/invoke-ai/index.ts#L180-L192)
- **Kutipan Kode:**
  ```ts
  // Catat rate limit hit ke ai_request_logs untuk auditability
  supabaseService
    .from('ai_request_logs')
    .insert({ ... })
    .then(() => {}, (rlErr) => console.warn(...))
  ```
- **Masalah:** Pada Deno Deploy / Supabase Edge Runtime, unhandled promise yang tidak dibungkus dalam `EdgeRuntime.waitUntil(promise)` dapat langsung diputus saat response HTTP selesai dikirim ke browser. Akibatnya log rate limit berpotensi tidak tersimpan di database.
- **Rekomendasi:** Bungkus dengan guard Deno Edge Runtime:
  ```ts
  if (typeof (globalThis as any).EdgeRuntime?.waitUntil === 'function') {
    (globalThis as any).EdgeRuntime.waitUntil(logPromise)
  }
  ```

---

### Celah #4: [DIAGNOSTIK PENGGUNA] Penjelasan Mengapa Scan Komposisi Tercatat 4 Kali pada Screenshot User
- **Konteks:** User melihat 4 baris log di Admin Log: 1 baris utama berdurasi 26.420 ms (8.034 token, Rp 169,5) dan 3 baris cepat berdurasi 2–3 detik (masing-masing ~450 token, ~Rp 7).
- **Hasil Investigasi Kode:**
  1. **Akar Masalah:** Di [supabase/functions/invoke-ai/index.ts:1762-1765](file:///home/kangjessy/Documents/projects/skinscan/skincluv/supabase/functions/invoke-ai/index.ts#L1762-L1765), fungsi `enrichMissingIngredientsWithGemini` mendeteksi bahan kosmetik baru yang belum terdaftar di database `skincare_ingredients`, lalu mengambil hingga 3 bahan teratas (`trulyMissing.slice(0, 3)`).
  2. Fungsi tersebut kemudian melakukan panggilan Gemini satu per satu di loop latar belakang (`for (const name of trulyMissing)`).
  3. **Status Saat Ini:** Kode telah di-hardened pada commit `d5dc30c` (RFC 021) sehingga seluruh background enrichment disimpan ke dalam field `parentLog.raw_output.background_enrichments` dan **TIDAK LAGI membuat baris terpisah di tabel utama**. Dengan demikian, tabel admin log kini murni menampilkan 1 baris per scan pengguna.

---

### Celah #5: [KONSISTENSI TERMINOLOGI] Kebocoran Kata "Koin" pada UI Pengguna
- **Tingkat Keparahan:** RENDAH (Copywriting / Vocabulary Polish)
- **Lokasi:**
  1. [src/pages/app/DashboardPage.tsx:1163](file:///home/kangjessy/Documents/projects/skinscan/skincluv/src/pages/app/DashboardPage.tsx#L1163):
     - *Teks Sekarang:* `"Mutasi saldo koin masuk & terpakai"`
     - *Teks Kanonikal (Invarian 23):* `"Mutasi saldo AI Credits masuk & terpakai"`
  2. [src/pages/app/AppFaqPage.tsx:276](file:///home/kangjessy/Documents/projects/skinscan/skincluv/src/pages/app/AppFaqPage.tsx#L276):
     - *Teks Sekarang:* `"saldo koin permanen"`
     - *Teks Kanonikal (Invarian 23):* `"saldo AI Credits permanen"`

---

### Celah #6: [AKSESIBILITAS & ANTI-AI SLOP] Performa CSS & Navigasi Keyboard Modal
- **Tingkat Keparahan:** RENDAH (UI Polish & A11y)
- **Temuan:**
  1. **144 Pemakaian `transition: all`:** Tersebar di `src/styles/admin-responsive.css`, `public-layout.css`, dan `cards.css`. Menurut Vercel Web Interface Guidelines, `transition: all` memaksa browser me-recalculate layout untuk properti yang tidak perlu. Disarankan menggantinya menjadi properti eksplisit seperti `transition: transform 0.18s ease, opacity 0.18s ease`.
  2. **Backdrop Modal Tanpa Handler Escape Key:** Elemen overlay modal (`.cluv-modal-overlay`, `.coin-modal-overlay`, `.cluv-chat-drawer-overlay`) hanya menangani mouse `onClick`, belum dilengkapi `onKeyDown` listener untuk tombol `Escape` keyboard dan atribut ARIA `role="dialog"` serta `aria-modal="true"`.

---

## 4. Inventarisasi File Gemuk (*God-Components Inventory*)

Pemeriksaan ukuran file mendeteksi 8 file dengan kompleksitas sangat tinggi (>1.000 baris kode):

| No | File Path | Baris | Kompleksitas & Alasan Gemuk | Rekomendasi Dekomposisi Masa Depan |
| :---: | :--- | :---: | :--- | :--- |
| 1 | `src/pages/admin/AdminFinancialsPage.tsx` | **2.485** | Menampung kalkulator WAC, diagram tren bulanan SVG manual, 4 modal CRUD deposit/vendor, dan tabel histori log. | Pisahkan menjadi `FinancialKpis.tsx`, `MonthlyTrendChart.tsx`, `VendorLedgerTable.tsx`, dan `Modals/*.tsx`. |
| 2 | `supabase/functions/invoke-ai/index.ts` | **2.154** | Menangani auth, kuota, rate limit, MediaPipe/Gemini mesh, OCR, ingredient parsing, chatbot streaming, dan knowledge flywheel. | Pecah modul per fitur ke `_shared/handlers/{face,ingredient,chatbot}.ts`. |
| 3 | `src/pages/app/FaceScanPage.tsx` | **1.446** | Menggabungkan webcam streaming, MediaPipe Wasm, visual score ring, rekomendasi produk, dan modal konfirmasi kredit. | Ekstrak hook kamera ke `useCameraStream.ts` dan kartu hasil ke `FaceScanResultView.tsx`. |
| 4 | `src/pages/app/IngredientScanPage.tsx` | **1.419** | Menggabungkan uploader foto, OCR canvas, editor teks manual, tabel bahan berbahaya/aman, dan bottom-sheet panduan. | Pisahkan mode upload dan mode analisa ke subkomponen mandiri. |
| 5 | `src/pages/app/ChatbotPage.tsx` | **1.305** | Mengatur streaming parser, memory consent drawer, session history slider, dan auto-scroll chat window. | Ekstrak drawer riwayat percakapan ke `ChatSessionDrawer.tsx`. |
| 6 | `src/pages/app/DashboardPage.tsx` | **1.270** | Mengatur bento greeting, widget cuaca UV, skin assessment ring, SVG line chart tren, active missions list, dan product scans. | Ekstrak kartu bento ke folder `src/components/dashboard/`. |
| 7 | `src/pages/admin/AdminUsersPage.tsx` | **1.090** | Menampung tabel user, filter role, audit log modal, dan pengubah status akun. | Ekstrak tabel dan filter toolbar ke komponen terpisah. |
| 8 | `src/pages/admin/AdminTransactionsPage.tsx` | **1.028** | Menampung invoice filtering, status badge, modal detail pembayaran Tripay, dan ekspor CSV. | Ekstrak modal detail transaksi ke `TransactionDetailModal.tsx`. |

---

## 5. Tindak Lanjut & Rekomendasi Tiket Handoff

Sesuai Protokol Tim Peran (`.agents/rules/team-protocol.md`), temuan ini didistribusikan ke peran pembangun:
1. **Tiket `014-inspektur-to-frontend-unbounded-queries-and-a11y.md`**: Ditujukan kepada `role-frontend` untuk menerapkan limit query di admin, perbaikan terminologi "AI Credits" di dashboard/FAQ, dan penambahan handler Escape key pada modal overlay.
2. **Tiket `015-inspektur-to-backend-edge-runtime-waituntil-and-modularization.md`**: Ditujukan kepada `role-backend` untuk membungkus unhandled background logging dengan `EdgeRuntime.waitUntil` dan merefaktor raw `fetch` di `AdminModelsPage.tsx` menjadi `supabase.functions.invoke`.
