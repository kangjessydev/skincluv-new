# Handoff: role-asisten → role-frontend (Fase 5 Batch 5B: Hardening & Modularisasi Profil, Preferensi Kulit, Billing Info & Notifikasi)

- **Dari:** role-asisten   **Untuk:** role-frontend (moderator eksekusi Fase 5 Batch 5B)
- **Tanggal:** 2026-12-13
- **Status:** done  <!-- open → accepted → done | rejected -->
- **Diselesaikan di:** [`docs/reports/2026-12-13-phase5b-profile-skin-billing-notifications.md`](../reports/2026-12-13-phase5b-profile-skin-billing-notifications.md) (`oxlint`: `8` warnings pre-existing Batch 5C–5D / `0` warnings Batch 5B / `0` errors; `tsc -b && vite build` exit `0`)
- **Prioritas:** tinggi (P0/P1: Zombie Pass & `quota_usage` tanpa `subscription_id`, `ProfileSkinPage` fetch tanpa `is_active = true` & race `23505`, misi `complete_profile` tanpa UI edit `username`/`full_name`, logout tanpa pembersihan cache UU PDP, race badge notifikasi, ghost `daily_checkin` & `?? 80`, Invarian 9/13/19/23, WCAG a11y, kelas CSS mati, & pemecahan file `> 300` baris)

## Masalah / kebutuhan
Menutup temuan `[ACC-07]`, `[ACC-08]`, `[ACC-12]`, `[ACC-14]`, serta `[ACC-10]`, `[ACC-17]`, `[ACC-18]`, `[ACC-19]`, dan `[ACC-20]` untuk cakupan profil, preferensi kulit, billing info, dan notifikasi dari [`docs/reports/2026-12-12-phase5-profile-billing-privacy-faq-audit.md`](../reports/2026-12-12-phase5-profile-billing-privacy-faq-audit.md).

## Bukti
- `src/pages/app/ProfilePage.tsx:11, 32-40, 60-91, 105-137, 171-271, 312, 411, 449`
- `src/pages/profile/ProfileSkinPage.tsx:10, 66-118, 140-189, 213, 234, 294, 309, 338-409`
- `src/pages/profile/ProfileBillingPage.tsx:37-106, 128-175, 192, 218-294`
- `src/pages/app/NotificationsPage.tsx:25-28, 31, 78-89`
- `src/hooks/useNotifications.ts:39-133`
- `src/hooks/notificationBuilders.ts:65-82, 103, 143-198, 227, 250, 268-277`

## Tindakan yang disarankan (Diff Allowlist Batch 5B)
1. **CSS Cluv Minimal:** `src/styles/cluv/utilities.css`, `src/styles/cluv/components/cards.css`.
2. **Helpers & Hooks (`≤ 300` baris):** `src/utils/skinProfileOptions.ts`, `src/hooks/useUniversalQuotaUsage.ts`, `src/hooks/notificationBuilders.ts`, `src/hooks/useNotifications.ts`.
3. **Komponen Profil, Kulit & Billing (`≤ 300` baris):** `src/components/profile/ProfileQuotaMeter.tsx`, `src/components/profile/ProfileAccountEditSheet.tsx`, `src/components/profile/ProfileIdentityCard.tsx`, `src/components/profile/ProfileNavigationHub.tsx`, `src/components/profile/SkinPassportPreview.tsx`, `src/components/profile/SkinPreferenceForm.tsx`, `src/components/profile/BillingPlanCard.tsx`, `src/components/profile/BillingInfoGuides.tsx`.
4. **Halaman Ramping (`≤ 300` baris):** `src/pages/app/ProfilePage.tsx`, `src/pages/profile/ProfileSkinPage.tsx`, `src/pages/profile/ProfileBillingPage.tsx`, `src/pages/app/NotificationsPage.tsx`.
5. **Dokumentasi & Laporan:** `CHANGELOG.md`, `docs/handoff/046-asisten-to-frontend-phase5b-profile-skin-billing-notifications.md`, `docs/reports/2026-12-13-phase5b-profile-skin-billing-notifications.md`.

## Di luar cakupan
- Tidak menyentuh `TransactionHistoryPage`, `CoinHistoryPage`, `PrivacyCenterPage`, `AppFaqPage`, `AppLayout`, `AppTopbar`, atau `Edge Functions`.

## Kriteria selesai
- Semua `16` berkas `.ts`/`.tsx` yang disentuh/dibuat berada di batas ketat `≤ 300` baris (`wc -l`).
- `npm run lint` `0 errors`, `0` warning pada berkas Batch 5B (sisa `≤ 8` warning hanya di berkas Batch 5C–5D).
- `npm run build` (`tsc -b && vite build`) exit `0` tanpa `vite.config.d.ts`.
- Bebas `/pricing`, `animate-spin`, `cluv-empty`, `cluv-py-12`, `cluv-guide-card`, fallback skor `?? 80`, `as any`, duplikasi `WIB_DATE_FORMATTER`, inline `style={{}}` statis, hex hardcoded baru, dan diksi terlarang Invarian 13/19/23.

## Disetujui user
ya (User menjawab "setuju" untuk commit Batch 5A & eksekusi Batch 5B)
