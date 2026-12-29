# SKINCLUV SINTESIS — AI Council & Production Protocol

Dokumen ini adalah panduan resmi arsitektur dan standar rekayasa untuk **Skincluv Sintesis** (`docs/decisions.md` ADR 004 & ADR 005). Seluruh AI dan kontributor yang membaca repository ini **WAJIB** memahami serta mematuhi invarian di bawah ini.

---

## 1. Empat Pilar Bisnis (Skincluv Sintesis)

1. **PLG Pre-Check Kepatuhan & Bahan (`/`)**: Cek skrip promosi kosmetik (Anti-AHR TikTok Shop, PerBPOM 3/2022, 18/2024, 25/2025, Halal BPJPH — 116 aturan deterministik, Rp 0 AI), cek bentrok bahan INCI (*cache-first*), dan opsi **Tulis Ulang Aman (AI)** (`gemini-3.5-flash-lite`).
2. **Hosted Brand Widget B2B (`/w/:brandSlug` & Workspace `/dashboard`)**: Widget deterministik Rp 0 AI untuk Bio IG/TikTok, WhatsApp CS, & sisipan kemasan fisik + kelola maks **30 SKU** + ekspor QR Code lokal (`uqr`).
3. **Monetisasi Self-Serve (`/paket`, `/checkout`, `/profile/billing`)**: Paket prabayar 30 hari sekali bayar tanpa auto-debit (`comply_monthly` & `brand_suite_monthly`) via Tripay (`< Rp 50.000` khusus QRIS & e-wallet).
4. **Admin Console Ramping (`/admin`)**: 5 menu datar operasional Sintesis — **Beranda** (`/admin`), **Pelanggan & Tagihan** (`/admin/billing`), **Widget Brand** (`/admin/widgets`), **Kepatuhan & Bahan** (`/admin/compliance`), dan **Pesan CS & Sistem** (`/admin/operations`).

---

## 2. Pembagian Peran Dewan AI

| AI Agent / Model | Peran Utama | Fokus |
| :--- | :--- | :--- |
| **Antigravity** | Lead Engineer & Runtime Builder | Eksekusi lokal (terminal, git, PG lokal, build, Edge Functions) & verifikasi empiris. |
| **Claude** | Chief Software Architect | Review arsitektur, konsistensi kontrak SQL <-> TS, privasi UU PDP, dan pembersihan kode mati. |
| **ChatGPT** | Security Red Teamer & Concurrency Auditor | Audit RLS, RBAC, atomisitas kuota/pembayaran, webhook HMAC, dan potensi IDOR. |
| **DeepSeek** | Math & Performance Optimizer | Efisiensi query PostgreSQL, indexing, token budget AI, dan unit economics. |
| **Kimi** | Clinical Skincare & Regulatory Researcher | Validasi bahan aktif, interaksi INCI, dan regulasi BPOM/FDA/BPJPH. |

---

## 3. Invarian Arsitektur Kritis (WAJIB DIPATUHI)

1. **Perlindungan Database Historis (`001–112`)**:
   - **DILARANG** memodifikasi atau menghapus migrasi SQL `001–112` yang sudah berjalan maupun menjalankan `DROP TABLE` terhadap tabel historis.
   - CHECK constraint DB pada `ai_features` (Migration 081) wajib tetap utuh: `universal_ai` tetap aktif dan `face_validation` tetap `credit_cost = 0` di level basis data.
2. **Ground Truth Deterministik (Rp 0 AI)**:
   - Evaluasi kepatuhan skrip (116 aturan `compliance_rules`), interaksi bahan (`ingredient_interactions`), dan kontraindikasi kondisi kulit (`clinical_condition_rules`) wajib berasal dari database deterministik, bukan penalaran bebas LLM.
3. **AI Runtime *Code-First* & Daily Circuit Breaker**:
   - Fitur AI aktif saat ini hanya **Tulis Ulang Aman (AI)** (`supabase/functions/check-script-compliance/safeRewrite.ts`) dengan model terkunci **`gemini-3.5-flash-lite`** (`thinking_level: minimal`, tanpa parameter sampling `temperature`/`top_p`/`top_k` sesuai API Gemini 3.5+), tanpa Search Grounding, dan tanpa editor prompt/model di UI Admin.
   - Dilindungi **Daily Circuit Breaker** global: **`$0.15` / `500 req` per hari WIB** (`supabase/functions/_shared/circuitBreaker.ts`), rate-limit burst per menit, dan rollback kuota otomatis saat upstream gagal.
4. **Isolasi Data & RBAC Staff (Invarian 16)**:
   - Peran non-bisnis (khususnya `support_agent`, meski memiliki flag legacy `isAdmin = true`) **DILARANG** mengakses data omzet, invoice `UNPAID`, biaya AI, konfigurasi Vault, maupun `/admin/widgets`.
   - Isolasi wajib ditegakkan di **level SQL RPC/RLS** (`public.has_business_role()`, `public.has_users_crm_role()`, `public.has_ai_hub_role()`, `public.has_any_staff_role()`) dan di **level mount UI** Admin.
   - Peran `super_admin`/`admin`/`tech_lead`/`business_lead` tercakup oleh `public.is_admin()`; `support_agent` dan `clinical_reviewer` **TIDAK** — gunakan `public.has_any_staff_role()` untuk endpoint staf lintas peran.
5. **Integritas Harga Invoice Tripay (Invarian 18)**:
   - Nilai tagihan `tripay-invoice` **WAJIB** diambil langsung dari `subscription_tiers.price_idr` aktual di database (`> 0`). Persentase diskon visual tidak boleh dipakai untuk menurunkan nominal tagihan.
   - Transaksi `< Rp 50.000` hanya mengaktifkan kanal QRIS & e-wallet.
6. **Promo Terbatas Waktu (Invarian 26)**:
   - Harga coret (`original_price_idr`) **WAJIB** disertai `promo_ends_at` yang valid (enforced CHECK constraint Migration 106). Saat kedaluwarsa, UI otomatis menyembunyikan harga coret/badge promo.
7. **Keamanan Penempatan Tautan Widget Marketplace (Invarian 28)**:
   - Tautan `/w/:brandSlug` & QR Code dilarang ditempelkan di **Chat Shopee** maupun **layar/overlay LIVE TikTok**. Diperuntukkan bagi Bio IG/TikTok, Lynk.id, Desty Page, WA CS, dan kartu sisipan fisik kemasan.
8. **Batas Klaim Non-Terapeutik & Hukum (Invarian 19 & 22)**:
   - Dilarang menghasilkan klaim diagnosis medis, terapi, resep, mengobati, atau menyembuhkan (UU Kesehatan 17/2023, PerBPOM 3/2022, 18/2024, 25/2025).
   - Seluruh halaman legal (`/terms`, `/privacy`, `/refund-policy`, `/medical-disclaimer`, `/faq`) berupa komponen TSX statis tanpa parser Markdown runtime.
9. **Dual-Track Account Deletion UU PDP No. 27/2022 (Invarian 20)**:
   - `tripay_invoices.user_id` memakai `ON DELETE SET NULL` agar audit pembukuan kas tetap utuh.
   - `permanentlyDeleteAccount` (`src/lib/privacyActions.ts`) wajib tetap menjalankan pembersihan bucket historis `face-images` secara diam-diam sebelum memanggil RPC `delete_user_account`.
10. **Zero-Leakage Auth Callback (Invarian 21)**:
    - `/auth/callback` wajib membersihkan query/hash token sensitif melalui `history.replaceState` sebelum telemetri atau navigasi lanjutan.
11. **Age Gate 18+**:
    - Seluruh pendaftaran pengguna wajib melewati verifikasi usia `profiles.age_verified_at` via RPC `confirm_age_verification_18_plus()` sebelum memanggil `safe_rewrite`.

---

## 4. Standar Rekayasa Frontend & Isolasi Dual-Surface (ADR 004)

1. **Pure Tailwind CSS v4 + Unified `@/components/ui/`**:
   - Hanya **1 file CSS** di `src/`: `src/index.css` (`< 150` baris, `@import "tailwindcss"`, token `@theme`).
   - **0 literal `#hex`/`rgb()`/`rgba()`** di seluruh `src/**/*.{ts,tsx}` — gunakan token semantik (`bg-primary`, `bg-brand-soft`, `text-muted-foreground`, dll.).
   - **0 `transition-all`**, **0 `dangerouslySetInnerHTML`**, **0 raw `import { motion }`** (`LazyMotion` + `domAnimation`), **0 `layoutId`**.
   - **Batas keras ukuran & tipe**: setiap file produksi `src/**/*.{ts,tsx}` (kecuali `src/types/database*.ts`) dan `supabase/functions/**/*.ts` wajib **`<= 300` baris** dan **`0` anotasi `any`**.
2. **Isolasi Build Dual-Surface (Cloudflare Pages)**:
   - `npm run build:app` (`VITE_APP_SURFACE=app`) -> **`0` chunk admin** di `dist/assets/`.
   - `npm run build:admin` (`VITE_APP_SURFACE=admin`) -> **`0` chunk consumer** di `dist/assets/`.
   - Header keamanan & CSP dikelola di `public/_headers` (termasuk `frame-ancestors 'none'` dan domain Tripay/Turnstile).
3. **Arahkan Login & Badge Paket**:
   - Rute default terautentikasi adalah `/dashboard` (`Workspace Brand`) di surface `app`, dan `/admin` di surface `admin`.
   - Badge paket wajib menggunakan helper kanonikal `getSubscriptionBadgeMeta()` (`src/utils/subscriptionHelpers.ts`): `comply_monthly` -> **`Comply` (`Aktif`)**, `brand_suite_monthly` -> **`Brand Suite` (`Aktif`)**.
4. **Vitest Pure Helpers**:
   - `src/lib/supabase.ts` melempar error saat `VITE_SUPABASE_URL` kosong di lingkungan node Vitest. Pisahkan formatter/parser/tipe murni ke berkas `*Helpers.ts` bebas impor Supabase.

---

## 5. Kontrak RPC Aktif Sintesis (Canonical Field Registry)

Sebelum menulis migrasi SQL yang menyentuh fungsi RPC atau mengubah consumer TypeScript, pastikan nama parameter dan field JSON cocok 1:1.

| RPC (`public.*`) | Migrasi Aktif | Otorisasi | Consumer Utama |
| :--- | :--- | :--- | :--- |
| `evaluate_compliance_text(p_input text)` | `105`, `112` | `service_role` + `has_ai_hub_role()` (tolak `anon`/user biasa) | `check-script-compliance`, `ComplianceSimulatorCard.tsx` |
| `check_and_increment_public_quota(p_client_hash, p_tool_type, p_daily_limit)` | `105` | `service_role` only | `check-script-compliance/index.ts`, `safeRewrite.ts` |
| `get_public_brand_widget(p_brand_slug text)` | `106`, `109` | `anon`, `authenticated`, `service_role` (tanpa `owner_user_id`, bundle aturan klinis) | `src/lib/brandWidgetApi.ts` (`/w/:brandSlug`) |
| `admin_get_sintesis_funnel_summary()` | `111` | `has_any_staff_role()` (finansial khusus `has_business_role()`, CS khusus `has_users_crm_role()`) | `src/hooks/useAdminDashboardSummary.ts` (`/admin`) |
| `cs_list_customers(...)` | `097`, `107` | `has_users_crm_role()` (tanpa data biometrik) | `src/hooks/useAdminUsers.ts` (`/admin/billing?tab=pelanggan`) |
| `admin_manual_create_and_settle_pass(p_user_id, p_tier_slug, p_note, p_duration_days, p_is_comped)` | `107` | `has_business_role()` (`ADMIN_COMPED` dikecualikan dari omzet) | `CreateManualPassModal.tsx` (`/admin/billing`) |
| `list_vault_secrets_metadata()` | `113` | `service_role` only (tanpa nilai rahasia) | `admin-set-api-key` (`action: list_secrets`) → `VaultSecretsListCard.tsx` |

---

## 6. Checklist Verifikasi Wajib Sebelum Commit

- [ ] `npm run lint` — **0 error** (`oxlint`)
- [ ] `npx tsc -b` — **0 error**
- [ ] `npm run build:app` — **0 chunk admin** di `dist/assets/`
- [ ] `npm run build:admin` — **0 chunk consumer** di `dist/assets/`
- [ ] `npm test` — seluruh unit & invariant test hijau (`vitest run`)
- [ ] Tidak ada berkas `> 300` baris, `any`, `#hex`/`rgba()`, atau migrasi SQL historis `001–112` yang diubah
- [ ] `CHANGELOG.md` diperbarui di `[Unreleased]` (termasuk sub-bagian *Dihapus & Alasan* jika ada penghapusan)
