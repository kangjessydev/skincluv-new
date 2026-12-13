# Handoff: role-asisten → role-frontend (Fase 5 Batch 5A: Hardening & Modularisasi Paket Harga, Checkout, Payment Success & `subscriptionHelpers`)

- **Dari:** role-asisten   **Untuk:** role-frontend (moderator eksekusi Fase 5 Batch 5A)
- **Tanggal:** 2026-12-13
- **Status:** done  <!-- open → accepted → done | rejected -->
- **Diselesaikan di:** [`docs/reports/2026-12-13-phase5a-pricing-checkout-payment.md`](../reports/2026-12-13-phase5a-pricing-checkout-payment.md) (`oxlint`: `10` warnings pre-existing / `0` warnings di Batch 5A / `0` errors; `tsc -b && vite build` exit `0`)
- **Prioritas:** tinggi (P0 Blocker: `GLOW` tampil `PRO` di Checkout/Success, selebrasi palsu `LUNAS` & timpa `SETTLEMENT_PENDING`, risiko bayar ganda & VA palsu `INV-...`, injeksi filter `.or(...)`, harga/promo/daily price hardcoded Invarian 15/18, kebocoran QR/redirect, nama secret di error UI, Invarian 19/23, WCAG radio a11y, & pemecahan file `> 300` baris)

## Masalah / kebutuhan
Menutup temuan `[ACC-01]`–`[ACC-05]`, `[ACC-10]`, `[ACC-11]`, `[ACC-15]`, dan `[ACC-17]`–`[ACC-20]` untuk cakupan harga paket, checkout, halaman sukses pembayaran, dan `subscriptionHelpers` dari [`docs/reports/2026-12-12-phase5-profile-billing-privacy-faq-audit.md`](../reports/2026-12-12-phase5-profile-billing-privacy-faq-audit.md).

## Bukti
- `src/pages/app/AppPricingPage.tsx:34-66, 96-119, 140-189, 240, 253, 370`
- `src/pages/app/PricingPage.tsx:27-73, 81, 153, 179, 204, 331`
- `src/pages/app/CheckoutPage.tsx:32-60, 94-96, 115-177, 199, 251-305, 336-340, 387-393, 413-524`
- `src/pages/app/PaymentSuccessPage.tsx:12, 22-59, 65-72, 84-133, 154`
- `src/utils/subscriptionHelpers.ts:4-18, 20-41, 53-75`

## Tindakan yang disarankan (Diff Allowlist Batch 5A)
1. **Helpers & Nav:** `src/utils/subscriptionHelpers.ts`, `src/utils/tripayHelpers.ts`, `src/lib/paymentVerification.ts`, `src/hooks/useScrollReveal.ts`, `src/components/layout/appLayoutNav.ts`.
2. **CSS Cluv Minimal:** `src/styles/cluv/components/cards.css`, `src/styles/cluv/utilities.css`.
3. **Hooks & Komponen Harga/Checkout:** `src/hooks/useSubscriptionTiers.ts`, `src/components/billing/PricingTierCard.tsx`, `src/components/checkout/CheckoutOrderReview.tsx`, `src/components/checkout/CheckoutInvoiceDetail.tsx`, `src/components/checkout/CheckoutPaymentInstructionsBox.tsx`.
4. **Halaman Ramping (`≤ 300` baris):** `src/pages/app/AppPricingPage.tsx`, `src/pages/app/PricingPage.tsx`, `src/pages/app/CheckoutPage.tsx`, `src/pages/app/PaymentSuccessPage.tsx`.
5. **Dokumentasi & Laporan:** `CHANGELOG.md`, `docs/reports/2026-12-13-phase5a-pricing-checkout-payment.md`.

## Di luar cakupan
- Tidak menyentuh `ProfilePage`, `ProfileSkinPage`, `ProfileBillingPage`, `NotificationsPage`, `TransactionHistoryPage`, `CoinHistoryPage`, `PrivacyCenterPage`, `AppFaqPage`, atau `Edge Functions`.

## Kriteria selesai
- Semua berkas `.ts`/`.tsx` yang disentuh/dibuat berada di batas ketat `≤ 300` baris (`wc -l`).
- `npm run lint` `0 errors` (`<= 10 warnings`, `0` warning di berkas Batch 5A).
- `npm run build` (`tsc -b && vite build`) exit `0` tanpa `vite.config.d.ts`.
- Bebas `DEFAULT_TIERS` hardcoded, `INV-PRO`, `api.qrserver.com`, secret key UI, `merchant_ref?.includes('GLOW')`, `/pricing`, emoji `👑`, inline `style={{}}`, hex hardcoded, Invarian 19/23 terlarang, serta kelas CSS mati.

## Disetujui user
ya (User menjawab "setuju" untuk commit dokumen Audit Fase 5 & eksekusi Batch 5A)
