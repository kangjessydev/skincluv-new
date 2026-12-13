# Laporan Implementasi Fase 5 Batch 5A: Paket Harga, Checkout, Payment Success & `subscriptionHelpers`

- **Tanggal:** 2026-12-13
- **Peran Pelaksana:** `role-asisten` / `role-frontend` (Mode **Brownfield / Stabilisasi**)
- **Handoff Acuan:** [`docs/handoff/045-asisten-to-frontend-phase5a-pricing-checkout-payment.md`](../handoff/045-asisten-to-frontend-phase5a-pricing-checkout-payment.md) *(Status: `done`)*
- **Baseline Commit:** `e6f4129` (`docs(audit): phase 5 read-only audit of profile, billing, privacy, faq & handoff 044`)
- **Laporan Audit Induk:** [`docs/reports/2026-12-12-phase5-profile-billing-privacy-faq-audit.md`](./2026-12-12-phase5-profile-billing-privacy-faq-audit.md)

---

## 1. Ringkasan Eksekutif

Batch 5A menyelesaikan perbaikan *hardening* transaksi, keamanan filter/redirect, validasi status pembayaran Tripay, kepatuhan **Invarian 2, 15, 18, 19, dan 23**, aksesibilitas WCAG radio group, serta pemecahan modular seluruh berkas target Batch 5A hingga berada pada rentang **`47–280` baris** (`<= 300` baris per berkas `.ts`/`.tsx`).

Status penutupan temuan pada cakupan Batch 5A:
- **Ditutup penuh (cakupan Batch 5A):** `[ACC-01]`, `[ACC-02]`, `[ACC-03]`, `[ACC-04]`, `[ACC-15]`.
- **Ditutup untuk cakupan Pricing/Checkout/PaymentSuccess/Helpers (sisa cakupan lintas-halaman tetap dijadwalkan pada Batch 5B–5D):** `[ACC-05]` (sisa di `AppFaqPage` → 5D), `[ACC-10]` (sisa di `Profile*`/`AppFaqPage` → 5B/5D), `[ACC-11]` *(catatan: `/register?plan=` di `RegisterPage` & idempotency backend `tripay-invoice` berada di luar cakupan Batch 5A sesuai Handoff 045)*, `[ACC-17]`–`[ACC-20]` (sisa di Batch 5B–5D).

---

## 2. Ringkasan Perbaikan per Area

### A. Subscription Helpers, Hooks & Navigasi (`<= 93` baris)
1. **[`src/utils/subscriptionHelpers.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/subscriptionHelpers.ts) (`88` → `90` baris — `[ACC-15]`):**
   - Mengganti 7 parameter `any` dengan interface ketat `SubscriptionLike` & `SubscriptionTierMeta`, disertai helper `extractTierMeta` yang aman terhadap relasi objek maupun array.
   - Menerapkan fail-closed `NaN` check pada `isSubscriptionExpired` dan `getDaysRemaining` (tanggal korup/`NaN` dianggap tidak aktif / `0` hari tersisa, bukan aktif selamanya).
   - Menambahkan `face_validation: 0` ke `DEFAULT_FEATURE_CREDIT_COSTS` (Invarian 2) dan memangkas `FEATURE_CREDIT_COSTS` Proxy + `canAccessAiFeature` yang memiliki 0 pemanggil.
2. **[`src/hooks/useScrollReveal.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useScrollReveal.ts) (`43` → `47` baris — `[ACC-15]`):**
   - Menambahkan opsi `depKey?: unknown` ke `useEffect` agar kartu harga `PricingPage` yang dimuat asinkron dari database tetap terobservasi oleh `IntersectionObserver` / reveal guard.
3. **[`src/components/layout/appLayoutNav.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/appLayoutNav.ts) (`78` → `81` baris — `[ACC-18]`):**
   - Mendaftarkan `'/payment-success'` pada `SUBPAGE_PREFIXES` serta judul topbar/mobile `'Checkout Pembayaran'` (`/checkout`) dan `'Status Pembayaran'` (`/payment-success`).

### B. Utilitas Tripay, Harga Paket Dinamis & Kartu Paket Bersama (`<= 227` baris)
1. **[`src/utils/tripayHelpers.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/tripayHelpers.ts) (`215` baris — `[ACC-01]`, `[ACC-03]`, `[ACC-04]`, `[ACC-11]`):**
   - Validasi param `?ref=` dengan `TRIPAY_REF_REGEX`, `PUBLIC_INVOICE_SELECT` (hanya kolom publik tanpa kolom admin), dan `isSafeTripayUrl` (hanya `https://` ke host `tripay.co.id`).
   - Resolusi nama paket dari kolom `invoice.plan` (`resolveInvoicePlan`), menghapus ketergantungan pada `merchant_ref.includes('GLOW')`.
   - Penanganan 6 status (`PAID`, `SETTLEMENT_PENDING`, client-expired `UNPAID`, `EXPIRED`, `FAILED`, `REFUND`), formatter countdown sinkron tanpa modulo `% 24h`, sanitasi error tanpa menyebut nama secret environment, dan parser instruksi Tripay (`parseTripayInstructions`).
2. **[`src/hooks/useSubscriptionTiers.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useSubscriptionTiers.ts) (`93` baris — `[ACC-05]`):**
   - Mengambil `subscription_tiers` berstatus `.eq('is_active', true)` langsung dari PostgreSQL dengan guard `isMountedRef` & `reqSeqRef` tanpa daftar harga hardcoded.
3. **[`src/components/billing/PricingTierCard.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/billing/PricingTierCard.tsx) (`156` baris — `[ACC-05]`, `[ACC-18]`, `[ACC-19]`):**
   - Merender heading paket, kalkulasi tarif harian/promo dari harga DB aktual, `.cluv-tabular-nums`, membersihkan emoji `👑` (`stripLeadingEmoji`), dan menampilkan label akurat (`Bebas Biaya` hanya untuk paket gratis; `Harga Standar` untuk paket berbayar tanpa diskon coret).
4. **[`src/pages/app/AppPricingPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/AppPricingPage.tsx) (`381` → `227` baris) & [`src/pages/app/PricingPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/PricingPage.tsx) (`339` → `150` baris):**
   - Menghapus `DEFAULT_TIERS` dan `PROMO_OVERRIDES` (Invarian 15 & 18), menambah `<SkeletonCard />` + retry error UI, menanggulangi bug `expires_at === null` (`1 Jan 1970`), menyelaraskan navigasi berbasis `tier.slug`, menghapus cabang dead login di `PricingPage`, memakai `.cluv-flex-shrink-0` & kosakata kanonikal Invarian 23, serta memperbaiki penyangkalan non-terapeutik (Invarian 19).

### C. Checkout Pembayaran & Payment Success (`<= 280` baris)
1. **[`src/pages/app/CheckoutPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/CheckoutPage.tsx) (`533` → `280` baris), [`CheckoutOrderReview.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/checkout/CheckoutOrderReview.tsx) (`230` baris), [`CheckoutInvoiceDetail.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/checkout/CheckoutInvoiceDetail.tsx) (`250` baris), [`CheckoutPaymentInstructionsBox.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/checkout/CheckoutPaymentInstructionsBox.tsx) (`125` baris — `[ACC-01]`, `[ACC-03]`, `[ACC-05]`, `[ACC-11]`, `[ACC-17]`, `[ACC-18]`, `[ACC-19]`):**
   - Mengarahkan `?plan=` kosong/tak valid kembali ke `/paket`, memfilter tier aktif dari DB sebelum checkout, memakai `<fieldset>` + `onChange` keyboard-accessible untuk pemilihan kanal pembayaran, serta menjaga submit tunggal dengan `submittingRef` + `didRedirect`.
   - Menangani `SETTLEMENT_PENDING` (menonaktifkan kotak bayar & memperingatkan anti-bayar ganda) dan status terminal (`EXPIRED`/`FAILED`/`REFUND`), menghapus tampilan `merchant_ref` sebagai VA palsu, menghapus `api.qrserver.com` (hanya URL QR Tripay tervalidasi `isSafeTripayUrl`), mendeteksi QRIS lewat `Boolean(safeQrUrl)`, menampilkan rincian `total_fee` + instruksi gerai retail vs VA, mengganti tautan `/pricing` ke `/paket`, dan memakai primitif CSS Cluv di [`cards.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/components/cards.css) & [`utilities.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/utilities.css).
2. **[`src/pages/app/PaymentSuccessPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/PaymentSuccessPage.tsx) (`193` → `253` baris) & [`src/lib/paymentVerification.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/lib/paymentVerification.ts) (`129` baris — `[ACC-01]`, `[ACC-02]`, `[ACC-04]`, `[ACC-10]`, `[ACC-11]`, `[ACC-18]`, `[ACC-19]`):**
   - Menghapus fallback referensi palsu `'INV-PRO'` & validasi `merchant_ref.includes('GLOW')`, memvalidasi param via `isValidTripayRef` sebelum memanggil `tripay-check-status` atau fallback query terbatas `.eq('user_id', session.user.id)`, memisahkan state UI secara eksplisit (`verifying`, `paid`, `settlement_pending`, `unpaid`, `terminal`, `not_found`, `error`) tanpa pernah menimpa `SETTLEMENT_PENDING`, menyegarkan `subscriptions` aktif & `coin_balances` di `useAuthStore`, serta menghilangkan frasa terlarang Invarian 19 (`"resep obat"`, `"diagnosis klinis"`, `"dermatologi"`).

---

## 3. Inventaris Ukuran Berkas Pasca-Perbaikan (`wc -l`)

Seluruh `14` berkas `.ts`/`.tsx` yang dimodifikasi atau dibuat berada di bawah batas ketat **`<= 300` baris**:

| Berkas | Baris (`wc -l`) | Batas `<= 300` |
| :--- | :---: | :---: |
| [`src/utils/subscriptionHelpers.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/subscriptionHelpers.ts) | `90` | Lulus *(sebelumnya `88`)* |
| [`src/utils/tripayHelpers.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/tripayHelpers.ts) | `215` | Lulus *(baru)* |
| [`src/lib/paymentVerification.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/lib/paymentVerification.ts) | `129` | Lulus *(baru)* |
| [`src/hooks/useScrollReveal.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useScrollReveal.ts) | `47` | Lulus *(sebelumnya `43`)* |
| [`src/hooks/useSubscriptionTiers.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useSubscriptionTiers.ts) | `93` | Lulus *(baru)* |
| [`src/components/layout/appLayoutNav.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/appLayoutNav.ts) | `81` | Lulus *(sebelumnya `78`)* |
| [`src/components/billing/PricingTierCard.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/billing/PricingTierCard.tsx) | `156` | Lulus *(baru)* |
| [`src/components/checkout/CheckoutOrderReview.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/checkout/CheckoutOrderReview.tsx) | `230` | Lulus *(baru)* |
| [`src/components/checkout/CheckoutInvoiceDetail.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/checkout/CheckoutInvoiceDetail.tsx) | `250` | Lulus *(baru)* |
| [`src/components/checkout/CheckoutPaymentInstructionsBox.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/checkout/CheckoutPaymentInstructionsBox.tsx) | `125` | Lulus *(baru)* |
| [`src/pages/app/AppPricingPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/AppPricingPage.tsx) | `227` | Lulus *(turun dari `381`)* |
| [`src/pages/app/PricingPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/PricingPage.tsx) | `150` | Lulus *(turun dari `339`)* |
| [`src/pages/app/CheckoutPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/CheckoutPage.tsx) | `280` | Lulus *(turun dari `533`)* |
| [`src/pages/app/PaymentSuccessPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/PaymentSuccessPage.tsx) | `253` | Lulus *(sebelumnya `193`)* |
| **Total 14 berkas `.ts`/`.tsx`** | **`2326`** | **14/14 Lulus (`47–280` baris)** |

---

## 4. Bukti Verifikasi Perintah

Seluruh pemeriksaan di bawah dijalankan setelah suntingan kode terakhir:

1. **Linter (`npm run lint` / `oxlint`):**
   - Hasil: `Found 10 warnings and 0 errors. Finished in 184ms on 192 files with 104 rules using 2 threads.` (`0` error di seluruh repo; `0` warning di seluruh berkas Batch 5A; `10` warning tersisa seluruhnya berada di `ProfileSkinPage`, `CoinHistoryPage`, `ProfilePage`, `PrivacyCenterPage`, `AppFaqPage`, `TransactionHistoryPage` untuk Batch 5B–5D).
2. **Typecheck & Build Produksi (`npm run build && test ! -f vite.config.d.ts && echo NO_DECLARATION_ARTIFACT_OK`):**
   - Hasil: exit code `0`, `tsc -b && vite build` → `✓ built in 3.75s`, `PWA v1.3.0`, `precache 98 entries (2841.27 KiB)`, serta menghasilkan `NO_DECLARATION_ARTIFACT_OK`.
   - Chunk utama Batch 5A: `PricingPage` (`4.42 kB | gzip: 1.77 kB`), `AppPricingPage` (`5.27 kB | gzip: 1.80 kB`), `PaymentSuccessPage` (`9.28 kB | gzip: 3.12 kB`), `CheckoutPage` (`19.24 kB | gzip: 5.59 kB`).
3. **Pemeriksaan Grep Statis (`grep -En` pada 14 berkas Batch 5A & diff `src/styles/cluv/`):**
   - Pencarian pola `DEFAULT_TIERS|PROMO_OVERRIDES|INV-PRO|qrserver|TRIPAY_API_KEY|includes('GLOW')|'/pricing'|👑|style={{|as any|resep obat|diagnosis medis|terapi|dermatologi|#[0-9a-fA-F]{3,8}` pada 14 berkas menghasilkan hanya 1 kecocokan yang disengaja (`src/components/layout/appLayoutNav.ts:69` route-matcher `pathname.startsWith('/pricing')`).
   - `git diff -- src/styles/cluv/ | grep -En "^\+.*#[0-9a-fA-F]{3,8}\b"` menghasilkan `CSS_HEX_CLEAN` (`0` hex hardcoded pada CSS baru).

---

## 5. Batas Verifikasi Jujur (*Epistemic Honesty*)

1. Karena tidak tersedianya `.env.local`, CLI `supabase`, dan CLI `deno` di mesin lokal, transaksi langsung ke payment gateway **Tripay**, eksekusi Edge Function `tripay-invoice` / `tripay-check-status`, kueri live tabel `subscription_tiers` / `tripay_invoices` / `subscriptions` / `coin_balances`, serta rendering dan interaksi keyboard pada browser / Capacitor WebView **belum dieksekusi di runtime live** (hanya diverifikasi melalui kompilasi TypeScript ketat, bundle produksi Vite, linter `oxlint`, dan pemeriksaan statis kode).
2. Perilaku penerimaan query `?plan=` di `RegisterPage` (saat user belum login mengeklik daftar dari `PricingPage`) serta pengayaan idempotency key di Edge Function `tripay-invoice` berada di luar cakupan Batch 5A sesuai Handoff 045.
