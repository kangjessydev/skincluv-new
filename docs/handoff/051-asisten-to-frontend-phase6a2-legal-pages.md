# Handoff: role-asisten → role-frontend (Fase 6 Batch 6A-2: Halaman Legal Modular & Kepatuhan Invarian 19/20/22/23)

- **Dari:** role-asisten   **Untuk:** role-frontend (eksekusi Fase 6 Batch 6A-2)
- **Tanggal:** 2026-12-13
- **Status:** done  <!-- open → accepted → done | rejected -->
- **Baseline Commit:** `0340f76` (`fix(public): phase 6 audit & batch 6a-1 public shell, modular landing & non-legal pages`)
- **Laporan Audit Acuan:** [`docs/reports/2026-12-13-phase6-admin-public-audit.md`](../reports/2026-12-13-phase6-admin-public-audit.md)
- **Diselesaikan di:** [`docs/reports/2026-12-13-phase6a2-legal-pages.md`](../reports/2026-12-13-phase6a2-legal-pages.md)

## Cakupan & Temuan Target
Menutup `[PUB-01]`, `[PUB-06]`, `[PUB-07]`, serta seluruh sisa cakupan legal `[PUB-08]`, `[PUB-09]`, `[PUB-11]`, `[PUB-12]`, `[PUB-13]`, dan `[PUB-16]` — sekaligus menuntaskan **`16/16` temuan Halaman Publik** dari Audit Fase 6.

## Diff Allowlist Batch 6A-2
1. **CSS & Shared Legal Shell (`<= 300` baris):**
   - `src/styles/cluv/layout.css` (5 kelas token dokumen tanpa `#hex`)
   - `src/hooks/useDocumentScrollSpy.ts`
   - `src/components/legal/LegalDocumentShell.tsx`
2. **Modul Klausul TSX Statis (Invarian 22 zero-runtime-parser, `<= 300` baris):**
   - `src/components/legal/privacyPolicyClauses.tsx`
   - `src/components/legal/medicalDisclaimerClauses.tsx`
   - `src/components/legal/refundPolicyClauses.tsx`
   - `src/components/legal/termsClauses.tsx`
3. **4 Halaman Legal Tipis (`<= 300` baris):**
   - `src/pages/public/PrivacyPolicyPage.tsx`
   - `src/pages/public/MedicalDisclaimerPage.tsx`
   - `src/pages/public/RefundPolicyPage.tsx`
   - `src/pages/public/TermsPage.tsx`
4. **Dokumentasi:**
   - `CHANGELOG.md`
   - `docs/handoff/051-asisten-to-frontend-phase6a2-legal-pages.md`
   - `docs/reports/2026-12-13-phase6a2-legal-pages.md`

## Kriteria Selesai
- Seluruh `10` berkas `.ts`/`.tsx` Batch 6A-2 berukuran **`<= 300` baris** (`wc -l`) dan mempertahankan **Invarian 22** (TSX statis murni).
- `npm run lint` (`oxlint`) **`0 errors, 0 warnings`** & `npm run build` exit `0` tanpa `vite.config.d.ts`.
- Bebas `Vertex`, `OpenRouter`, `hasil klinis`, `memori klinis`, `skincare dermatologi`, `Cek Ingredient`, `Paket Langganan`, `pengaturan chatbot`, tautan `WhatsApp Layanan`/`WhatsApp Customer`/`WhatsApp Dukungan`, literal `(*...*)`/`*...*`, `: any`/`as any`, inline `style={{}}`, serta `#hex` baru.

## Disetujui user
ya (User menjawab "setuju" untuk commit Audit + Batch 6A-1 dan mengerjakan Batch 6A-2)
