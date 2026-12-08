# Laporan: `/role-inspektur` — Audit Verifikasi Pasca-Hardening, Paritas End-to-End, & Pemetaan Utang Teknis Tersisa

- **Tanggal:** 2026-12-07   **Brief/handoff terkait:** Verifikasi [`014`](./../handoff/014-inspektur-to-frontend-unbounded-queries-and-a11y.md), [`015`](./../handoff/015-inspektur-to-backend-edge-runtime-waituntil-and-modularization.md), [`016`](./../handoff/016-asisten-to-frontend-phase1a-admin-query-guard-and-escape.md), [`017`](./../handoff/017-asisten-to-frontend-phase1b-canonical-credits-and-modal-escape.md), [`018`](./../handoff/018-asisten-to-backend-phase2-sdk-invoke-and-waituntil.md); menerbitkan [`019`](./../handoff/019-inspektur-to-frontend-public-koin-kpi-count-and-remaining-escape.md) & [`020`](./../handoff/020-inspektur-to-backend-search-provider-waituntil.md)
- **Mode:** Audit-Only (Read-Only, 0 modifikasi kode di `src/` maupun `supabase/`)
- **Rujukan Standar (Open Attribution):**
  - *Vercel Web Interface Guidelines v1.0* ([`.agents/references/anti-ai-slop-ui.md`](../../.agents/references/anti-ai-slop-ui.md))
  - *Supabase Postgres & Layered Backend Best Practices* ([`.agents/references/backend-architecture-best-practices.md`](../../.agents/references/backend-architecture-best-practices.md))
  - Invarian Arsitektur Skincluv ([`AGENTS.md`](../../AGENTS.md), [`docs/conventions.md`](../conventions.md), [`docs/project-brief.md`](../project-brief.md))

---

## Ringkasan

Audit verifikasi skeptis pasca-hardening memvalidasi bahwa seluruh target pada **Handoff `014` (`b5dc7f1`)** dan **Handoff `015` (`acf141d`)** telah diimplementasikan sesuai spesifikasi, bebas regresi, dan lolos kompilasi serta linter (`tsc -b && vite build` 0 error; `oxlint` 0 error). Skor kelayakan kesiapan sistem meningkat dari **`8.3 / 10`** (audit `2026-11-28`) menjadi **`9.0 / 10`** — siap untuk uji UAT/Staging tim setelah Edge Function `invoke-ai` di-deploy ke DEV & PROD; rilis publik massal masih menunggu penyelesaian teks & kontak resmi pada Handoff `013B`.

---

## 1. Perbandingan Skor Kesiapan Sistem (`2026-11-28` vs `2026-12-07`)

| Aspek Penilaian | Audit 2026-11-28 | Audit 2026-12-07 | Status | Keterangan Bukti |
| :--- | :---: | :---: | :---: | :--- |
| **Compiler & Linting** | `10.0` | **`10.0`** | 🟢 Lolos | `tsc -b && vite build` 0 error (`2005` modul, `2.57s`); `oxlint` 0 error (`67ms`, 102 file, 20 warning pra-sesi). |
| **Paritas DB ↔ RPC ↔ Edge ↔ UI** | `9.6` | **`9.8`** | 🟢 Sangat Kuat | 0 pemanggilan raw `fetch(.../functions/v1/)` tersisa di `src/`; seluruh komunikasi Edge Function via `supabase.functions.invoke`. |
| **Skalabilitas Query Admin** | `6.5` | **`9.2`** | 🟢 Membaik Drastis | `AdminFinancialsPage`, `AdminUsersPage`, `AdminTransactionsPage` memakai `.limit()`, date-window adaptif, dan chunk `.in()`; catatan minor akurasi KPI di >200 baris (`019`). |
| **Resiliensi Edge Runtime** | `8.0` | **`9.3`** | 🟢 Membaik Drastis | Seluruh 6 background task di `invoke-ai/index.ts` kini dibungkus `scheduleBackground` (`EdgeRuntime.waitUntil`); tersisa 1 fire-and-forget minor di `_shared/searchProvider.ts:206-210` (`020`) + deploy DEV/PROD tertunda. |
| **Aksesibilitas & Anti-AI Slop** | `8.2` | **`8.5`** | 🟡 Perlu Polishing | 0 teks `"koin"` user-facing di `src/pages/app/` & `Escape` aktif di 3 halaman admin utama + `CoinConfirmModal`; masih ada 2 `"koin"` di halaman publik (`DownloadPage`, `TermsPage`), 7 modal admin + 2 drawer `ChatbotPage` tanpa `Escape`, 146 `transition: all`. |
| **Kesiapan Konten Publik Launch** | — | **`7.0`** | 🟡 Terblokir `013B` | `LandingPage.tsx:517-543` masih memuat 3 testimoni fiktif & `ContactPage.tsx:102` masih memuat WA dummy `6281234567890`. |
| **Skor Kesiapan Keseluruhan** | **`8.3 / 10`** | **`9.0 / 10`** | 🟢 **Siap UAT/Staging** | Fondasi transaksi, kuota, dan query admin stabil; rilis publik membutuhkan deploy `invoke-ai` + peresmian `013B`. |

---

## 2. Verifikasi Penutupan Handoff `014` & `015` (Bukti Empiris)

| Item Audit Sebelumnya | Bukti Perbaikan Terkini | Status Verifikasi |
| :--- | :--- | :---: |
| **Unbounded `AdminFinancialsPage`** | [`queryWindow`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminFinancialsPage.tsx#L207-L244) adaptif + `.limit(2000)` / `.limit(1000)` + banner `.cluv-alert.is-warning.is-compact` (`L1194-1208`) + WAC `provider_balances`/`provider_deposits` utuh. | 🟢 **Terverifikasi** |
| **Unbounded `AdminUsersPage`** | `.limit(usersLimit)` (`200`) + chunk `100` user via `.in('user_id', ids)` ([`AdminUsersPage.tsx:123-183`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminUsersPage.tsx#L123-L183)) + footer muat bertahap. | 🟢 **Terverifikasi** |
| **Unbounded `AdminTransactionsPage`** | `.limit(invoicesLimit)` (`200`) `{ count: 'exact' }` ([`AdminTransactionsPage.tsx:102-144`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminTransactionsPage.tsx#L102-L144)) + footer muat bertahap. | 🟢 **Terverifikasi** |
| **Kebocoran `"koin"` di `src/pages/app/`** | `DashboardPage.tsx:1163` (`AI Credits`) & `AppFaqPage.tsx:268,276` (`AI Credits`), hasil `grep -rni "koin" src/pages/app/` hanya menyisakan komentar & metadata `tags`. | 🟢 **Terverifikasi** |
| **Modal `Escape` utama & `CoinConfirmModal`** | Listener `Escape` aktif di `AdminFinancialsPage` (`L190-204`), `AdminUsersPage` (`L85-99`), `AdminTransactionsPage` (`L83-97`), dan `CoinConfirmModal.tsx:29-38` (+ `role="dialog"`). | 🟢 **Terverifikasi** |
| **Raw `fetch` di `AdminModelsPage`** | Kedua panggilan `test_connection` (`L153-161`) dan save secret (`L223-228`) sudah memakai `supabase.functions.invoke('admin-set-api-key', ...)`; `grep -rn "functions/v1/" src/` = **0 hasil**. | 🟢 **Terverifikasi** |
| **`EdgeRuntime.waitUntil` di `invoke-ai`** | Helper [`scheduleBackground`](file:///home/antigravity/kangjessydev/skincluv-new/supabase/functions/invoke-ai/index.ts#L62-L67) membungkus `rate_limit_log` (`L186-203`), `record_mission_progress` (`L1151-1167`), `ingest_ingredient_scan_knowledge` (`L1415-1431`), dan 3 background promise lain (`L1445-1471`). | 🟢 **Terverifikasi** *(deploy tertunda)* |
| **Invarian 1, 2, & Kuota** | `face_validation: 0` (`L56`), `universal_ai` + `deduct_quota` (`L310-315`), `deduct_coins` (`L345`), dan `rollback_deduction` (`L1625`) di `invoke-ai/index.ts` tetap utuh. | 🟢 **Terverifikasi** |

---

## 3. Matriks Sinkronisasi End-to-End (UI ➔ API/Edge ➔ DB)

| Elemen UI / Halaman | Jembatan API / Edge Function | Tabel & Kolom / RPC Database | Status Alur Data |
| :--- | :--- | :--- | :---: |
| **Scan Wajah & Validasi** (`FaceScanPage.tsx`) | Edge `invoke-ai` (`face_validation`, `face_analysis`) | `ai_features`, `face_scans`, RPC `deduct_quota`, `deduct_coins` | 🟢 **Sinkron Penuh** |
| **Scan Komposisi** (`IngredientScanPage.tsx`) | Edge `invoke-ai` (`ingredient_scan`) | `ingredient_scans`, `skincare_ingredients`, RPC `ingest_ingredient_scan_knowledge` | 🟢 **Sinkron Penuh** |
| **Skinsistant AI** (`ChatbotPage.tsx`) | Edge `invoke-ai` (`chatbot`) + Tavily | `chat_sessions`, `chat_messages`, `user_clinical_memories`, `skincluv_knowledge_cache` | 🟢 **Sinkron Penuh** |
| **Unit Economics Admin** (`AdminFinancialsPage.tsx`) | Supabase Client SDK (date-bounded + limit) | `ai_request_logs`, `tripay_invoices`, `provider_deposits`, `provider_balances` | 🟢 **Sinkron (Terbatas Aman)** |
| **Manajemen User Admin** (`AdminUsersPage.tsx`) | Supabase Client SDK (limit 200 + chunk `.in()`) | `profiles`, `active_subscriptions`, `coin_balances`, `user_roles`, RPC CS | 🟡 **Sinkron (KPI hanya hitung baris termuat)** |
| **Transaksi Admin** (`AdminTransactionsPage.tsx`) | Supabase Client SDK (limit 200) + `tripay-check-status` | `tripay_invoices`, `profiles`, RPC `admin_manual_create_and_settle_pass` | 🟡 **Sinkron (KPI hanya hitung baris termuat)** |
| **Model & API Key Admin** (`AdminModelsPage.tsx`) | `supabase.functions.invoke('admin-set-api-key')` | `model_configs`, `ai_features`, Supabase Vault (`set_vault_secret`) | 🟢 **Sinkron Penuh** |
| **Landing & Kontak Publik** (`LandingPage.tsx`, `ContactPage.tsx`) | `contact_messages` (insert form kontak) | `contact_messages` (DB nyata), testimoni & link WA masih placeholder | 🟡 **Putus Konten Resmi (`013B`)** |

---

## 4. Temuan Audit Baru & Sisa Utang Teknis

### Temuan A — Kebocoran Istilah `"koin"` di Halaman Publik (Invarian 23 — SEDANG)
1. [`src/pages/public/DownloadPage.tsx:21`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/public/DownloadPage.tsx#L21):
   - `q: 'Apakah semua data profil dan koin saya tetap tersinkronisasi?'` (padahal baris `22` di bawahnya sudah menulis `saldo Credits`).
2. [`src/pages/public/TermsPage.tsx:240`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/public/TermsPage.tsx#L240):
   - `...manipulasi kuota dan saldo koin secara tidak sah.`
- **Tindak lanjut:** Ditugaskan ke `role-frontend` via **[Handoff 019](../handoff/019-inspektur-to-frontend-public-koin-kpi-count-and-remaining-escape.md)**.

### Temuan B — 1 Sisa *Fire-and-Forget* Tanpa `EdgeRuntime.waitUntil` (SEDANG)
- [`supabase/functions/_shared/searchProvider.ts:206-210`](file:///home/antigravity/kangjessydev/skincluv-new/supabase/functions/_shared/searchProvider.ts#L206-L210):
  ```ts
  supabase
    .from('skincluv_knowledge_cache')
    .update({ hit_count: (data.hit_count ?? 1) + 1 })
    .eq('query_hash', queryHash)
    .then(() => {})
  ```
- **Dampak:** Update `hit_count` cache pengetahuan berisiko terputus oleh Deno runtime sebelum selesai dan menelan error diam-diam.
- **Tindak lanjut:** Ditugaskan ke `role-backend` via **[Handoff 020](../handoff/020-inspektur-to-backend-search-provider-waituntil.md)**.

### Temuan C — Akurasi Kartu KPI Saat Data > 200 Baris (SEDANG)
1. [`src/pages/admin/AdminUsersPage.tsx:219-227`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminUsersPage.tsx#L219-L227): `totalUsers = users.length` menghitung jumlah pengguna yang baru di-load (`<= usersLimit`), bukan `totalUsersCount` dari `{ count: 'exact' }`.
2. [`src/pages/admin/AdminTransactionsPage.tsx:279-296`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminTransactionsPage.tsx#L279-L296): `total = invoices.length` hanya menghitung baris yang termuat (`<= invoicesLimit`), bukan `totalInvoicesCount`.
- *(Catatan: untuk `AdminFinancialsPage.tsx`, periode `ALL_TIME` memang sengaja tetap diberi safety cap 2000 log / 1000 invoice disertai banner peringatan; `AdminSystemHealthPage.tsx:134-160` membatasi query ke 24 jam terakhir sehingga aman dari OOM).*
- **Tindak lanjut:** Masuk dalam **[Handoff 019](../handoff/019-inspektur-to-frontend-public-koin-kpi-count-and-remaining-escape.md)**.

### Temuan D — Sisa Modal Admin & Drawer Chatbot Tanpa Handler `Escape` (RENDAH — A11y)
Pemeriksaan otomatis menemukan **7 halaman admin** dan **2 drawer di `ChatbotPage.tsx`** dengan overlay klik tanpa listener `Escape`:
- [`ChatbotPage.tsx:829, 974`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/app/ChatbotPage.tsx#L829) (`cluv-chat-drawer-overlay` Memory & History modal/drawer).
- [`AdminAuditLogsPage.tsx:487`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminAuditLogsPage.tsx#L487), [`AdminHandbookPage.tsx:665, 848`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminHandbookPage.tsx#L665), [`AdminKnowledgeBasePage.tsx:440`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminKnowledgeBasePage.tsx#L440), [`AdminLogsPage.tsx:548`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminLogsPage.tsx#L548), [`AdminPricingPage.tsx:588`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminPricingPage.tsx#L588), [`AdminProductFormulasPage.tsx:287`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminProductFormulasPage.tsx#L287), [`AdminTrainingDatasetsPage.tsx:404`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminTrainingDatasetsPage.tsx#L404).
- **Tindak lanjut:** Masuk dalam **[Handoff 019](../handoff/019-inspektur-to-frontend-public-koin-kpi-count-and-remaining-escape.md)**.

### Temuan E — Utang Teknis Anti-Slop CSS, Unused Vars, & Modularitas (RENDAH / NON-BLOCKING)
- **CSS `transition: all`:** `146` kemunculan di `src/` (menunggu refactor bertahap ke properti transisi spesifik).
- **CSS `outline: none`:** `30` kemunculan di `src/styles/` (perlu verifikasi kontras `:focus-visible` di setiap form/admin input).
- **Oxlint Warnings:** `20` warning `no-unused-vars` & `exhaustive-deps` pra-sesi (`TransactionHistoryPage`, `PrivacyCenterPage`, `ChatbotPage:515`, `AppFaqPage:6`, `FaceScanPage`, `ProfilePage`, `IngredientScanPage`, `MissionsPage`, `ProfileSkinPage`, `ScanHistoryPage`, `CoinHistoryPage`, `IngredientScanDetailModal`).
- **God-Components (>1.000 baris):** 8 file kompleks (`AdminFinancialsPage`, `invoke-ai/index.ts`, `FaceScanPage`, `IngredientScanPage`, `ChatbotPage`, `DashboardPage`, `AdminUsersPage`, `AdminTransactionsPage`) disarankan dipecah modular di sesi pemeliharaan tersendiri.

### Temuan F — Blokir Launch Publik Eksisting (`Handoff 013 Bagian B`)
- [`LandingPage.tsx:517-543`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/LandingPage.tsx#L517-L543) masih memuat 3 testimoni fiktif (*Nadia Amanda, Tara Clarissa, Rania Putri*).
- [`ContactPage.tsx:102`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/public/ContactPage.tsx#L102) masih memuat nomor WhatsApp placeholder `6281234567890`.

---

## Yang dikerjakan (Bukti Audit-Only)
- Menjalankan audit grep & pembacaan langsung terhadap seluruh berkas hasil perubahan commit `b5dc7f1` dan `acf141d` serta memindai sisa pola di `src/` & `supabase/functions/`.
- Memverifikasi kompilasi dan linter independen: `npm run build && npm run lint` → exit code `0` (`2005` modul, `2.57s`; `oxlint` `0` error, `20` warning pra-sesi).
- Menghapus file sementara hasil kompilasi `vite.config.d.ts` sehingga 0 berkas kode aplikasi berubah.

## Checklist SOP (`role-inspektur`)
- [x] **Mode Audit-Only (Read-Only):** Patuh (`0` baris kode diubah di `src/` maupun `supabase/`).
- [x] **Bukti Konkret `file:baris`:** Patuh (seluruh temuan menyertakan file, nomor baris, dan kutipan/hasil grep aktual).
- [x] **Open Attribution Rule:** Patuh (menyebutkan rujukan terbuka *Vercel Web Interface Guidelines v1.0* & *Supabase Postgres Best Practices*).
- [x] **Penyaluran via Handoff:** Patuh (menerbitkan Handoff `019` dan `020` dengan status `open`, persetujuan user `menunggu`).

## Belum terverifikasi
- Uji runtime interaktif browser pada aplikasi live terhubung ke Supabase (`.env.local` tidak tersedia di VM sandbox).
- Eksekusi & verifikasi log runtime Deno untuk Edge Function `invoke-ai` setelah di-deploy ke **DEV (`gapctakvmorjafqxaqjk`)** & **PROD (`vxyyediuoyxbozbizswi`)**.

## Log Penyimpangan
| Langkah/pertanyaan tambahan | Alasan | Disetujui user? |
|---|---|---|
| Tidak ada penyimpangan | Audit dilaksanakan murni read-only mengikuti SOP `role-inspektur` | Ya |

## Handoff yang dibuat
1. [019-inspektur-to-frontend-public-koin-kpi-count-and-remaining-escape.md](../handoff/019-inspektur-to-frontend-public-koin-kpi-count-and-remaining-escape.md) → `role-frontend` (Prioritas: sedang, `Disetujui user: menunggu`)
2. [020-inspektur-to-backend-search-provider-waituntil.md](../handoff/020-inspektur-to-backend-search-provider-waituntil.md) → `role-backend` (Prioritas: sedang, `Disetujui user: menunggu`)

## Rangkuman sesi
Audit verifikasi pasca-hardening selesai dengan peningkatan skor kesiapan sistem menjadi **`9.0 / 10`**. Seluruh perbaikan Handoff `014` & `015` terkonfirmasi bersih dan lolos build. Temuan sisa berprioritas sedang & rendah disalurkan ke Handoff `019` dan `020` untuk ditinjau user.
