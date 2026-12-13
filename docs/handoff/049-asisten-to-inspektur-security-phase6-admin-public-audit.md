# Handoff: role-asisten → role-inspektur & role-security (Fase 6: Audit Read-Only Portal Admin & Halaman Publik)

- **Dari:** role-asisten   **Untuk:** role-inspektur & role-security (5 subagen riset read-only paralel)
- **Tanggal:** 2026-12-13
- **Status:** done  <!-- open → accepted → done | rejected -->
- **Baseline Commit:** `1273550` (`fix(privacy-faq): phase 5 batch 5d uu pdp privacy center, dynamic faq & migration 096`)
- **Diselesaikan di:** [`docs/reports/2026-12-13-phase6-admin-public-audit.md`](../reports/2026-12-13-phase6-admin-public-audit.md)

## Konteks & Mode Kerja
- **Mode:** **Brownfield / Stabilisasi — Audit-Only / Read-Only** (`0` perubahan kode pada `src/` atau `supabase/` selama fase audit ini).
- **Cakupan Total:** Seluruh **`30` berkas TSX (`16.995` baris)** pada Portal Admin (`17` halaman + `AdminLayout.tsx` + `AdminRoute.tsx`, total `13.433` baris) serta Halaman Publik (`9` halaman di `src/pages/public/*` + `LandingPage.tsx` + `PublicLayout.tsx`, total `3.562` baris), beserta inspeksi silang ke `src/styles/{admin-*,landing,public-*}.css`, `src/App.tsx`, `src/types/database.types.ts`, `supabase/migrations/`, dan `supabase/functions/`.

## Berkas Target (`30` Berkas TSX — `16.995` Baris)
1. **Halaman Publik & Layout (`11` berkas, `3.562` baris):**
   `PublicLayout.tsx` (`266`), `LandingPage.tsx` (`717`), `AboutPage.tsx` (`239`), `ContactPage.tsx` (`269`), `DownloadPage.tsx` (`257`), `FaqPage.tsx` (`234`), `MedicalDisclaimerPage.tsx` (`380`), `NotFoundPage.tsx` (`58`), `PrivacyPolicyPage.tsx` (`413`), `RefundPolicyPage.tsx` (`365`), `TermsPage.tsx` (`364`).
2. **Admin Auth, Dashboard, CRM & Transaksi (`5` berkas, `3.029` baris):**
   `AdminRoute.tsx` (`69`), `AdminLayout.tsx` (`272`), `AdminDashboardPage.tsx` (`423`), `AdminUsersPage.tsx` (`1.183`), `AdminTransactionsPage.tsx` (`1.082`).
3. **Admin Keuangan & Pricing Engine (`2` berkas, `3.298` baris):**
   `AdminFinancialsPage.tsx` (`2.583`), `AdminPricingPage.tsx` (`715`).
4. **Admin AI Ops, Prompts, Logs & Health (`5` berkas, `3.079` baris):**
   `AdminModelsPage.tsx` (`704`), `AdminPromptsPage.tsx` (`375`), `AdminLogsPage.tsx` (`788`), `AdminAuditLogsPage.tsx` (`570`), `AdminSystemHealthPage.tsx` (`642`).
5. **Admin Knowledge Hub, Produk, Misi, Market & Dataset (`7` berkas, `4.027` baris):**
   `AdminHandbookPage.tsx` (`943`), `AdminKnowledgeBasePage.tsx` (`637`), `AdminProductsPage.tsx` (`536`), `AdminProductFormulasPage.tsx` (`418`), `AdminMissionsPage.tsx` (`440`), `AdminMarketIntelligencePage.tsx` (`524`), `AdminTrainingDatasetsPage.tsx` (`529`).

## Fokus Audit & Invarian Acuan (`AGENTS.md` + `skincluv-frontend`)
- **Invarian 1, 2, 3:** Proteksi UI + DB constraint `universal_ai`, `face_validation` (`0` kredit), dan strategi `thinking_budget`.
- **Invarian 4, 6, 13, 15, 16, 17, 18, 19, 20, 22, 23:** RBAC & isolasi data biometrik/klinis bagi non-klinis (`support_agent`), Dual-Track Accounting WAC (`cost_usd` accrual vs cash deposit), integritas `price_idr` aktual, batas klaim non-terapeutik & PerBPOM No. 3/2022, kosakata kanonikal (`AI Credits`, `Skinsistant AI`, `Paket Akses`), zero runtime Markdown parser pada legal pages, sinkronisasi Google Gemini (`Migration 088`), dan kebijakan hapus akun (`Migration 096`).
- **Keamanan & Mutu Kode:** Injeksi filter PostgREST `.or(...)`, mutasi tabel langsung mem-bypass RPC atomik, query tanpa `.limit()` / `.select('*')`, `window.confirm`/`alert`, `as any`, data dummy/hardcoded (`Production Standard #7`), WCAG a11y, kelas CSS mati, inline `style={{}}`, `#hex` hardcoded, blok `<style>` island, serta rencana pemecahan modular `<= 300` baris untuk **`24/30`** berkas yang melebihi batas.

## Kriteria selesai
- Seluruh `5` subagen paralel menyelesaikan tinjauan atas `100%` (`30/30`) berkas target tanpa melewatkan satu pun.
- Setiap temuan `P0`/`P1`/`P2` disertai bukti verbatim `file:line` terverifikasi langsung di sumber kode.
- Tersusun laporan audit [`docs/reports/2026-12-13-phase6-admin-public-audit.md`](../reports/2026-12-13-phase6-admin-public-audit.md) berikut peta perbaikan bertahap (*Phase-Gating*) dan tidak ada modifikasi kode apa pun di `src/` atau `supabase/`.

## Disetujui user
ya (User menjawab "setuju" untuk commit Batch 5D & mulai Audit Read-Only Fase 6)
