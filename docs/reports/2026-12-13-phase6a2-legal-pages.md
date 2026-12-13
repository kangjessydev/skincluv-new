# Laporan Implementasi Fase 6 Batch 6A-2: Halaman Legal Modular & Kepatuhan Invarian 19/20/22/23

- **Tanggal:** 2026-12-13
- **Peran Pelaksana:** `role-asisten` / `role-frontend` (Mode **Brownfield / Stabilisasi**)
- **Handoff Acuan:** [`docs/handoff/051-asisten-to-frontend-phase6a2-legal-pages.md`](../handoff/051-asisten-to-frontend-phase6a2-legal-pages.md) *(Status: `done`)*
- **Baseline Commit:** `0340f76` (`fix(public): phase 6 audit & batch 6a-1 public shell, modular landing & non-legal pages`)
- **Laporan Audit Induk:** [`docs/reports/2026-12-13-phase6-admin-public-audit.md`](./2026-12-13-phase6-admin-public-audit.md)

---

## 1. Ringkasan Eksekutif

Batch 6A-2 menuntaskan seluruh sisa temuan **Halaman Publik (`16/16` temuan `[PUB-01]`–`[PUB-16]` selesai)** melalui penutupan `[PUB-01]`, `[PUB-06]`, `[PUB-07]`, serta cakupan legal dari `[PUB-08]`, `[PUB-09]`, `[PUB-11]`, `[PUB-12]`, `[PUB-13]`, dan `[PUB-16]`.

Keempat halaman legal ([`PrivacyPolicyPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/public/PrivacyPolicyPage.tsx) `413 → 78`, [`MedicalDisclaimerPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/public/MedicalDisclaimerPage.tsx) `380 → 40`, [`RefundPolicyPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/public/RefundPolicyPage.tsx) `365 → 50`, dan [`TermsPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/public/TermsPage.tsx) `364 → 46` baris) kini berbagi [`useDocumentScrollSpy.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useDocumentScrollSpy.ts) & [`LegalDocumentShell.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/legal/LegalDocumentShell.tsx) dengan **`4` modul klausul TSX statis kompilasi (Invarian 22)** berukuran **`40–265` baris (`<= 300`)**, `0` warning/error `oxlint`, dan bundel pre-cache lebih ramping.

---

## 2. Ringkasan Perbaikan per Area

### A. Fondasi Bersama Halaman Legal & CSS Token (`layout.css`)
1. **[`src/styles/cluv/layout.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/layout.css) (`CSS_HEX_CLEAN`):**
   - Menambahkan `.cluv-doc-container`, `.cluv-doc-header`, `.cluv-doc-toc-heading`, `.cluv-doc-list`, dan `.cluv-doc-olist` untuk menghilangkan seluruh `79` inline `style={{}}` di keempat halaman legal tanpa satu pun `#hex` baru.
2. **[`src/hooks/useDocumentScrollSpy.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useDocumentScrollSpy.ts) (`80` baris — `[PUB-16]`):**
   - Mengganti 4 salinan scroll-spy terpisah dengan satu hook ber-cleanup timer `clickTimerRef` saat unmount dan sebelum penjadwalan ulang `scrollTo`.
3. **[`src/components/legal/LegalDocumentShell.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/legal/LegalDocumentShell.tsx) (`265` baris — `[PUB-11]`, `[PUB-12]`):**
   - Menghilangkan `.cluv-reveal` di header dokumen above-the-fold, menyematkan `<nav aria-label>` & `aria-current="location"`, menambah `aria-expanded` & `aria-controls="legal-toc-drawer"` pada FAB mobile, serta melengkapi drawer slide-over dengan `role="dialog"`, `aria-modal="true"`, kunci `Escape`, dan lock scroll body.

### B. Sinkronisasi Kebijakan Privasi & Penyangkalan / Transaksi (`[PUB-01]`, `[PUB-06]`–`[PUB-09]`)
1. **[`privacyPolicyClauses.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/legal/privacyPolicyClauses.tsx) (`203` baris) & [`PrivacyPolicyPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/public/PrivacyPolicyPage.tsx) (`78` baris):**
   - **`[PUB-01]`:** Menghapus klaim `Google Cloud Vertex / Gemini & OpenRouter` dan perjanjian non-training enterprise; menyinkronkan pihak ketiga dengan **Google Gemini API (`Google LLC`)**, **Tripay**, dan **Tavily Search** (`Migration 088`).
   - **`[PUB-06]` & `[PUB-08]`:** Menghilangkan `"hasil klinis"` → `"hasil analisis kulit"`, `"dermatologi"` → `"perawatan kulit"`, `"memori klinis"` → `"memori preferensi kulit"`, `"pengaturan chatbot"` → `"Skinsistant AI atau Pusat Privasi"`, dan `"WhatsApp Dukungan"` → `"Kanal Dukungan Resmi"`.
   - **`[PUB-07]`:** Menyelaraskan teks dengan pemrosesan foto terenkripsi seketika (hash SHA-256 tanpa URL permanen), kontrol RLS ketat, pembersihan Storage API (jika ada aset `face-images`), dan penghapusan Dual-Track `tripay_invoices.user_id = NULL` (`Migration 096`).
2. **[`medicalDisclaimerClauses.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/legal/medicalDisclaimerClauses.tsx) (`172` baris) & [`MedicalDisclaimerPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/public/MedicalDisclaimerPage.tsx) (`40` baris):**
   - Mempertahankan negasi wajib UU Kesehatan No. 17/2023, Permenkes No. 20/2019, PerBPOM No. 3/2022, dan ambang MCID 5 poin sambil membersihkan 9 literal `*...*` / `(*...*)` menjadi `<em>...</em>` dan menghapus seluruh inline style.
3. **[`refundPolicyClauses.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/legal/refundPolicyClauses.tsx) (`204` baris) & [`RefundPolicyPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/public/RefundPolicyPage.tsx) (`50` baris):**
   - Membersihkan 12 literal `(*...*)`, menyelaraskan `"Cek Ingredient"` → `"Analisis Komposisi"`, `"Paket"` → `"Paket Akses"`, dan mengganti ajakan WhatsApp CS ke Layanan Pelanggan Resmi via `/contact`.
4. **[`termsClauses.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/legal/termsClauses.tsx) (`201` baris) & [`TermsPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/public/TermsPage.tsx) (`46` baris):**
   - Mengganti `"Cek Ingredient"` → `"Analisis Komposisi"`, `"Paket Langganan"` → `"Paket Akses"`, membersihkan 7 literal `*...*` / `(*...*)`, serta mengganti `style={{ textDecoration: 'underline' }}` dengan `.cluv-link.is-underline`.

---

## 3. Inventaris Ukuran Berkas Pasca-Perbaikan (`wc -l`)

| Berkas | Baris (`wc -l`) | Batas `<= 300` |
| :--- | :---: | :---: |
| [`src/hooks/useDocumentScrollSpy.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useDocumentScrollSpy.ts) | `80` | Lulus *(baru)* |
| [`src/components/legal/LegalDocumentShell.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/legal/LegalDocumentShell.tsx) | `265` | Lulus *(baru)* |
| [`src/components/legal/privacyPolicyClauses.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/legal/privacyPolicyClauses.tsx) | `203` | Lulus *(baru)* |
| [`src/components/legal/medicalDisclaimerClauses.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/legal/medicalDisclaimerClauses.tsx) | `172` | Lulus *(baru)* |
| [`src/components/legal/refundPolicyClauses.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/legal/refundPolicyClauses.tsx) | `204` | Lulus *(baru)* |
| [`src/components/legal/termsClauses.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/legal/termsClauses.tsx) | `201` | Lulus *(baru)* |
| [`src/pages/public/PrivacyPolicyPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/public/PrivacyPolicyPage.tsx) | `78` | Lulus *(turun dari `413`)* |
| [`src/pages/public/MedicalDisclaimerPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/public/MedicalDisclaimerPage.tsx) | `40` | Lulus *(turun dari `380`)* |
| [`src/pages/public/RefundPolicyPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/public/RefundPolicyPage.tsx) | `50` | Lulus *(turun dari `365`)* |
| [`src/pages/public/TermsPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/public/TermsPage.tsx) | `46` | Lulus *(turun dari `364`)* |
| **Total `10` berkas `.ts`/`.tsx`** | **`1339`** | **10/10 Lulus (`40–265` baris)** |

---

## 4. Bukti Verifikasi Perintah (Pasca-Suntingan Akhir `task-2431`)

1. **Linter (`npm run lint` / `oxlint`):**
   - `Found 0 warnings and 0 errors.` (`Finished in 177ms on 228 files with 104 rules using 2 threads.`)
2. **Typecheck & Build Produksi (`npm run build && test ! -f vite.config.d.ts && echo NO_DECLARATION_ARTIFACT_OK`):**
   - Exit code `0`, `✓ 2062 modules transformed.`, `✓ built in 2.28s`, `PWA v1.3.0`, `precache 105 entries (2843.89 KiB)`, dan `NO_DECLARATION_ARTIFACT_OK`.
   - Chunk teramati: `LegalDocumentShell-DqGYiWXh.js` (`6.19 kB │ gzip: 1.94 kB`), `TermsPage-Bu-sDiro.js` (`9.52 kB │ gzip: 3.42 kB`), `MedicalDisclaimerPage-Cfizk8TR.js` (`9.66 kB │ gzip: 3.62 kB`), `RefundPolicyPage-DUi7QcIC.js` (`10.24 kB │ gzip: 3.51 kB`), `PrivacyPolicyPage-C1g4mdpR.js` (`11.75 kB │ gzip: 3.98 kB`).
3. **Guardrail Statis & CSS:**
   - `grep -En` pada seluruh `10` berkas `.ts`/`.tsx` mengembalikan `BATCH6A2_GUARDRAILS_CLEAN`.
   - `git diff -- src/styles/` mengembalikan `CSS_HEX_CLEAN`.

---

## 5. Batas Verifikasi Jujur (*Epistemic Honesty*)

1. Interaksi visual di browser (scroll-spy per klausul, keyboard `Escape` pada mobile TOC drawer, collapse/expand alert darurat pada viewport `<= 640px`, dan cetakan layar legal) **belum dijalankan secara live** karena lingkungan lokal hanya melakukan verifikasi statis + build compiler.
2. Seluruh `17` halaman Portal Admin belum disentuh pada batch ini (dimulai pada **Batch 6B**).
