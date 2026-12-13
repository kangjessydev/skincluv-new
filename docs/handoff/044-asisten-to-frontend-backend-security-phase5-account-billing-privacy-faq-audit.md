# Handoff: role-asisten → role-frontend, role-backend & role-security (Fase 5 — Audit Read-Only Halaman Profil, Paket/Checkout, Riwayat Transaksi/Credits, Privacy Center, Notifikasi & FAQ)

- **Dari:** role-asisten
- **Untuk:** role-frontend, role-backend, role-security
- **Tanggal:** 2026-12-12
- **Status:** done  <!-- open → accepted → done | rejected -->
- **Diselesaikan di:** [`docs/reports/2026-12-12-phase5-profile-billing-privacy-faq-audit.md`](../reports/2026-12-12-phase5-profile-billing-privacy-faq-audit.md)
- **Prioritas:** tinggi
- **Mode:** Audit-Only (Read-Only, `0` perubahan kode aplikasi di `src/` dan `supabase/`)
- **Baseline Commit:** `f7ddf3b` (`feat(scan-history): phase 4b batch 4b-4 is_repeat filter, zero-score fix & modular split`)

## Masalah / kebutuhan
Melakukan audit komprehensif berbasis baca-saja (*Read-Only*) atas seluruh 12 halaman tersisa di `src/pages/app/` & `src/pages/profile/` (`5.393` baris) beserta 3 modul pendamping inti (`523` baris, total **`5.916` baris kode**) guna mengidentifikasi celah keamanan pembayaran Tripay, kepatuhan **UU PDP No. 27/2022**, **PerBPOM No. 3/2022**, seluruh invarian (`Invarian 4, 13, 15, 18, 19, 20, 22, 23`), aksesibilitas WCAG, kebersihan CSS Cluv, serta peta pemecahan 10 berkas berukuran `> 300` baris (`304–758` baris → `≤ 300` baris/berkas).

## Daftar Berkas Diperiksa (Read-Only)
1. **Paket, Checkout & Pembayaran:** [`src/pages/app/AppPricingPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/AppPricingPage.tsx), [`src/pages/app/PricingPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/PricingPage.tsx), [`src/pages/app/CheckoutPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/CheckoutPage.tsx), [`src/pages/app/PaymentSuccessPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/PaymentSuccessPage.tsx), [`src/utils/subscriptionHelpers.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/subscriptionHelpers.ts).
2. **Profil, Kulit, Billing & Notifikasi:** [`src/pages/app/ProfilePage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/ProfilePage.tsx), [`src/pages/profile/ProfileSkinPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/profile/ProfileSkinPage.tsx), [`src/pages/profile/ProfileBillingPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/profile/ProfileBillingPage.tsx), [`src/pages/app/NotificationsPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/NotificationsPage.tsx), [`src/hooks/useNotifications.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useNotifications.ts), [`src/hooks/notificationBuilders.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/notificationBuilders.ts).
3. **Riwayat Transaksi, AI Credits, Privasi & FAQ:** [`src/pages/app/TransactionHistoryPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/TransactionHistoryPage.tsx), [`src/pages/app/CoinHistoryPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/CoinHistoryPage.tsx), [`src/pages/app/PrivacyCenterPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/PrivacyCenterPage.tsx), [`src/pages/app/AppFaqPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/AppFaqPage.tsx).
4. **Pemeriksaan Silang (*Cross-Check*):** `supabase/functions/tripay-{invoice,check-status,webhook}/index.ts`, `supabase/functions/invoke-ai/{index,billing}.ts`, `src/types/database*.ts`, `src/store/authStore.ts`, `src/hooks/useAuthInit.ts`, `src/lib/{chatAttachmentCache,chatbotPersistence,faceScanPersistence}.ts`, `src/components/{layout/appLayoutNav,layout/AppLayout,missions/MissionTaskCard,ui/BottomSheet}.tsx`, `src/App.tsx`, `src/styles/cluv/**`, serta `supabase/migrations/001,003,004,017,022,024,034,051,053,062,063,077,078,079,083,087,093,094`.

## Di luar cakupan
- Dilarang mengubah satu baris kode pun di `src/` atau `supabase/` selama sesi audit Read-Only ini berlangsung.

## Kriteria selesai
- Laporan audit lengkap tersimpan di `docs/reports/2026-12-12-phase5-profile-billing-privacy-faq-audit.md` dengan bukti eksak `file:baris`, pemisahan P0/P1/P2, verifikasi bersih, peta pemecahan modular (`≤ 300` baris/berkas), serta rencana eksekusi 4 batch (`5A`–`5D`).
- `git diff --name-only` kosong dan `git status --short` hanya memuat 2 dokumen audit Fase 5.

## Disetujui user
ya (User menjawab "setuju" atas rekomendasi commit Batch 4B-4 dan audit Read-Only Fase 5)
