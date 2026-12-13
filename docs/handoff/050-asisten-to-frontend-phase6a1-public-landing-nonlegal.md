# Handoff: role-asisten → role-frontend (Fase 6 Batch 6A-1: Shell Publik, Landing Page Modular & Halaman Non-Legal)

- **Dari:** role-asisten   **Untuk:** role-frontend (eksekusi Fase 6 Batch 6A-1)
- **Tanggal:** 2026-12-13
- **Status:** done  <!-- open → accepted → done | rejected -->
- **Baseline Commit:** `1273550` (`fix(privacy-faq): phase 5 batch 5d uu pdp privacy center, dynamic faq & migration 096`)
- **Laporan Audit Acuan:** [`docs/reports/2026-12-13-phase6-admin-public-audit.md`](../reports/2026-12-13-phase6-admin-public-audit.md)
- **Diselesaikan di:** [`docs/reports/2026-12-13-phase6a1-public-landing-nonlegal.md`](../reports/2026-12-13-phase6a1-public-landing-nonlegal.md)

## Cakupan & Temuan Target
Menutup `[PUB-02]`, `[PUB-03]`, `[PUB-04]`, `[PUB-05]`, `[PUB-10]`, `[PUB-12]`, `[PUB-14]`, `[PUB-15]`, serta cakupan non-legal dari `[PUB-08]`, `[PUB-09]`, `[PUB-11]`, `[PUB-13]`, dan `[PUB-16]`. Halaman legal (`PrivacyPolicyPage`, `MedicalDisclaimerPage`, `RefundPolicyPage`, `TermsPage`) dikerjakan pada **Batch 6A-2**.

## Diff Allowlist Batch 6A-1
1. **Hook & CSS Fondasi:**
   - `src/hooks/useScrollReveal.ts`
   - `src/styles/cluv/animations.css`
   - `src/styles/landing.css`
   - Penghapusan CSS mati tak terimpor: `src/styles/public-pages.css`, `src/styles/legal-docs.css`
2. **Layout & Halaman Publik Non-Legal (`<= 300` baris):**
   - `src/components/layout/PublicLayout.tsx`
   - `src/pages/public/NotFoundPage.tsx`
   - `src/pages/public/AboutPage.tsx`
   - `src/pages/public/ContactPage.tsx`
   - `src/pages/public/DownloadPage.tsx`
   - `src/pages/public/FaqPage.tsx`
3. **Pemecahan Modular Landing Page (`<= 300` baris per berkas):**
   - `src/components/landing/landingData.ts`
   - `src/components/landing/LandingHeroSection.tsx`
   - `src/components/landing/LandingStoryChapters.tsx`
   - `src/components/landing/LandingTrustAndFaqSection.tsx`
   - `src/pages/LandingPage.tsx`
4. **Dokumentasi:**
   - `CHANGELOG.md`
   - `docs/handoff/050-asisten-to-frontend-phase6a1-public-landing-nonlegal.md`
   - `docs/reports/2026-12-13-phase6a1-public-landing-nonlegal.md`

## Kriteria Selesai
- Seluruh `12` berkas `.ts`/`.tsx` Batch 6A-1 berukuran **`<= 300` baris** (`wc -l`).
- `0` warning & `0` error pada `npm run lint` (`oxlint`), exit `0` pada `npm run build` (`tsc -b && vite build`) tanpa `vite.config.d.ts`.
- `0` inline `style={{}}`, `0` `#hex` baru di TSX/CSS, `0` `: any`/`as any`, `0` tautan dummy `6281234567890` / URL APK hardcoded produksi / harga hardcoded FAQ, `0` klaim PerBPOM `"Aman & Cocok"`, `0` emoji mentah (`☁️`, `✨`, `🌸`, `🌿`), `0` literal `(*...*)`, serta bug route-change drawer & `useScrollReveal` tertutup.

## Disetujui user
ya (User menjawab "setuju" untuk mulai eksekusi Batch 6A — dipecah aman menjadi Batch 6A-1 & Batch 6A-2)
