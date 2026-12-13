# Laporan Implementasi Fase 5 Batch 5B: Profil Hub, Preferensi Kulit, Billing Info & Sistem Notifikasi

- **Tanggal:** 2026-12-13
- **Peran Pelaksana:** `role-asisten` / `role-frontend` (Mode **Brownfield / Stabilisasi**)
- **Handoff Acuan:** [`docs/handoff/046-asisten-to-frontend-phase5b-profile-skin-billing-notifications.md`](../handoff/046-asisten-to-frontend-phase5b-profile-skin-billing-notifications.md) *(Status: `done`)*
- **Baseline Commit:** `8dcfaf0` (`fix(billing): phase 5 batch 5a pricing, checkout, payment verification & modular split`)
- **Laporan Audit Induk:** [`docs/reports/2026-12-12-phase5-profile-billing-privacy-faq-audit.md`](./2026-12-12-phase5-profile-billing-privacy-faq-audit.md)

---

## 1. Ringkasan Eksekutif

Batch 5B menyelesaikan perbaikan integritas data keanggotaan, kuota Universal AI, pemulihan alur profil kulit & identitas akun, sinkronisasi notifikasi terpusat, kepatuhan **Invarian 9, 13, 19, dan 23**, aksesibilitas WCAG keyboard, penghapusan kelas CSS mati/inline style statis, serta pemecahan modular `16` berkas `.ts`/`.tsx` ke rentang **`49–295` baris** (`<= 300` baris/berkas).

Status penutupan temuan pada cakupan Batch 5B:
- **Ditutup penuh:** `[ACC-07]`, `[ACC-08]`, `[ACC-12]`, `[ACC-14]`.
- **Ditutup untuk cakupan Batch 5B (sisa lintas-halaman tetap dijadwalkan pada Batch 5C–5D):** `[ACC-10]`, `[ACC-17]`, `[ACC-18]`, `[ACC-19]`, `[ACC-20]` *(oxlint warnings tersisa turun dari `10` ke `8`, seluruhnya pada berkas Batch 5C–5D)*.

---

## 2. Ringkasan Perbaikan per Area

### A. Utilitas Kulit, Kuota Universal AI & Primitif CSS Cluv
1. **[`src/utils/skinProfileOptions.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/skinProfileOptions.ts) (`96` baris — `[ACC-07]`, `[ACC-12]`, `[ACC-14]`):**
   - Menyediakan konstanta kanonikal `VALID_SKIN_TYPES`, `SKIN_TYPES`, `SKIN_TYPE_DESCRIPTIONS`, `CONCERNS_LIST`, dan `SENSITIVITIES_LIST`, lengkap dengan validator `isValidSkinType`, `normalizeSkinType`, `getSkinTypeLabel` (bahasa Indonesia), dan `splitSkinConcerns` (memisahkan concern baku, custom/hasil AI, dan sensitivitas tanpa duplikasi).
2. **[`src/hooks/useUniversalQuotaUsage.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useUniversalQuotaUsage.ts) (`178` baris — `[ACC-08]`, `[ACC-12]`):**
   - Mengganti query ke tabel mentah `subscriptions` dengan view kanonikal `active_subscriptions` (*anti Zombie Pass*), memfilter `quota_usage` secara ketat dengan `.eq('subscription_id', subData.id)` (mencegah `PGRST116` pada pengguna perpanjangan/upgrade), memeriksa `.error` di setiap query, meniadakan fallback hardcoded `500`/`100`, mendukung kuota `monthly_limit < 0` (*Tanpa Batas*), dan memastikan `expiryDateStr` mengecek status gratis terlebih dahulu (*anti Zombie Date*).
3. **[`src/styles/cluv/utilities.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/utilities.css) & [`src/styles/cluv/components/cards.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/components/cards.css) (`[ACC-17]`, `[ACC-18]`):**
   - Menambahkan `.cluv-mt-0.5`, `.cluv-ml-1`, `.cluv-inline-flex`, `.cluv-truncate`, reset style tombol native serta `:focus-visible` pada `.cluv-profile-quota-box` & `.cluv-credit-capsule` tanpa warna hex hardcoded baru (`CSS_HEX_CLEAN`).

### B. `ProfilePage` & Edit Identitas Akun (`<= 246` baris)
- **[`ProfilePage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/ProfilePage.tsx) (`487` → `166` baris)**, **[`ProfileQuotaMeter.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/profile/ProfileQuotaMeter.tsx) (`65` baris)**, **[`ProfileIdentityCard.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/profile/ProfileIdentityCard.tsx) (`199` baris)**, **[`ProfileNavigationHub.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/profile/ProfileNavigationHub.tsx) (`246` baris)**, & **[`ProfileAccountEditSheet.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/profile/ProfileAccountEditSheet.tsx) (`190` baris):**
  - Menambahkan `<ProfileAccountEditSheet />` agar pengguna dapat melengkapi `full_name` & `username` (`23505` check + pemanggilan RPC `track_profile_completion` untuk misi `complete_profile`).
  - Memperbaiki `handleSignOut` dengan memanggil `reset()`, `await clearClientSessionArtifacts()`, dan `navigate('/login', { replace: true })` di blok `finally` agar sesi lokal/UU PDP tetap bersih meski jaringan gagal.
  - Mengganti elemen klik non-semantik menjadi `<button type="button">`, membetulkan tautan `/pricing` → `/paket`, menghapus import `Coins` yang tak terpakai, serta menyelaraskan istilah Invarian 19/23 (`"Riwayat Tagihan"`, `"memori percakapan"`).

### C. `ProfileSkinPage` & Paspor Kulit (`<= 295` baris)
- **[`ProfileSkinPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/profile/ProfileSkinPage.tsx) (`443` → `295` baris)**, **[`SkinPassportPreview.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/profile/SkinPassportPreview.tsx) (`118` baris)**, & **[`SkinPreferenceForm.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/profile/SkinPreferenceForm.tsx) (`261` baris):**
  - Menambahkan `.eq('is_active', true)` saat memuat `skin_profiles` dengan kolom eksplisit tanpa `raw_ai_response`, disertai state `fetchError` & tombol retry agar error fetch tidak me-reset form menjadi `'normal'`.
  - Menambahkan guard `isDirtyRef`, pemeriksaan `existingErr`, penanganan race unique index `23505` (fallback ke `UPDATE`), pembersihan timer `window.setTimeout`, grup radio keyboard-accessible (`role="radiogroup"`, `role="radio"`, tombol panah), chip penghapusan `customConcerns`, dan pembersihan import `Activity` + `err: any`.

### D. `ProfileBillingPage` & Sistem Notifikasi (`<= 283` baris)
1. **[`ProfileBillingPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/profile/ProfileBillingPage.tsx) (`304` → `49` baris)**, **[`BillingPlanCard.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/profile/BillingPlanCard.tsx) (`132` baris)**, & **[`BillingInfoGuides.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/profile/BillingInfoGuides.tsx) (`144` baris):**
   - Terhubung ke `useUniversalQuotaUsage` tanpa angka limit/status palsu, menghapus seluruh inline `style={{}}` statis & kelas mati (`.cluv-guide-card`, `.cluv-pt-1`), menambahkan `.cluv-guide-num.is-teal`/`.is-gold`, menautkan tombol `/paket`, serta membersihkan diksi Invarian 13/19/23 & kontradiksi `"tanpa biometrik"`.
2. **[`notificationBuilders.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/notificationBuilders.ts) (`287` → `283` baris)**, **[`useNotifications.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useNotifications.ts) (`148` → `250` baris)**, & **[`NotificationsPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/NotificationsPage.tsx) (`140` → `161` baris):**
   - Menyatukan kalender WIB via `getWibDateKey` & `evaluateMissionExpiry` (`wibTime.ts`), menambahkan shared snapshot & deduplikasi promise lintas `AppLayout`/`NotificationsPage` (`15s` TTL), `.eq('is_repeat', false)` pada `face_scans`, `.limit(50)` + pengecekan `.error` di keempat query, dan menuliskan `localStorage` **sebelum** dispatch event `'cluv:notifications-updated'`.
   - Menghilangkan notifikasi hantu `daily_checkin` saat misi tidak aktif, skor fallback palsu `?? 80`, hari negatif saat clock skew, raw enum bahasa Inggris/sensitivitas di tips kulit, serta mengganti `.cluv-empty`/`.cluv-py-12`/`animate-spin` dengan primitif Cluv pada `.cluv-canvas-focused` dan validasi `isSafeInternalPath`.

---

## 3. Inventaris Ukuran Berkas Pasca-Perbaikan (`wc -l`)

Seluruh `16` berkas `.ts`/`.tsx` Batch 5B memenuhi batas ketat **`<= 300` baris**:

| Berkas | Baris (`wc -l`) | Batas `<= 300` |
| :--- | :---: | :---: |
| [`src/utils/skinProfileOptions.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/skinProfileOptions.ts) | `96` | Lulus *(baru)* |
| [`src/hooks/useUniversalQuotaUsage.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useUniversalQuotaUsage.ts) | `178` | Lulus *(baru)* |
| [`src/hooks/useNotifications.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useNotifications.ts) | `250` | Lulus *(sebelumnya `148`)* |
| [`src/hooks/notificationBuilders.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/notificationBuilders.ts) | `283` | Lulus *(turun dari `287`)* |
| [`src/components/profile/ProfileQuotaMeter.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/profile/ProfileQuotaMeter.tsx) | `65` | Lulus *(baru)* |
| [`src/components/profile/ProfileAccountEditSheet.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/profile/ProfileAccountEditSheet.tsx) | `190` | Lulus *(baru)* |
| [`src/components/profile/ProfileIdentityCard.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/profile/ProfileIdentityCard.tsx) | `199` | Lulus *(baru)* |
| [`src/components/profile/ProfileNavigationHub.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/profile/ProfileNavigationHub.tsx) | `246` | Lulus *(baru)* |
| [`src/components/profile/SkinPassportPreview.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/profile/SkinPassportPreview.tsx) | `118` | Lulus *(baru)* |
| [`src/components/profile/SkinPreferenceForm.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/profile/SkinPreferenceForm.tsx) | `261` | Lulus *(baru)* |
| [`src/components/profile/BillingPlanCard.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/profile/BillingPlanCard.tsx) | `132` | Lulus *(baru)* |
| [`src/components/profile/BillingInfoGuides.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/profile/BillingInfoGuides.tsx) | `144` | Lulus *(baru)* |
| [`src/pages/app/ProfilePage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/ProfilePage.tsx) | `166` | Lulus *(turun dari `487`)* |
| [`src/pages/profile/ProfileSkinPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/profile/ProfileSkinPage.tsx) | `295` | Lulus *(turun dari `443`)* |
| [`src/pages/profile/ProfileBillingPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/profile/ProfileBillingPage.tsx) | `49` | Lulus *(turun dari `304`)* |
| [`src/pages/app/NotificationsPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/NotificationsPage.tsx) | `161` | Lulus *(sebelumnya `140`)* |
| **Total 16 berkas `.ts`/`.tsx`** | **`2833`** | **16/16 Lulus (`49–295` baris)** |

---

## 4. Bukti Verifikasi Perintah (Pasca-Suntingan Akhir)

1. **Linter (`npm run lint` / `oxlint`):**
   - `Found 8 warnings and 0 errors. Finished in 165ms on 202 files with 104 rules using 2 threads.`
   - `0` error di seluruh repository; `0` warning di seluruh `16` berkas Batch 5B; `8` warning tersisa seluruhnya berada pada berkas Batch 5C–5D (`CoinHistoryPage`, `TransactionHistoryPage`, `PrivacyCenterPage`, `AppFaqPage`).
2. **Typecheck & Build Produksi (`npm run build && test ! -f vite.config.d.ts && echo NO_DECLARATION_ARTIFACT_OK`):**
   - Exit code `0`, `✓ built in 2.72s`, `PWA v1.3.0`, `precache 99 entries (2854.56 KiB)`, serta `NO_DECLARATION_ARTIFACT_OK`.
   - Chunk teramati: `ProfileBillingPage` (`8.91 kB | gzip: 2.31 kB`), `ProfileSkinPage` (`13.05 kB | gzip: 3.67 kB`), `ProfilePage` (`18.15 kB | gzip: 4.66 kB`).
3. **Guardrail Statis & CSS:**
   - `grep -En` pada seluruh `16` berkas Batch 5B menghasilkan `BATCH5B_GUARDRAILS_CLEAN` (`0` kemunculan `/pricing`, `animate-spin`, `cluv-empty`, `cluv-py-12`, `cluv-guide-card`, `?? 80`, `as any`, diksi terlarang Invarian 13/19/23, atau hex `#`).
   - Pemeriksaan `style={{` hanya menyisakan lebar dinamis terhitung `.cluv-progress-bar` di [`BillingPlanCard.tsx:81`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/profile/BillingPlanCard.tsx#L81) & [`ProfileQuotaMeter.tsx:57`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/profile/ProfileQuotaMeter.tsx#L57), dan diff `src/styles/cluv/` menghasilkan `CSS_HEX_CLEAN`.

---

## 5. Batas Verifikasi Jujur (*Epistemic Honesty*)

1. Karena tidak tersedianya `.env.local`, CLI `supabase`, dan CLI `deno` di lingkungan lokal, kueri langsung ke proyek Supabase live (`active_subscriptions`, `quota_usage`, `profiles` unique `23505`, `skin_profiles` `is_active = true`, `track_profile_completion`, `tripay_invoices`, `missions`, `user_missions`, `face_scans`) serta interaksi UI/keyboard pada browser maupun Capacitor WebView **belum dijalankan di runtime live**.
2. Perubahan tidak mencakup `AppLayout.tsx`, `AppTopbar.tsx`, `TransactionHistoryPage`, `CoinHistoryPage`, `PrivacyCenterPage`, atau `AppFaqPage` sesuai batas cakupan Handoff 046.
