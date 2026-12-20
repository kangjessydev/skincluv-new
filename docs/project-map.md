# Project Map: Skincluv

_Terakhir diverifikasi: 2026-12-20 (Fase B: Mobile-First Unified Consumer Shell, Clean Dashboard & Primitive Migrations — ADR 003)_  
Rujukan arsitektur terkait: [`docs/contract/database-schema.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/contract/database-schema.md) · [`docs/contract/api-specs.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/contract/api-specs.md) · [`docs/architecture/FE_BE_PARITY_MATRIX.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/architecture/FE_BE_PARITY_MATRIX.md)

---

## 1. Struktur Folder

| Path | Fungsi Utama |
|---|---|
| `src/` | Kode sumber aplikasi frontend React 19 + TypeScript (modular `<= 300` baris per berkas produksi di luar tipe & dev page). |
| `src/components/` | `18` submodul fitur UI (`billing`, `chat` termasuk `ChatWelcomeHero.tsx` & `ChatShellSlotElements.tsx`, `checkout`, `dashboard` [4 komponen tenang: `DashboardSkinHero`, `DashboardAnalyticsCard`, `DashboardProductCard`, `DashboardRoutineStrip`], `design-system` termasuk `PrimitivesShowcaseSection.tsx` dev-only, `face-scan`, `faq`, `ingredient-scan`, `landing`, `layout` [`ConsumerShell`, `ConsumerSidebar`, `consumerSidebarItems`, `ConsumerTopbar`, `ConsumerBottomNav`, `OfflineStatusBanner`, `consumerShellContext`, `useConsumerShellState`, `appLayoutNav` termasuk `shouldShowMobileBottomNav`, `AdminPortalLink`], `ledger`, `legal`, `missions`, `privacy`, `profile`, `scans`, `ui` [atom + primitif Fase A Radix/Motion: `Modal`, `ConfirmDialog`, `Tabs`, `DropdownMenu`, `PageHeader`, `Field`/`FormInputs`, `DataTable<T>`, `BottomSheet`, `Toast`, `Card`, `Button`, `CoinConfirmModal`], dan `admin/*`). |
| `src/pages/public/` & `LandingPage.tsx` | Halaman publik non-login: Landing (`LandingPage.tsx`), `AboutPage`, `ContactPage`, `DownloadPage`, `FaqPage`, serta `4` halaman legal TSX statis (`TermsPage`, `PrivacyPolicyPage`, `RefundPolicyPage`, `MedicalDisclaimerPage`) + `NotFoundPage`. |
| `src/pages/app/` & `src/pages/profile/` | `18` halaman terproteksi pengguna (`16` di `app/` + `2` di `profile/`): `DashboardPage`, `FaceScanPage`, `IngredientScanPage`, `ChatbotPage`, `MissionsPage`, `ScanHistoryPage`, `CoinHistoryPage`, `TransactionHistoryPage`, `NotificationsPage`, `PrivacyCenterPage`, `AppFaqPage`, `AppPricingPage`, `PricingPage`, `CheckoutPage`, `PaymentSuccessPage`, `ProfilePage`, `ProfileSkinPage`, `ProfileBillingPage`. |
| `src/pages/admin/` | `18` halaman Konsol Admin granular RBAC (`business`, `users` termasuk `AdminContactInboxPage`, `config`, `ai_hub`, `governance`) beserta stylesheet terisolasi `src/styles/admin-*.css`. |
| `src/pages/auth/` | Autentikasi & recovery sesi (`LoginPage`, `RegisterPage`, `ForgotPasswordPage`, `ResetPasswordPage`, `AuthCallbackPage` PKCE zero-leakage). |
| `src/routes/` & `package.json` | Router terpisah [`AdminSubRouter.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/routes/AdminSubRouter.tsx) dan [`ConsumerSubRouter.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/routes/ConsumerSubRouter.tsx) dengan skrip `build:app` (0 chunk admin) & `build:admin` (subdomain `admin.skincluv.com`). |
| `src/hooks/` & `src/lib/` | Custom hooks data & aksi (`useOverlayBackClose`, `useInvokeAI`, `useChatStream` SSE, `useChatImageAttachment`, `useDashboardData`, `useAdminDashboardSummary`, `useAdmin*`) serta adapter persistensi, motion & validasi (`motionFeatures.ts` `domAnimation` + preset GPU, `chatbotPersistence`, `paymentVerification`, `privacyActions`, `faceScanBenchmarkValidator`). |
| `src/store/` | Manajemen state klien Zustand (`authStore.ts`) dengan pembersihan artefak UU PDP saat logout. |
| `src/styles/cluv/` | **Cluv Micro-Framework**: tokens CSS & motion (`tokens.css`), layout kanvas (`layout.css`), surface & komponen (`components/*.css` termasuk `primitives.css` bertoken murni), utilities, dan animasi (`prefers-reduced-motion` global, `0` `transition: all`). |
| `src/types/` | Kontrak tipe TypeScript database (`database.types.ts`, `database.ts`). |
| `src/utils/` | Utilitas murni: `overlayBackStack.ts`, `appSurface.ts`, `turnstile.ts`, `wibTime.ts`, `ledgerFormatters.ts`, `adminPermissions.ts`, `subscriptionHelpers.ts`, `tripayHelpers.ts`, `faceLandmarkDetector.ts`, `imageQualityValidator.ts`, `skinProfileOptions.ts`, `downloadJson.ts`, `dashboardHelpers.ts`, `missionHelpers.ts`, `faceScanHelpers.ts`, `ingredientScanHelpers.ts`, `scanHistoryHelpers.ts`. |
| `supabase/migrations/` | `103` skrip migrasi PostgreSQL (`001` s.d. `103`), termasuk hardening RBAC, RLS, idempotency, constraint, audit trigger, storage privat `face-images`, upgrade model Gemini Des 2026, consent fail-closed & revokasi refund Tripay (`101`), konsistensi streak (`102`), Admin CS Inbox `contact_messages` (`103`), & UU PDP. |
| `supabase/functions/` | `7` Deno Edge Functions aktif pada `supabase/config.toml` (`invoke-ai`, `tripay-invoice`, `tripay-webhook`, `tripay-check-status`, `admin-set-api-key`, `admin-system-health`, `submit-contact`) + `_shared/` (CORS allowlist, `http.ts` JSON helpers, adapter streaming & pricing AI, Google Search Grounding parser, Tavily cache). |
| `docs/` | Laporan audit, handoff terstruktur, ADR keputusan arsitektural, kontrak DB/API, & runbook deploy. |
| `tests/` & `vitest.config.ts` | Suite tes otomatis `Vitest` (`15` file termasuk `batchASecurityAndAi`, `batchBUxPwaAndClaims`, `batchD1AssetsAndInbox`, `batchD2AnalyticsAndFeedback`, `repoInvariants`, `appSurfaceAndAdminNav`, dll.). |
| `.agents/` | Instruksi peran (`role-*`), `strict-qa-reviewer`, `skincluv-frontend`, dan aturan protokol tim. |

---

## 2. Titik Masuk & Alur Utama

### A. Titik Masuk, Shell & Otorisasi
1. **Bootstrap:** [`src/main.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/main.tsx) memuat `src/index.css` + Cluv Framework; [`src/App.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/App.tsx) merutekan ke `PublicLayout`, `ConsumerShell` (17 rute konsumen terautentikasi: desktop rail `264px` + topbar `56px`, mobile drawer + `ConsumerBottomNav` 5-tab kondisional ADR 003), atau `AdminLayout` (`AdminRoute` granular: `business`, `users`, `config`, `ai_hub`, `governance`).
2. **Sesi & PKCE Sanitasi:** `useAuthInit.ts` menyinkronkan profil/pass aktif (`active_subscriptions` anti Zombie Pass), sementara [`AuthCallbackPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/auth/AuthCallbackPage.tsx) menyelesaikan PKCE/OTP lalu menyapu token URL dengan `history.replaceState` (Invarian 21).

### B. Alur Transaksi AI (`Skin Assessment`, `Analisis Komposisi`, & `Skinsistant AI`)
```mermaid
sequenceDiagram
    autonumber
    actor User as Pengguna (Browser)
    participant UI as FaceScan / Chatbot UI
    participant DB as Supabase PostgreSQL (RPC)
    participant Edge as Edge Function (invoke-ai)
    participant AI as Gemini Flash / Claude / Groq

    User->>UI: Kirim Foto atau Pertanyaan
    UI->>Edge: POST /functions/v1/invoke-ai (idempotency_key + optional stream:true)
    Edge->>DB: Cek exact image hash / consume_rate_limit / deduct_quota atau deduct_coins
    DB-->>Edge: Kuota/AI Credits terpotong atomik (atau 0-Credit gate face_validation)
    Edge->>AI: Inferensi AI (+ Google Gemini Flash & SSE stage/delta jika chatbot)
    AI-->>Edge: Hasil Analisis / Aliran Jawaban (rollbackDeduction jika gagal)
    Edge-->>UI: JSON Terstruktur / SSE Stream (stage, delta, done)
    UI->>User: Render ScoreRing / Visual Card + Micro-Disclaimer Non-Terapeutik
```

### C. Alur Pembayaran & Webhook Tripay
```mermaid
sequenceDiagram
    autonumber
    actor User as Pengguna
    participant UI as CheckoutPage / PaymentSuccessPage
    participant EdgeInv as tripay-invoice
    participant TP as Tripay Gateway
    participant EdgeHook as tripay-webhook (no-verify-jwt)
    participant DB as Supabase DB

    User->>UI: Pilih Paket Akses (Glow / PRO) & Kanal Bayar
    UI->>EdgeInv: POST /functions/v1/tripay-invoice
    EdgeInv->>TP: Buat transaksi Closed Payment
    EdgeInv->>DB: UPSERT tripay_invoices (status UNPAID, harga aktual price_idr)
    User->>TP: Selesaikan Pembayaran
    TP->>EdgeHook: POST Webhook (HMAC-SHA256 X-Callback-Signature)
    EdgeHook->>DB: RPC process_tripay_payment() (UNPAID -> PAID + aktivasi pass atomik)
    UI->>DB: Verifikasi via tripay-check-status -> tampilkan status faktur akurat
```

---

## 3. Peta Fitur Utama (`UI ↔ API ↔ DB`)

| Fitur / Domain | UI Utama | API / Edge / RPC | Tabel DB Inti | Status |
|---|---|---|---|---|
| **Autentikasi & PKCE** | `LoginPage`, `RegisterPage`, `ResetPasswordPage`, `AuthCallbackPage` | Supabase Auth PKCE/OTP | `auth.users`, `profiles`, `user_roles` | 🟢 **Tersambung & Terverifikasi Statis** |
| **Dashboard Ringkasan** | `DashboardPage` + `dashboard/*` (`/dashboard`, label *Ringkasan Kulit*) | RPC `get_user_dashboard_summary` | `face_scans`, `ingredient_scans`, `user_missions`, `active_subscriptions` | 🟢 **Tersambung & Kontrak §5.2 Terkunci** |
| **Skin Assessment** | `FaceScanPage` + `face-scan/*` | `invoke-ai` (`face_validation`, `face_analysis`) | `face_scans`, `coin_balances`, `quota_usage` | 🟢 **Tersambung & Idempoten** |
| **Analisis Komposisi** | `IngredientScanPage` + `ingredient-scan/*` | `invoke-ai` (`ingredient_scan`) | `ingredient_scans`, `skincare_ingredients`, `skincare_product_formulas`, `products` | 🟢 **Tersambung & Deterministik** |
| **Skinsistant AI** | `ChatbotPage` + `chat/*` (`ChatWelcomeHero`, `ChatShellSlotElements`, `useChatStream`) di bawah `ConsumerShell` — default pasca-login `/chatbot` | `invoke-ai` (SSE `stream: true`), `get_face_scan_chat_context`, `match_clinical_condition_rules` | `chat_sessions`, `chat_messages`, `user_clinical_memories`, `chat_session_summaries`, `skincluv_handbook` | 🟢 **Tersambung + Live SSE + Unified ConsumerShell** |
| **Misi Glow & Check-in** | `MissionsPage` + `missions/*` | RPC `track_daily_login`, `claim_mission` | `missions`, `user_missions`, `coin_transactions`, `mission_progress_events` | 🟢 **Tersambung (WIB Asia/Jakarta)** |
| **Riwayat Scan & Buku Besar** | `ScanHistoryPage`, `TransactionHistoryPage`, `CoinHistoryPage` | Supabase Query (`is_repeat=false`) + `PUBLIC_INVOICE_SELECT` | `face_scans`, `ingredient_scans`, `tripay_invoices`, `coin_transactions` | 🟢 **Tersambung** |
| **Paket Akses & Checkout** | `AppPricingPage`, `PricingPage`, `CheckoutPage`, `PaymentSuccessPage` | `tripay-invoice`, `tripay-check-status`, `tripay-webhook` | `subscription_tiers`, `subscriptions`, `active_subscriptions`, `tripay_invoices` | 🟢 **Tersambung** |
| **Profil, Notifikasi & Privasi UU PDP** | `ProfilePage`, `ProfileSkinPage`, `ProfileBillingPage`, `NotificationsPage`, `PrivacyCenterPage` | `track_profile_completion`, `delete_user_face_scans_only`, `delete_user_account`, Storage `face-images` | `profiles`, `skin_profiles`, `tripay_invoices` (`ON DELETE SET NULL`) | 🟢 **Tersambung + Dual-Track UU PDP** |
| **Admin CRM & Transaksi** | `AdminUsersPage`, `AdminTransactionsPage`, `AdminDashboardPage` | `cs_list_customers`, `cs_get_customer_summary`, `admin_adjust_user_coins`, `admin_set_user_role`, `admin_manual_*`, `tripay-check-status` | `profiles`, `user_roles`, `coin_balances`, `tripay_invoices` | 🟢 **Tersambung (RBAC Granular)** |
| **Admin Keuangan & Harga** | `AdminFinancialsPage`, `AdminPricingPage`, `AdminMarketIntelligencePage` | `get_admin_financial_summary`, `get_market_intelligence_stats`, `get_market_correlations` | `provider_deposits`, `ai_providers`, `subscription_tiers`, `quota_configs`, `ai_features`, `market_skin_product_correlations` | 🟢 **Tersambung (Producer korelasi pasar, cache hit formula & AI feedback aktif)** |
| **Admin AI Ops, Knowledge & Governance** | `AdminModelsPage`, `AdminPromptsPage`, `AdminLogsPage`, `AdminAuditLogsPage`, `AdminSystemHealthPage`, `AdminHandbookPage`, `AdminKnowledgeBasePage`, `AdminProductFormulasPage`, `AdminProductsPage`, `AdminMissionsPage`, `AdminTrainingDatasetsPage` | `admin-set-api-key`, `admin-system-health`, `admin_get_ai_request_logs`, `record_admin_audit_log` | `model_configs`, `prompt_versions`, `skincluv_handbook`, `skincare_ingredients`, `ingredient_interactions`, `clinical_condition_rules`, `skincare_product_formulas`, `products`, `missions`, `ai_training_datasets`, `admin_audit_logs` | 🟢 **Tersambung & Terkunci `Migration 098`** |

---

## 4. Konvensi Arsitektur & Kontrak Utama

1. **Cluv Micro-Framework (`AGENTS.md` §5.5–5.9):** Seluruh gaya antarmuka menggunakan token `var(--cluv-*)` di [`src/styles/cluv/tokens.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/tokens.css) (`0` literal `#hex`/`rgba(` di stylesheet admin/public, `0` inline `style={{}}` non-kalkulasi-dinamis).
2. **Modularitas (`<= 300` Baris):** Seluruh berkas `.ts`/`.tsx` produksi di `src/` dan `supabase/functions/` terjaga `<= 300` baris, bersih `any` (`SRC_ZERO_ANY=0`), dan lolos `oxlint` + `tsc -b && vite build`.
3. **Invarian Produk & Hukum (1–23):** Pengamanan database deterministik (`universal_ai`, `face_validation` `0` AI Credits, kontraindikasi `ingredient_interactions`/`clinical_condition_rules`), penghapusan Dual-Track UU PDP No. 27/2022 (`ON DELETE SET NULL` di `tripay_invoices`), serta batas klaim non-terapeutik & kanonikal UI (`AI Credits`, `Skin Assessment`, `Analisis Komposisi`, `Skinsistant AI`, `Paket Akses`).
