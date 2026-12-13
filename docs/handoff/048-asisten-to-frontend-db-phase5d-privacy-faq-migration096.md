# Handoff: role-asisten → role-frontend & role-database (Fase 5 Batch 5D: UU PDP Privacy Center, App FAQ Dinamis & Migration 096)

- **Dari:** role-asisten   **Untuk:** role-frontend & role-database (moderator eksekusi Fase 5 Batch 5D)
- **Tanggal:** 2026-12-13
- **Status:** done  <!-- open → accepted → done | rejected -->
- **Diselesaikan di:** [`docs/reports/2026-12-13-phase5d-privacy-faq-migration096.md`](../reports/2026-12-13-phase5d-privacy-faq-migration096.md)
- **Prioritas:** tinggi (P0/P1: Link 404 `/profile/privacy`, bypass konfirmasi email kosong, trap `signOut()` pasca-hapus akun, Invarian 4 Memory Consent & ekspor parsial, harga/kuota FAQ palsu vs DB, chip `'glow vs pro'` 0 hasil, `/chatbot?initial=`, duplikasi kebijakan basi Vertex/OpenRouter, Invarian 19/23, kelas CSS mati, `10` inline styles, `5` sisa warning `oxlint`, & pemecahan file `> 300` baris)

## Masalah / kebutuhan
Menutup temuan `[ACC-09]`, `[ACC-16]`, serta menutup penuh sisa `[ACC-05]`, `[ACC-10]`, `[ACC-17]`, `[ACC-18]`, `[ACC-19]`, dan `[ACC-20]` untuk **Fase 5 (20/20 temuan tuntas)** dari [`docs/reports/2026-12-12-phase5-profile-billing-privacy-faq-audit.md`](../reports/2026-12-12-phase5-profile-billing-privacy-faq-audit.md).

## Bukti
- `src/pages/app/PrivacyCenterPage.tsx:5-7, 34-130, 359-604, 620-697`
- `src/pages/app/AppFaqPage.tsx:6, 76-87, 105-108, 122, 135, 152-181, 190-209, 226-245, 290, 321, 523-575, 619-680`
- `supabase/migrations/20240001000079_dual_track_account_deletion_and_privacy_center.sql:40-134`

## Tindakan yang disarankan (Diff Allowlist Batch 5D)
1. **Migrasi Database (UU PDP Hardening):** `supabase/migrations/20240001000096_phase5d_uupdp_privacy_hardening.sql`.
2. **CSS Cluv Minimal:** `src/styles/cluv/components/cards.css`.
3. **Privacy Center (`≤ 300` baris):** `src/lib/privacyActions.ts`, `src/components/privacy/PrivacyActionCards.tsx`, `src/components/privacy/PrivacyConfirmSheets.tsx`, `src/components/privacy/PrivacySummarySheet.tsx`, `src/pages/app/PrivacyCenterPage.tsx`.
4. **App FAQ Dinamis (`≤ 300` baris):** `src/hooks/useFaqPricingContext.ts`, `src/components/faq/appFaqData.tsx`, `src/components/faq/FaqCard.tsx`, `src/components/faq/FaqFilterBar.tsx`, `src/pages/app/AppFaqPage.tsx`.
5. **Dokumentasi & Laporan:** `CHANGELOG.md`, `docs/handoff/048-asisten-to-frontend-db-phase5d-privacy-faq-migration096.md`, `docs/reports/2026-12-13-phase5d-privacy-faq-migration096.md`.

## Di luar cakupan
- Tidak menyentuh `PrivacyPolicyPage.tsx`, `ChatbotPage.tsx`, `Edge Functions`, atau berkas Batch 5A–5C.

## Kriteria selesai
- Semua `10` berkas `.ts`/`.tsx` yang disentuh/dibuat berada di batas ketat `≤ 300` baris (`wc -l`).
- `npm run lint` (`oxlint`) **`0 errors, 0 warnings`** di seluruh repository.
- `npm run build` (`tsc -b && vite build`) exit `0` tanpa `vite.config.d.ts`.
- Bebas `/profile/privacy`, `?initial=`, `Vertex`, `OpenRouter`, `cluv-pl-4`, `cluv-pt-3`, `cluv-pt-1`, `cluv-py-1`, `is-md`, `as any`, inline `style={{}}`, hex hardcoded baru, dan diksi terlarang Invarian 19/23.

## Disetujui user
ya (User menjawab "setuju" untuk commit Batch 5C & eksekusi Batch 5D)
