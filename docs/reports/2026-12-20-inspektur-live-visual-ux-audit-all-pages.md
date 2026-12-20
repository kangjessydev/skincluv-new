# Laporan: role-inspektur — Live Visual & UX Audit (Seluruh Halaman Konsumen & Admin + Anti-Slop + Dampak Pemangkasan Admin)

- **Tanggal:** 2026-12-20
- **Brief/handoff terkait:** [2026-12-20-asisten-to-inspektur-live-visual-ux-audit-all-pages.md](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/2026-12-20-asisten-to-inspektur-live-visual-ux-audit-all-pages.md)
- **Mode:** Audit-Only (`0` perubahan kode produksi; `0` panggilan API Gemini AI berbayar; semua tab headless browser ditutup bersih `"tabs": []`)
- **Lingkungan Uji:** Vite `http://localhost:5173/` · Supabase lokal `http://127.0.0.1:54321` · Orca Headless Browser (`1280×800` Desktop & `390×844 --mobile` Mobile)
- **Direktori Screenshot:** `/home/kangjessy/.config/orca/agy-sessions/b35792bcfad3fcdf58a4893da7913048/brain/caab1c7f-c72f-45a3-aec8-3520cff7e368/scratch/audit-shots/`
- **Atribusi Standar:** Pemeriksaan aksesibilitas, fokus keyboard, `tabular-nums`, `transition: all`, dan `prefers-reduced-motion` merujuk secara terbuka pada **Vercel Web Interface Guidelines** (`vercel-labs/web-interface-guidelines`), **WCAG 2.2 AA** (Target Size & Contrast), serta **W3C CSS Cascading and Inheritance (Specificity)**.

---

## Ringkasan Kesehatan Aplikasi

**Status Keseluruhan: Layak secara Runtime (0 console/HTTP/overflow halaman), namun *Perlu Perbaikan Visual & Arsitektur UI (P0/P1)* sebelum rilis dan sebelum pemangkasan Admin.**

- **Runtime Live (46 pemuatan halaman — 15 konsumen × 2 viewport + 8 admin × 2 viewport):** `0` console error/warning, `0` HTTP `>= 400`, `0` horizontal overflow level dokumen (`scrollWidth > innerWidth`).
- **Temuan Live Paling Kritis yang Tidak Tertangkap Audit Statis:**
  1. **`/admin/products` (& varian `/admin/missions`)**: Kotak filter melebar vertikal menjadi ruang putih kosong ~280px+ akibat `.cluv-card` (`flex-direction: column`) tidak di-override oleh `.ap-toolbar-card` / `.am-toolbar-card`.
  2. **`/scan-history` (Desktop & Mobile)**: Tombol ikon filter di sebelah search bar tampak **kosong total (tanpa ikon)** karena specificity `.cluv-btn:not(.is-sm)...` `(0,5,0)` menimpa `.cluv-btn.cluv-filter-icon-btn` `(0,2,0)` dengan `padding: 0 22px` di dalam `width: 44px`.
  3. **`/chatbot` Mobile (`390×844`)**: Heading `"Halo, Pengguna!"` dan avatar sparkle **terpotong horizontal di belakang topbar `56px`** saat muat awal (indikasi kuat `messagesEndRef.current?.scrollIntoView` di `ChatbotPage.tsx:66-68` jalan saat `chat.messages` masih kosong).
  4. **`/admin/financials`**: Kartu KPI `"Laba Kotor AI: Rp −187"` menampilkan pill positif **`↗ +100% MoM`** (`financialCalculations.ts:9-14` mengabaikan `curr < 0`), grid KPI 4 kartu menjadi `3 + 1` yatim, **2 tabel terpotong di Desktop `1280×800`**, tinggi halaman `4.924px` (Desktop) / `8.094px` (Mobile).
  5. **`/face-scan`**: Klaim `"tanpa menyimpan foto mentah di server"` (`FaceUploadStage.tsx:202`) kontradiktif dengan bucket Cloud Storage privat `face-images` (Invarian 20 / Migration 099).

---

## 1. Scorecard Live Browser — Konsumen (15 Rute × Desktop & Mobile)

Akun: `user@skincluv.local` (`Pengguna Uji Lokal`). Seluruh rute konsumen mencatat **`cerr=0`**, **`http4xx+=0`**, **`overflow=false`**, **`tblClip=0`**, **`imgsNoDim=0`**.  
Nilai `fontBody` terkomputasi di **seluruh 15 rute konsumen dan 8 rute admin** adalah **`"Plus Jakarta Sans", -apple-system, ...`** (bukan `'Nunito'` atau `'Inter'` seperti dideklarasikan di `docs/project-brief.md` / `src/styles/cluv/tokens.css:61-63`).

| Rute | Desktop `sw/iw` | Desktop Header | Mobile `sw/iw` | Mobile Header | Shell | Screenshot Diinspeksi (`read_file`) | Catatan Live |
| :--- | :---: | :---: | :---: | :---: | :--- | :--- | :--- |
| `/chatbot` | `1280/1280` | `56px` (sidebar `272px`) | `390/390` | `56px` | `cluv-chat-shell` | Desktop ✅ & Mobile ✅ | **P1 Mobile:** hero `"Halo, Pengguna!"` terpotong topbar; placeholder 3 baris sesak. Hit istilah `diagnosis:1, medis:1` berasal dari disclaimer negatif (`ChatComposer.tsx:220`). Tidak ada link `Bantuan & FAQ` & tanpa bell notif. |
| `/dashboard` | `1280/1280` | `68px` (sidebar `250px`) | `390/390` | `58px` | `AppLayout` | Desktop ✅ & Mobile ✅ | Mobile: banner APK makan ~25% fold awal; label cepat (`Scan Wajah`, `Scan Bahan`, `Tanya AI`) beda dari bottom nav (`Wajah AI`, `Komposisi`, `Skinsistant`). Desktop: pill `"Proteksi UV Aktif"` tampil saat sore (`DashboardDesktopHero.tsx:73`). |
| `/face-scan` | `1280/1280` | `68px` | `390/390` | `58px` | `AppLayout` | Desktop ✅ & Mobile ✅ | **P1 Copy/Privasi:** `"tanpa menyimpan foto mentah di server"` (`FaceUploadStage.tsx:202`). **P2:** `"Analisa Sekarang"` tidak baku (KBBI: *Analisis*), kontras tombol disabled pastel rendah. |
| `/ingredient-scan` | `1280/1280` | `68px` | `390/390` | `58px` | `AppLayout` | Desktop ✅ & Mobile ✅ | **P2:** `"Analisa Sekarang"`, ikon gembok kiri agak janggal terhadap teks tengah 2 baris. |
| `/scan-history` | `1280/1280` | `68px` | `390/390` | `58px` | `AppLayout` | Desktop ✅ & Mobile ✅ | **P1 BUG:** tombol ikon filter **kosong tanpa ikon** di Desktop & Mobile (specificity CSS). **P2:** CTA `"Mulai Face Scan Pertama"` (`ScanHistoryCardsGrid.tsx:95`) bukan `"Skin Assessment"`. |
| `/missions` | `1280/1280` | `68px` | `390/390` | `58px` | `AppLayout` | Desktop ✅ & Mobile ✅ | **P2:** Desktop kartu saldo `93 Credits` setengah lebar meninggalkan ruang kosong kanan; badge `"Check-in Harian WIB"` duplikat tepat di bawah heading; copy legacy `"Scan Wajah Harian"` / `"Konsultasi Chatbot Harian"` (Invarian 23). |
| `/paket` | `1280/1280` | `68px` | `390/390` | `58px` | `AppLayout` | Desktop ✅ & Mobile ✅ | **P2:** Jargon internal bocor ke konsumen: `"Pencarian Web Terverifikasi (Tavily Grounding)"` (Migration 077:54), `"100 Universal AI Uses"`, `"Chatbot Konsultasi Ramah/Expert"` (Invarian 23). Mobile: orphan wrap `"debit"`. |
| `/profile` | `1280/1280` | `68px` | `390/390` | `58px` | `AppLayout` | Desktop ✅ & Mobile ✅ | **P2:** Desktop kolom kiri jauh lebih pendek dibanding kolom kanan; Mobile inisial avatar `P` vs topbar `PU`; tombol `"Top Up"` mengarah ke paket 30 hari. |
| `/profile/skin` | `1280/1280` | `68px` | `390/390` | `58px` | `AppLayout` | Desktop ✅ | **P2:** Topbar `"Profil Kondisi Kulit"` vs H1 `"Profil & Preferensi Kulit"`; pronomina `"Anda"` vs `"kamu"` di halaman lain. |
| `/profile/billing` | `1280/1280` | `68px` | `390/390` | `58px` | `AppLayout` | Mobile ✅ | Render bersih & rapi di Mobile. |
| `/privacy-center` | `1280/1280` | `68px` | `390/390` | `58px` | `AppLayout` | Mobile ✅ | Render bersih, hak UU PDP jelas dan mudah diakses. |
| `/notifications` | `1280/1280` | `68px` | `390/390` | `58px` | `AppLayout` | Mobile ✅ | Render bersih, 4 item notifikasi terbaca baik. |
| `/transactions` | `1280/1280` | `68px` | `390/390` | `58px` | `AppLayout` | Mobile ✅ | Render bersih (empty state); ikon filter tampil normal karena memakai styling berbeda dari `/scan-history`. |
| `/coin-history` | `1280/1280` | `68px` | `390/390` | `58px` | `AppLayout` | Mobile ✅ | **P2:** `"Pengembalian AI Cr..."` terpotong di `390px`; teks `"-1 Credits"` / `"+1 Credits"`. |
| `/faq` | `1280/1280` | `68px` | `390/390` | `58px` | `AppLayout` | Mobile ✅ | Render bersih (`hScrollBoxes=1` wajar untuk strip chip filter kategori horizontal). |

> Catatan bukti: seluruh PNG tersimpan di `audit-shots/consumer_{desktop,mobile}_<slug>.png` (30 berkas).

---

## 2. Scorecard Live Browser — Admin (8 Rute × Desktop & Mobile)

Akun: `admin@skincluv.local` (`super_admin`). Seluruh 8 rute mencatat **`cerr=0`**, **`http4xx+=0`**, **`overflow=false`** (scrollbar horizontal berada di dalam wrapper `overflow-x: auto` tabel), **`terms={}`**. Header Mobile Admin seragam **`60px`** (berbeda dari `/chatbot` `56px` dan `AppLayout` `58px`).

| Rute | Desktop `sh` | Desktop `tblClip` | Mobile `sh` | Mobile `tblClip` | Screenshot Diinspeksi (`read_file`) | Catatan Live |
| :--- | :---: | :---: | :---: | :---: | :--- | :--- |
| `/admin` | `871px` | `0` | `—` | `0` | Desktop ✅ & Mobile ✅ | Card `KESEHATAN SISTEM` wrap 2 baris (tidak sejajar ikonnya); raw English slug `unconfigured` pada Tavily & Tripay; label badge `"CRM"`, `"Kas"` & `"12 modul lanjutan"` masih ramai. |
| `/admin/users` | `815px` | `0` | `1622px` | `1` (`774px/364px`) | Desktop ✅ & Mobile ✅ | Placeholder search terpotong `"Cari nama pengguna, username, ata"`; badge `"SUPER ADMIN"` wrap 2 baris; username mentah `@user-8565ac25...`; jargon `"Invarian 16"` di subtitle; kartu stat bertumpuk vertikal (beda dari `/admin`). |
| `/admin/transactions` | `800px` | `0` | `1305px` | `1` (`714px/364px`) | Desktop ✅ & Mobile ✅ | Tata letak desktop bersih & paling konsisten dengan `/admin` (label kiri, ikon kanan); tabel Mobile butuh geser horizontal `714px`. |
| `/admin/products` | `1956px` | `0` | `2542px` | `1` (`876px/364px`) | Desktop ✅ & Mobile ✅ | **P0/P1 VISUAL BUG:** Toolbar filter (`ap-toolbar-card`) menjadi kotak putih kosong setinggi ~280px+ yang mendorong tabel produk keluar viewport Desktop & Mobile! Stat card pakai layout ke-3 (ikon kiri sejajar horizontal). |
| `/admin/models` | `1466px` | `0` | `2320px` | `1` (`751px/364px`) | Desktop ✅ & Mobile ✅ | **P2:** Literal backtick markdown `` (`seed`, `top_p`, skema JSON) `` tampil apa adanya (`ModelConfigForm.tsx:104`); jargon `"Invarian 2 & 3"` di subtitle. Tabel Mobile terpotong kolom `MODEL & PARAMETER`. |
| `/admin/inbox` | `800px` | `0` | `—` | `0` | Desktop ✅ & Mobile ✅ | Placeholder search terpotong `"Cari nama, email, atau isi pesa"`; tata letak stat card bersih (sejalan `/admin` & `/admin/transactions`). |
| `/admin/financials` | `4924px` | **`2`** (`1054/888`, `1033/888`) | `8094px` | **`2`** (`1054/332`, `1033/332`) | Desktop ✅ & Mobile ✅ | **P1:** `Rp −187` berlabel positif `↗ +100% MoM`! Grid 4 KPI patah jadi `3 + 1`; 2 tabel meluap **bahkan di Desktop 1280px**; sangat panjang (`4924px`/`8094px`) & penuh jargon akuntansi (`Dual-Track Accounting`, `COGS`, `Treasury`). |
| `/admin/market-intelligence` | `1662px` | `0` | `2591px` | `2` (`821/332`, `846/332`) | Desktop ✅ & Mobile ✅ | Callout bilang `"Tiga fokus perawatan tertinggi"` padahal hanya 2 data; `"100% (1 profil)"` menyesatkan untuk sampel N=1. Layak **Tahan P2 Co-Founder**. |

> Catatan bukti: `admin_desktop_admin*.png` & `admin_mobile_admin*.png` (16 berkas di `audit-shots/`). `sw=1274/1280` pada 6 rute Desktop Admin disebabkan scrollbar vertikal `6px` dalam area `<main>`.

---

## 3. Audit Kuantitatif Kode Anti-Slop, CSS & Duplikasi (`file:baris`)

| Metrik | Jumlah Terukur | Lokasi / Bukti Utama (`file:baris`) |
| :--- | :---: | :--- |
| **`transition: all`** | **`82`** | `src/styles/cluv/components/cards.css` (`17`), `src/styles/cluv/app/shell.css` (`10`), `src/styles/public-layout.css` (`9`), `src/styles/cluv/components/chat.css` (`4`), `src/styles/cluv/docs.css` (`4`), `src/styles/cluv/layout.css` (`4`), `src/components/admin/admin-responsive.css` (`4`: `L55, L109, L190, L229`), `src/styles/admin-users.css` (`3`), `src/styles/cluv/app/dashboard.css` (`3`), `src/styles/landing.css` (`3`), `admin-transactions.css` (`2`), `chat-attachments.css` (`2`), `alerts.css` (`2`), `buttons.css` (`2`), `checklist.css` (`2`), `modals.css` (`2`), `scan-modals.css` (`2`), `admin-audit-logs.css` (`1`), `admin-knowledge-base.css` (`1`), `admin-logs.css` (`1`), `admin-training-datasets.css` (`1`), `forms.css` (`1`), `tabs.css` (`1`), `tiles.css` (`1`). |
| **`outline: none` / `outline-none`** | **`23`** | 18 berkas CSS (`admin-audit-logs.css:61,86`, `admin-financials.css:108`, `admin-handbook.css:102`, `admin-knowledge-base.css:100,125`, `admin-logs.css:46,65`, `admin-missions.css:38`, `admin-pricing.css:98`, `admin-product-formulas.css:56,81`, `admin-products.css:38`, `admin-prompts.css:204`, `admin-training-datasets.css:70,88`, `admin-transactions.css:37`, `admin-users.css:21`, `shell.css:474`, `cards.css:826`, `chat.css:700`, `forms.css:39`, `docs.css:52`). Catatan: `admin-responsive.css:477-486` sudah menyediakan `:focus` border+box-shadow, tetapi `admin-products.css:38` dst. perlu diverifikasi pakai `:focus-visible`. |
| **`tabular-nums`** | **`13`** | Tidak aktif default pada tabel/angka Admin; hanya di `admin-pricing.css:108`, `shell.css:382`, `cards.css` (`5`×), `chat-artifacts.css` (`2`×), `utilities.css` (`4`×). |
| **`prefers-reduced-motion`** | **`3`** | `src/styles/cluv/animations.css:245`, `src/styles/cluv/app/chat-shell.css:741`, `src/styles/cluv/components/chat.css:484`. **Belum mencakup** `public-layout.css`, `landing.css`, `admin-responsive.css`, dan `modals.css`. |
| **Raw `<button>` vs `<Button>`** | **`394` vs `157`** *(156 baris)* | Konsumen/Publik/Auth/Chat: `163` raw `<button>` vs `132` `<Button>`. **Admin: `204` raw `<button>` vs `0` `<Button>`!** (`DesignSystemPage.tsx`: `27` raw). |
| **Raw `<button>` tanpa `type=`** | **`10`** *(produksi)* | `src/pages/auth/AuthCallbackPage.tsx:214`, `src/components/dashboard/DashboardMobileHero.tsx:175,186,197,211,222,233,244`, `src/components/profile/SkinPreferenceForm.tsx:126`, `src/components/ui/Button.tsx:157`. (`DesignSystemPage.tsx`: `25` lainnya). |
| **`<div onClick>` non-semantik** | **`77`** *(total regex)* | Mayoritas backdrop modal & inner `role="dialog"` `stopPropagation`. **6 elemen interaktif `<div>` memiliki `onKeyDown` lengkap** (`NotificationsPage.tsx:118`, `FaceUploadStage.tsx:84`, `IngredientUploadStage.tsx:86`, `ScanHistoryCardsGrid.tsx:109,191`, `CoinConfirmModal.tsx:81,113` — tetap direkomendasikan memakai `<button>` native agar bebas trik ARIA). **`AppTopbar.tsx:106`** sudah memakai `role="button" tabIndex={0} onKeyDown`. |
| **Modal / Backdrop Duplikat** | **5 keluarga** | 1. `.cluv-modal-overlay` + `.cluv-modal-box` (`src/styles/cluv/components/modals.css:7-32`) — dipakai **`16`×** di Admin.<br>2. `.cluv-modal-content` (`src/components/admin/admin-responsive.css:843-885`) — dipakai **`11`×** di Admin (pecah gaya vs `.cluv-modal-box`).<br>3. `.admin-modal-overlay` & `.admin-modal-card` (`admin-responsive.css:437,449,724`) — **CSS MATI (`0` pemakaian di `src/`)**.<br>4. `.coin-modal-overlay` (`src/styles/scan-modals.css:6-30`, `CoinConfirmModal.tsx:46`).<br>5. `.cluv-chat-drawer-overlay` (`ChatMemoryModal.tsx:39`) & `.cluv-sheet-overlay` (`modals.css:99`, `BottomSheet.tsx:129`). |
| **Hardcoded `#hex` & `rgba(`** *(kontradiksi klaim `docs/project-map.md`)* | **`1.339` hex / `230` rgba** | `src/styles/cluv/`: `991` hex / `160` rgba (`cards.css`: `396`/`52`, `shell.css`: `122`/`20`, `dashboard.css`: `108`/`3`). `public-layout.css` + `landing.css`: `190` hex / `53` rgba. `admin-responsive.css`: **`40` hex / `7` rgba**. Lainnya (`chat-attachments.css`, `scan-modals.css`, `ui-components.css`): `118` hex / `10` rgba. |
| **Triple Font Conflict** | **4 Google Fonts** | `index.html:37` memuat `Fraunces`, `Nunito`, `Plus Jakarta Sans`, `Inter`. `src/index.css:12-13` menyetel `--font-body` ke **`Plus Jakarta Sans`**, `tokens.css:61-63` menyetel `Nunito`/`Inter`, lalu `admin-responsive.css:14` menimpa `.admin-layout-root` dengan **`var(--cluv-font-app, 'Nunito', ...)`** (sehingga **Admin gagal memakai `Inter`**!). |
| **Duplikasi Header & Stat Card Admin** | **2 pola header, 3 pola stat card** | Header: `.cluv-title-section` (`Dashboard`, `Users`, `Transactions`, `Pricing`, `Inbox`, `Models`, `Financials`) vs `.admin-page-title` (`Products`, `Missions`, `Handbook`, `Logs`, `AuditLogs`, `SystemHealth`, `MarketIntelligence`, `TrainingDatasets`). Stat card: `.cluv-stat-header/.cluv-stat-val` (`Dashboard`, `Transactions`, `Inbox`) vs `.cluv-stat-icon-wrap/.cluv-stat-value` tumpuk (`Users`) vs ikon kiri horizontal (`Products`, `MarketIntelligence`). |
| **Admin `margin: 0 auto`** | `1` lokasi | `src/components/admin/admin-responsive.css:277` (`.admin-page-container`, bertentangan dengan doktrin *Left-Anchor* `AGENTS.md` §5.9 pada layar >1360px). |
| **Admin Yatim Navigasi** | `1` rute | `AdminTrainingDatasetsPage.tsx`: rute aktif di `AdminSubRouter.tsx:16,75`, tidak muncul di `adminNavConfig.ts` (hanya terdeteksi via `LEGACY_ADVANCED_PREFIXES` `'/admin/training/'`). |

---

## 4. Matriks Dampak Pemangkasan 12+ Halaman Admin (Invarian 1–23, `src/`, & `tests/`)

> **Kesimpulan Kunci:** Memangkas halaman UI Admin **TIDAK melanggar Invarian DB/Runtime** selama tabel DB, migrasi, Edge Functions, dan kontrol esensial (`price_idr`, `quota_configs`, `model_configs`/Vault API key, `prompt_versions`, `contact_messages`) tetap dipertahankan atau dilebur sebagai tab. Namun ada **1 ketergantungan impor lintas-modul kritis** (`useAdminDashboardSummary.ts:5-6` → `financials/`) dan **3 berkas tes Vitest yang akan patah** jika tidak disinkronkan bersama.

| Rute / Modul Admin | Rekomendasi | Dampak Invarian 1–23 (`AGENTS.md`) | Referensi `src/` (Cross-Link & Impor) | Referensi `tests/` yang Akan Patah |
| :--- | :--- | :--- | :--- | :--- |
| `/admin/financials` | **Tahan Fase P2 Co-Founder** *(jangan dihapus filenya sembarangan)* | **Invarian 17** (Dual-Track WAC) berada di RPC/DB — aman jika UI disembunyikan. **Wajib jaga `provider_deposits` & RPC `get_admin_financial_summary`.** | `adminNavConfig.ts:49`, `AdminKpiGrid.tsx:77`, `adminOverviewSections.ts:69-70`, `AdminSubRouter.tsx:18,36`. **KRITIS:** `src/hooks/useAdminDashboardSummary.ts:5-6` mengimpor `fetchFinancialSummary` & `buildWibPeriodRange` dari `components/admin/financials/`! | `tests/repoInvariants.test.ts:97-99` (`DeleteDepositModal`, `DepositFormModal`, `VendorRegisterModal`). |
| `/admin/market-intelligence` | **Tahan Fase P2 Co-Founder** | Aman (hanya analitik baca agregat anonim; tabel korelasi tetap ada). | `adminNavConfig.ts:50`, `adminOverviewSections.ts:49-50`, `AdminSubRouter.tsx:21,34`. | `—` (`0` hit) |
| `/admin/training/datasets` | **Hapus UI / Tahan Off-Menu** | Aman (sudah yatim dari sidebar & terblokir hanya Super Admin UU PDP). | `AdminSubRouter.tsx:16,75`, `adminNavConfig.ts:63` (`LEGACY_ADVANCED_PREFIXES`). | `tests/appSurfaceAndAdminNav.test.ts:95` (`isAdvancedAdminRoute('/admin/training/datasets') === true`). |
| `/admin/knowledge/handbook` | **Tahan Fase P2 / DB Studio** | **Invarian 15** (Product Handbook Hierarchy) dijaga di tabel `skincluv_handbook` — aman disembunyikan dari sidebar awal selama seed/DB tetap aktif. | `adminNavConfig.ts:54`, `AdminKpiGrid.tsx:137`, `adminOverviewSections.ts:202`, `AdminSubRouter.tsx:14,56,59`. | `—` (`0` hit) |
| `/admin/knowledge/ingredients` | **Tahan Fase P2 / DB Studio** | **Invarian 6** (Ground Truth Deterministik: `ingredient_interactions`, `clinical_condition_rules`) ada di tabel DB — aman disembunyikan sementara jika kurasi dikawal DB/migration. | `adminNavConfig.ts:55`, `AdminKpiGrid.tsx:128`, `adminOverviewSections.ts:213`, `AdminDashboardPage.tsx:121`, `AdminSubRouter.tsx:13,57,62`. | `tests/appSurfaceAndAdminNav.test.ts:94` (`isAdvancedAdminRoute('/admin/knowledge/ingredients') === true`). |
| `/admin/knowledge/formulas` | **Tahan Fase P2** | Aman (`skincare_product_formulas` tetap jadi cache DB). | `adminNavConfig.ts:56`, `adminOverviewSections.ts:222`, `AdminSubRouter.tsx:15,58,66`. | `—` (`0` hit) |
| `/admin/logs` | **Tahan Fase P2** *(cukup Supabase Logs sementara)* | Aman (tabel telemetri & RPC tetap hidup). | `adminNavConfig.ts:57`, `adminOverviewSections.ts:233`, `AdminSubRouter.tsx:12,68`. | `—` (`0` hit) |
| `/admin/audit-logs` | **Tahan Fase P2** *(DB trigger tetap aktif)* | Aman (audit trigger otomatis tetap mencatat mutasi di DB). | `adminNavConfig.ts:58`, `adminOverviewSections.ts:254-255`, `AdminSubRouter.tsx:22,73`. | `—` (`0` hit) |
| `/admin/system-health` | **Ringkas jadi kartu status di `/admin`** *(hapus halaman terpisah)* | Aman — **jangan hapus** Edge Function `admin-system-health/index.ts`. | `adminNavConfig.ts:59`, `AdminKpiGrid.tsx:98`, `adminOverviewSections.ts:265-266`, `AdminSubRouter.tsx:23,74`. | `tests/appSurfaceAndAdminNav.test.ts:92`; `tests/repoInvariants.test.ts:208` (Edge Function). |
| `/admin/missions` | **Hapus UI / Tahan Fase P2** | Aman (tabel `missions` tetap aktif via migration). | `adminNavConfig.ts:53`, `adminOverviewSections.ts:158`, `AdminSubRouter.tsx:9,50`. | `—` (`0` hit) |
| `/admin/pricing` *(lebur)* | **Lebur ke tab di `/admin/transactions`** | **Invarian 1, 2, 18, 23:** `universal_ai` aktif & `face_validation=0` dikunci oleh PostgreSQL `CHECK` constraint (Migration 081), sementara UI `pricingService.ts` menjaga `LOCKED_INVARIANT_SLUGS` & `price_idr` integer. **Wajib pindah komponen tabel sebagai tab, jangan dihapus!** | `adminNavConfig.ts:48`, `adminOverviewSections.ts:81`, `AdminDashboardPage.tsx:184`, `AdminSubRouter.tsx:10,37`. | `—` (`0` hit langsung pada route; `aiModelsAndPricing.test.ts:11` impor `models/types`). |
| `/admin/prompts` *(lebur)* | **Lebur ke tab di `/admin/models`** | Aman (kontrol `prompt_versions` tetap utuh & mudah ditemukan co-founder). | `adminNavConfig.ts:52`, `adminOverviewSections.ts:138`, `AdminDashboardPage.tsx:49,179`, `AdminSubRouter.tsx:7,48`. | `—` (`0` hit) |
| `/admin/inbox` *(lebur)* | **Lebur ke tab di `/admin/users`** *(atau jaga akses `support_agent`)* | **Invarian 16** (Isolasi data biometrik untuk `support_agent`): pastikan `support_agent` hanya melihat tab CS & ringkasan billing/kuota sempit. | `adminNavConfig.ts:51`, `adminOverviewSections.ts:108`, `AdminDashboardPage.tsx:45`, `AdminSubRouter.tsx:20,43`. | **`tests/appSurfaceAndAdminNav.test.ts:87,93`** (`support_agent` mengharapkan `['/admin/inbox']`), **`tests/batchD1AssetsAndInbox.test.ts:12,185`**. |

> **Peringatan Global Tes:** `tests/appSurfaceAndAdminNav.test.ts:79` mengunci `expect(filterAdminNavByPermissions(ADVANCED_ADMIN_NAV_ITEMS, superPerms)).toHaveLength(12)`. Perubahan daftar menu sidebar wajib memperbarui tes ini dalam commit/batch yang sama.

---

## 5. Rencana Prioritas Temuan

### A. Harus Dirombak / Hapus (P0/P1)
1. **[P0 Visual Bug] `/admin/products` (& varian `/admin/missions`) kotak filter raksasa ~280px:** Tambahkan `flex-direction: row;` (dan selector `.cluv-card.ap-toolbar-card` / `.cluv-card.am-toolbar-card`) di `src/styles/admin-products.css:6` & `src/styles/admin-missions.css:6`, karena mewarisi `flex-direction: column` dari `src/styles/cluv/components/cards.css:8-17` sehingga `flex: 1 1 280px` menjadi tinggi vertikal.
2. **[P1 Visual Bug] `/scan-history` tombol filter kosong tak berikon (Desktop & Mobile):** `src/styles/cluv/components/buttons.css:53` (`.cluv-btn:not(.is-sm):not(.sm):not(.is-lg):not(.lg)`, specificity `(0,5,0)`) menimpa `padding: 0` di `cards.css:3927` (`(0,2,0)`), memakan `44px` dari lebar tombol `44px`. Solusi: pakai `:where(...)` di `buttons.css:53` atau naikkan specificity `.cluv-btn.cluv-filter-icon-btn` + `type`/`size` modifier.
3. **[P1 Visual Bug] `/chatbot` Mobile hero `"Halo, Pengguna!"` terpotong topbar `56px`:** Jangan panggil `messagesEndRef.current?.scrollIntoView` di `src/pages/app/ChatbotPage.tsx:66-68` ketika `chat.messages.length === 0`.
4. **[P1 Copy / Kepatuhan UU PDP] `src/components/face-scan/FaceUploadStage.tsx:202`:** Klaim `"tanpa menyimpan foto mentah di server"` berbenturan dengan arsitektur bucket privat `face-images` (Invarian 20 / Migration 099). Wajib direvisi agar jujur & selaras Kebijakan Privasi (atau klarifikasi mekanisme retensi/hapus).
5. **[P1 Misleading Data / Layout] `/admin/financials` (bila tetap dibuka):** `src/components/admin/financials/financialCalculations.ts:9-14` mengembalikan `{ pct: 100, text: '+100%', direction: 'up' }` untuk `prev=0, curr=-187` (rugi `Rp −187` diberi panah naik `+100% MoM`!). Perbaiki arah/warna delta untuk nilai negatif, plus rapikan grid KPI 4 kolom agar tidak patah `3 + 1` dan pangkas lebar kolom 2 tabel Desktop.
6. **[P1 Arsitektur Shell & Navigasi] Penyatuan/Harmonisasi Shell Konsumen:** `/chatbot` (`56px` header, `272px` sidebar, tanpa `Bantuan & FAQ` & tanpa notif bell) vs `AppLayout` (`68px`/`58px` header, `250px` sidebar, tanpa riwayat chat & tanpa user chip). Selaraskan tinggi header, lebar sidebar, dan akses navigasi inti.
7. **[P1 Pemangkasan & Konsolidasi Admin 5 Menu Inti]:** Lebur `pricing` → tab di `/admin/transactions`, `prompts` → tab di `/admin/models`, `inbox` → tab di `/admin/users` (sambil menjaga isolasi `support_agent` Invarian 16); pindahkan `fetchFinancialSummary` & `buildWibPeriodRange` dari `components/admin/financials/` ke `src/lib/` atau `src/hooks/` sebelum menyentuh folder `financials/`; seragamkan 1 komponen header & 1 komponen stat card; hapus CSS mati `.admin-modal-overlay`/`.admin-modal-card` (`admin-responsive.css:437,449,724`) & satukan `.cluv-modal-content` ke `.cluv-modal-box`.

### B. Poles Ringan (P2)
1. **Triple Font Conflict:** Hapus font tak terpakai di `index.html:37` / selaraskan `src/index.css:12-13` & `admin-responsive.css:14` agar konsumer benar-benar memakai `'Nunito'` dan admin benar-benar memakai `'Inter'`.
2. **Standarisasi Bahasa & Invarian 23 (Non-Slop Copy):**
   - `"Analisa Sekarang"` → `"Analisis Sekarang"` (`FaceUploadStage.tsx:155`, `IngredientUploadStage.tsx:158`).
   - `"Pencarian Web Terverifikasi (Tavily Grounding)"` (Migration 077:54) & `"100 Universal AI Uses"` → bahasa awam ramah konsumen.
   - `"Scan Wajah Harian"`, `"Konsultasi Chatbot Harian"`, `"Mulai Face Scan Pertama"`, `"Chatbot Konsultasi"` → `Skin Assessment` & `Skinsistant AI`.
   - Backtick literal `` (`seed`, `top_p`) `` → elemen `<code>` (`ModelConfigForm.tsx:104`).
   - Jargon `"Invarian 2 & 3"` / `"Invarian 16"` di subtitle Admin & slug mentah `"unconfigured"` di `/admin` → label Bahasa Indonesia.
   - Samakan pronomina (`kamu` vs `Anda`), perbaiki badge duplikat `"Check-in Harian WIB"` di `/missions`, placeholder terpotong di `/admin/users` & `/admin/inbox`, label aksi cepat Mobile `/dashboard` (`Tanya AI`/`Scan Wajah`/`Scan Bahan`) vs bottom nav, `"Proteksi UV Aktif"` saat sore (`DashboardDesktopHero.tsx:73`), teks placeholder 3 baris di `/chatbot` mobile, dan inisial avatar `P` vs `PU` di `/profile` mobile.
   - Perbaiki callout `"Tiga fokus perawatan tertinggi"` saat item `< 3` (`DemographicsGrid.tsx`).
   - Perbaiki `"Pengembalian AI Cr..."` truncation & `±1 Credits` di `/coin-history` mobile.
3. **Anti-Slop Teknis:** Ganti `82` `transition: all` ke properti spesifik (`transform`, `opacity`, `background-color`, `border-color`), tambahkan `type="button"` pada `10` raw `<button>` produksi, perluas `@media (prefers-reduced-motion: reduce)` ke `public-layout.css`, `landing.css`, `admin-responsive.css`, `modals.css`, jadikan `tabular-nums` default pada tabel/stat Admin, adopsi `<Button>` bertahap di Admin (`0` → terpakai), hapus `margin: 0 auto` di `admin-responsive.css:277`, dan selesaikan sisa `#hex`/`rgba` pada token `--cluv-*`.
4. **Polish Tata Letak Ringan:** Kartu saldo `/missions` Desktop agar tidak setengah kosong; rapikan proporsi kolom kiri `/profile` Desktop; persempit banner APK di `/dashboard` Mobile agar CTA utama di atas fold; beri `white-space: nowrap` pada badge `"SUPER ADMIN"` di `/admin/users`; seragamkan tinggi baris header card `KESEHATAN SISTEM` di `/admin`.
5. **UX Tabel Mobile Admin:** Beri indikator scroll horizontal (`fade edge`) atau layout stacked card untuk tabel 6 rute Admin (`users`, `transactions`, `products`, `models`, `financials`, `market-intelligence`).

### C. Tahan Fase P2 Co-Founder (Jangan Dibangun / Dipoles Sekarang)
- `AdminFinancialsPage` (`/admin/financials`), `AdminMarketIntelligencePage` (`/admin/market-intelligence` — tambah guardrail minimum N saat diaktifkan nanti), `AdminHandbookPage` (`/admin/knowledge/handbook`), `AdminKnowledgeBasePage` (`/admin/knowledge/ingredients`), `AdminProductFormulasPage` (`/admin/knowledge/formulas`), `AdminLogsPage` (`/admin/logs`), `AdminAuditLogsPage` (`/admin/audit-logs`), `AdminMissionsPage` (`/admin/missions`), dan `AdminTrainingDatasetsPage` (`/admin/training/datasets`).
- Pertahankan seluruh tabel DB, migrasi, trigger audit, dan Edge Functions pendukungnya agar Zero Data Loss & Invarian 1–23 tetap terjaga saat skala pengguna tumbuh.

---

## Belum Terverifikasi
- Tampilan live halaman Admin lanjutan yang akan ditahan/dihapus selain `/admin/financials` dan `/admin/market-intelligence` (`/admin/missions`, `/admin/knowledge/*`, `/admin/logs`, `/admin/audit-logs`, `/admin/system-health`, `/admin/training/datasets`, `/admin/pricing`, `/admin/prompts`) — belum di-screenshot sesuai cakupan 8 rute Admin tiket.
- Interaksi live yang memicu LLM berbayar (`/face-scan`, `/ingredient-scan` submit, kirim pesan `/chatbot`) — sengaja dilewati sesuai larangan biaya API.
- Verifikasi visual rasio kontras numerik WCAG pada tombol disabled pastel `"Analisa Sekarang"` di `/face-scan` & `/ingredient-scan`.
- Pengecekan apakah `AdminMissionsPage` mengalami kotak filter 280px serupa secara live (akar CSS identik sudah terverifikasi di `src/styles/admin-missions.css:6`).

## Log Penyimpangan
| Langkah/pertanyaan tambahan | Alasan | Disetujui user? |
|---|---|---|
| Membaca dokumentasi CLI via `orca skills get orca-cli --reference references/browser.md` alih-alih path lama `~/.gemini/.../references/browser.md` | Path lama tidak ada; arahan parent menginstruksikan menggunakan `orca skills get orca-cli` | Ya (arahan parent) |

## Handoff yang dibuat
- Tidak membuat berkas handoff baru di sesi ini — rekomendasi perbaikan disusun berurutan P0/P1 → P2 → Tahan P2 pada laporan ini agar parent/`role-asisten` dapat memecah batch eksekusi sesuai persetujuan user.

## Rangkuman sesi
Audit visual & UX live headless browser selesai bersih pada **15 rute konsumen** + **8 rute admin** (`Desktop 1280×800` & `Mobile 390×844`, `0` error console, `0` HTTP `>= 400`, `0` tab tersisa), dilengkapi inspeksi visual nyata dengan `read_file`, audit kuantitatif Anti-Slop codebase-wide (`file:baris`), serta matriks dampak pemangkasan 12+ halaman Admin terhadap Invarian 1–23, impor `src/`, dan `tests/`. Ditemukan **4 bug root-cause live yang tajam** (`ap-toolbar-card`/`am-toolbar-card` 280px, `.cluv-filter-icon-btn` kosong akibat CSS specificity, clipping hero mobile `/chatbot`, dan `deltaProfit` `+100% MoM` pada rugi `Rp −187`) serta **1 inkonsistensi klaim privasi UU PDP** (`FaceUploadStage.tsx:202`).
