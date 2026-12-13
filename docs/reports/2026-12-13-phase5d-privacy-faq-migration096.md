# Laporan Implementasi Fase 5 Batch 5D: Pusat Privasi UU PDP, App FAQ Dinamis & Migration 096

- **Tanggal:** 2026-12-13
- **Peran Pelaksana:** `role-asisten` / `role-frontend` & `role-database` (Mode **Brownfield / Stabilisasi**)
- **Handoff Acuan:** [`docs/handoff/048-asisten-to-frontend-db-phase5d-privacy-faq-migration096.md`](../handoff/048-asisten-to-frontend-db-phase5d-privacy-faq-migration096.md) *(Status: `done`)*
- **Baseline Commit:** `883feb7` (`fix(ledger): phase 5 batch 5c transaction history & coin credit ledger`)
- **Laporan Audit Induk:** [`docs/reports/2026-12-12-phase5-profile-billing-privacy-faq-audit.md`](./2026-12-12-phase5-profile-billing-privacy-faq-audit.md)

---

## 1. Ringkasan Eksekutif

Batch 5D menuntaskan penutupan seluruh temuan **Fase 5 (`20/20` temuan `[ACC-01]`–`[ACC-20]` selesai)** melalui perbaikan alur kendali privasi UU PDP No. 27/2022 (`[ACC-09]`), pembaruan App FAQ agar terhubung ke harga & kuota DB serta pencarian/navigasi yang benar (`[ACC-16]`), serta penyelesaian cakupan akhir `[ACC-05]`, `[ACC-10]`, dan `[ACC-17]`–`[ACC-20]`.

Pemecahan modular menyusutkan [`PrivacyCenterPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/PrivacyCenterPage.tsx) dari **`711` → `247` baris** dan [`AppFaqPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/AppFaqPage.tsx) dari **`758` → `171` baris** menjadi **`10` berkas `.ts`/`.tsx` di batas `77–276` baris (`<= 300`)**, menambahkan [`Migration 096`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000096_phase5d_uupdp_privacy_hardening.sql) beserta 4 primitif token CSS Cluv di [`cards.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/components/cards.css), sekaligus membasmi **5 sisa warning `oxlint`** sehingga seluruh repository kini mencapai **`0 errors, 0 warnings`** pada `218` berkas.

---

## 2. Ringkasan Perbaikan per Area

### A. Migrasi Database & Primitif CSS Cluv
1. **[`supabase/migrations/20240001000096_phase5d_uupdp_privacy_hardening.sql`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000096_phase5d_uupdp_privacy_hardening.sql) (`116` baris — `[ACC-09]`):**
   - Menambahkan `pg_temp` pada `SET search_path = public, auth, pg_temp` untuk kedua RPC (`delete_user_face_scans_only` & `delete_user_account`) guna menutup celah pencarian objek sementara.
   - Memperluas `delete_user_face_scans_only(p_user_id)` agar turut menghapus baris `public.skin_profiles` milik pengguna dan mengembalikan ringkasan jumlah yang terhapus.
   - Memperluas `delete_user_account(p_user_id, p_confirmation)` agar membersihkan eksplisit `ai_feedback` dan `skin_profiles`, tetap melepaskan `tripay_invoices.user_id = NULL` secara Dual-Track (Invarian 20), tidak melakukan `DELETE FROM storage.objects` langsung di SQL (terproteksi trigger `storage.protect_delete()`), serta mempertahankan `REVOKE EXECUTE ... FROM PUBLIC, anon` dan `GRANT EXECUTE ... TO authenticated, service_role`.
2. **[`src/styles/cluv/components/cards.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/components/cards.css) (`CSS_HEX_CLEAN`):**
   - Menambahkan 4 aturan token-only untuk FAQ (`.cluv-faq-chip-rail`, `.cluv-faq-chip-item`, `.cluv-faq-toggle-btn` beserta `:focus-visible`, dan `.cluv-faq-chevron.is-open`).

### B. Pusat Kendali Privasi UU PDP (`PrivacyCenterPage` — `[ACC-09]`, `[ACC-17]`–`[ACC-20]`)
- **[`src/lib/privacyActions.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/lib/privacyActions.ts) (`219` baris):**
  - Menambahkan `getDeleteConfirmationTarget` untuk mencegah bypass hapus akun pada user tanpa email (`"" === ""` fallback ke frase wajib `"HAPUS AKUN"`).
  - Menambahkan `exportUserPrivacyArchive` dengan `Promise.allSettled` lintas 6 tabel (`face_scans`, `ingredient_scans`, `chat_sessions`, `user_clinical_memories`, `coin_transactions`, `tripay_invoices` via `PUBLIC_INVOICE_SELECT`), pembersihan `raw_ai_response: null`, `Blob` + `URL.createObjectURL`, dan pelaporan `partialWarnings`.
  - Menambahkan `toggleAiMemoryConsent` (Invarian 4 via `wipeAllMemoriesAndSummaries` + `updateMemoryConsentDb`), `deleteFaceScansOnly` (pembersihan Storage API `face-images` + RPC + `invalidateFaceScanCache`), `deleteIngredientScansOnly` (delete + `clearAllChatAttachmentCaches`), dan `permanentlyDeleteAccount` (`isRpcSuccess` guard, pembersihan Storage API & artefak klien sebelum membungkus `supabase.auth.signOut()` dalam `try/catch` terpisah agar `401` pasca-hapus `auth.users` tidak menghentikan `reset()` & redirect `'/'`).
- **[`src/components/privacy/PrivacyActionCards.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/privacy/PrivacyActionCards.tsx) (`241` baris)**, **[`src/components/privacy/PrivacyConfirmSheets.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/privacy/PrivacyConfirmSheets.tsx) (`211` baris)**, **[`src/components/privacy/PrivacySummarySheet.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/privacy/PrivacySummarySheet.tsx) (`77` baris)**, & **[`src/pages/app/PrivacyCenterPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/PrivacyCenterPage.tsx) (`711` → `247` baris):**
  - Menghadirkan kontrol mobile & desktop DRY dengan label kanonikal (`AI Credits`, `Skinsistant AI`), menambahkan tombol **`"Batal"`** pada 3 sheet konfirmasi destruktif tanpa inline style statis/kelas CSS mati, mengganti 245 baris kebijakan duplikat Vertex/OpenRouter usang dengan ringkasan Google Gemini (Migration 088) + tautan `/privacy`, mereset `setActiveSkinProfile(null)` saat data wajah dihapus, dan menghapus warning `oxlint` (`useEffect`, `Link`, `CheckCircle2`).

### C. Bantuan & FAQ Dinamis (`AppFaqPage` — `[ACC-05]`, `[ACC-10]`, `[ACC-16]`, `[ACC-17]`–`[ACC-20]`)
- **[`src/hooks/useFaqPricingContext.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useFaqPricingContext.ts) (`117` baris):**
  - Memuat tarif aktual paket berbayar dari `useSubscriptionTiers({ paidOnly: true })`, biaya fitur dari `ai_features`, serta limit kuota bulanan `universal_ai` dari `quota_configs` tanpa nominal/kuota hardcoded.
- **[`src/components/faq/appFaqData.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/faq/appFaqData.tsx) (`276` baris):**
  - Membetulkan tautan `/profile/privacy` → `/privacy-center`, memperbaiki pencarian `'glow vs pro'` lewat `matchesFaqSearch` (pemecahan token sambil mengabaikan penghubung `'vs'`), menyelaraskan penjelasan Universal AI (`1` Kuota Universal per permintaan AI untuk `face_analysis`, `ingredient_scan`, maupun `chatbot`), mengganti kelas mati `.cluv-pl-4` → `.cluv-list-bullet`, menghilangkan asterisk Markdown literal, serta membersihkan diksi Invarian 19/23.
- **[`src/components/faq/FaqCard.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/faq/FaqCard.tsx) (`78` baris)**, **[`src/components/faq/FaqFilterBar.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/faq/FaqFilterBar.tsx) (`227` baris)**, & **[`src/pages/app/AppFaqPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/AppFaqPage.tsx) (`758` → `171` baris):**
  - Memisahkan tombol interaktif `.cluv-faq-toggle-btn` (`aria-expanded`, `aria-controls`) dari area isi jawaban agar teks & link dapat diseleksi/diklik tanpa merampas klik, mengarahkan empty state `/chatbot?initial=` → `/chatbot?q=`, mengganti kelas mati (`.is-md`, `.cluv-pt-3`) dan inline styles dengan kelas Cluv (`.cluv-faq-chip-rail`, `.cluv-faq-chevron.is-open`, `.cluv-tabular-nums`), dan menghapus warning `oxlint` (`useRef`, `useEffect`).

---

## 3. Inventaris Ukuran Berkas Pasca-Perbaikan (`wc -l`)

Seluruh `10` berkas `.ts`/`.tsx` Batch 5D memenuhi batas ketat **`<= 300` baris**:

| Berkas | Baris (`wc -l`) | Batas `<= 300` |
| :--- | :---: | :---: |
| [`src/lib/privacyActions.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/lib/privacyActions.ts) | `219` | Lulus *(baru)* |
| [`src/components/privacy/PrivacyActionCards.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/privacy/PrivacyActionCards.tsx) | `241` | Lulus *(baru)* |
| [`src/components/privacy/PrivacyConfirmSheets.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/privacy/PrivacyConfirmSheets.tsx) | `211` | Lulus *(baru)* |
| [`src/components/privacy/PrivacySummarySheet.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/privacy/PrivacySummarySheet.tsx) | `77` | Lulus *(baru)* |
| [`src/pages/app/PrivacyCenterPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/PrivacyCenterPage.tsx) | `247` | Lulus *(turun dari `711`)* |
| [`src/hooks/useFaqPricingContext.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useFaqPricingContext.ts) | `117` | Lulus *(baru)* |
| [`src/components/faq/appFaqData.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/faq/appFaqData.tsx) | `276` | Lulus *(baru)* |
| [`src/components/faq/FaqCard.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/faq/FaqCard.tsx) | `78` | Lulus *(baru)* |
| [`src/components/faq/FaqFilterBar.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/faq/FaqFilterBar.tsx) | `227` | Lulus *(baru)* |
| [`src/pages/app/AppFaqPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/AppFaqPage.tsx) | `171` | Lulus *(turun dari `758`)* |
| **Total 10 berkas `.ts`/`.tsx`** | **`1864`** | **10/10 Lulus (`77–276` baris)** |

---

## 4. Bukti Verifikasi Perintah (Pasca-Suntingan Akhir `task-2202`)

1. **Linter (`npm run lint` / `oxlint`):**
   - `Found 0 warnings and 0 errors.`
   - `Finished in 85ms on 218 files with 104 rules using 2 threads.`
2. **Typecheck & Build Produksi (`npm run build && test ! -f vite.config.d.ts && echo NO_DECLARATION_ARTIFACT_OK`):**
   - Exit code `0`, `✓ 2052 modules transformed.`, `✓ built in 1.28s`, `PWA v1.3.0`, `precache 103 entries (2860.74 KiB)`, dan `NO_DECLARATION_ARTIFACT_OK`.
   - Chunk teramati: `PrivacyCenterPage-CBnBOXb4.js` (`20.45 kB │ gzip: 6.12 kB`), `AppFaqPage-DTJSS4zc.js` (`23.00 kB │ gzip: 7.24 kB`).
3. **Guardrail Statis & CSS:**
   - `grep -En` pada seluruh `10` berkas `.ts`/`.tsx` Batch 5D mengembalikan `BATCH5D_GUARDRAILS_CLEAN` (`0` kemunculan `/profile/privacy`, `?initial=`, `Vertex`, `OpenRouter`, `cluv-pl-4`, `cluv-pt-3`, `cluv-pt-1`, `cluv-py-1`, `is-md`, `as any`, `style={{`, hex `#`, `dermatologi`, `diagnosis`, `resep`, `tim non-klinis`, `saldo kredit`, `0 Kredit`, `(*double charge*)`, maupun `(*ingredients list*)`).
   - `git diff -- src/styles/cluv/` mengembalikan `CSS_HEX_CLEAN`.

---

## 5. Batas Verifikasi Jujur (*Epistemic Honesty*)

1. Karena tidak tersedianya `.env.local`, CLI `supabase`, dan CLI `deno` secara lokal, **`Migration 096` (`20240001000096_phase5d_uupdp_privacy_hardening.sql`) belum di-push ke PostgreSQL live (`supabase db push`)**.
2. Eksekusi RPC live (`delete_user_face_scans_only`, `delete_user_account`), penghapusan berkas pada bucket Storage `face-images`, kueri arsip JSON ke 6 tabel Supabase, pembacaan `subscription_tiers`/`ai_features`/`quota_configs` live di FAQ, serta uji interaksi keyboard & sentuh pada browser/WebView Capacitor **belum dijalankan secara live**.
