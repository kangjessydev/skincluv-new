# Laporan Implementasi Fase 6 Batch 6A-1: Shell Publik, Landing Page Modular & Halaman Non-Legal

- **Tanggal:** 2026-12-13
- **Peran Pelaksana:** `role-asisten` / `role-frontend` (Mode **Brownfield / Stabilisasi**)
- **Handoff Acuan:** [`docs/handoff/050-asisten-to-frontend-phase6a1-public-landing-nonlegal.md`](../handoff/050-asisten-to-frontend-phase6a1-public-landing-nonlegal.md) *(Status: `done`)*
- **Baseline Commit:** `1273550` (`fix(privacy-faq): phase 5 batch 5d uu pdp privacy center, dynamic faq & migration 096`)
- **Laporan Audit Induk:** [`docs/reports/2026-12-13-phase6-admin-public-audit.md`](./2026-12-13-phase6-admin-public-audit.md)

---

## 1. Ringkasan Eksekutif

Batch 6A-1 menutup temuan halaman publik non-legal hasil Audit Fase 6 (**`[PUB-02]`**, **`[PUB-03]`**, **`[PUB-04]`**, **`[PUB-05]`**, **`[PUB-10]`**, **`[PUB-12]`**, **`[PUB-14]`**, **`[PUB-15]`**, serta cakupan non-legal dari **`[PUB-08]`**, **`[PUB-09]`**, **`[PUB-11]`**, **`[PUB-13]`**, dan **`[PUB-16]`**).

[`LandingPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/LandingPage.tsx) dipecah dari **`717` → `33` baris** menjadi `5` modul (`33–285` baris), seluruh **`12` berkas `.ts`/`.tsx`** Batch 6A-1 memenuhi batas **`<= 300` baris** (`33–288` baris), CSS mati (`public-pages.css` `1.537` baris, `legal-docs.css`, & varian mati `landing-variant-{a,b,c,d}` + switcher di `landing.css`) telah dibersihkan, dan build/lint lulus bersih (**`0 warnings, 0 errors`** pada `222` berkas). *(Empat halaman legal `PrivacyPolicyPage`, `MedicalDisclaimerPage`, `RefundPolicyPage`, dan `TermsPage` dialokasikan terpisah ke **Batch 6A-2**.)*

---

## 2. Ringkasan Perbaikan per Area

### A. Fondasi Scroll Reveal & Pembersihan CSS Publik (`[PUB-12]`, `[PUB-13]`, `[PUB-14]`)
1. **[`src/hooks/useScrollReveal.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useScrollReveal.ts) (`62` baris) & [`src/styles/cluv/animations.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/animations.css):**
   - Menurunkan `threshold` ke `0.02` & `rootMargin` ke `'0px'`, menambahkan fallback timer `1200ms` (dengan `clearTimeout` saat unmount) agar elemen terungkap bila observer terlambat di viewport pendek, serta menambahkan aturan `@media print` agar `.cluv-reveal` / `.cluv-reveal-group > *` tampil `opacity: 1`.
2. **[`src/styles/landing.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/landing.css) & Penghapusan CSS Mati:**
   - Memperbaiki kontras `.sweet-problem-card p` dan `.step-calm-card p` (`opacity: 0.82` → `var(--cluv-current-text-muted)`).
   - Menghapus `.landing-variant-switcher-bar`, `.variant-switcher-pill`, `.landing-variant-a/b/c`, serta prefiks `.landing-variant-d,` sambil mempertahankan penuh aturan `.landing-variant-e`, lalu menambahkan kelas helper non-hex untuk menghilangkan seluruh inline styles `LandingPage`.
   - Menghapus berkas CSS tanpa pemakai (`0` impor): `src/styles/public-pages.css` dan `src/styles/legal-docs.css`.

### B. Shell Publik & Halaman Non-Legal (`PublicLayout`, `NotFound`, `About`, `Contact`, `Download`, `Faq`)
1. **[`PublicLayout.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/PublicLayout.tsx) (`280` baris — `[PUB-08]`, `[PUB-11]`):**
   - Menutup drawer mobile otomatis pada perubahan `location.pathname`, melengkapi atribut dialog (`role="dialog"`, `aria-modal="true"`, `aria-controls`, `aria-expanded`, `aria-label`), dan menstandarkan tautan `"Paket Akses"`.
2. **[`NotFoundPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/public/NotFoundPage.tsx) (`61` baris — `[PUB-14]`):**
   - Menghapus kelas mati `cluv-py-7` & `cluv-pt-5` (`cluv-pt-4`).
3. **[`AboutPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/public/AboutPage.tsx) (`257` baris — `[PUB-12]`, `[PUB-13]`, `[PUB-15]`, `[PUB-16]`):**
   - Menghapus `.cluv-reveal` dari hero header, mengganti SVG hex dengan `var(--cluv-teal-line)`/`var(--cluv-gold-line)`, mengganti `🌿` dengan `<Leaf size={13} />`, menambahkan dimensi/lazy-loading pada `<img>`, dan mengarahkan CTA ke `/dashboard` bagi user terotentikasi.
4. **[`ContactPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/public/ContactPage.tsx) (`288` baris — `[PUB-03]`, `[PUB-10]`, `[PUB-16]`):**
   - Menghapus nomor WhatsApp dummy `6281234567890` dan menggantinya dengan pembacaan env `VITE_SUPPORT_WHATSAPP_NUMBER` (atau pengalihan ke `#contact-form` saat env belum terisi).
   - Menambahkan validasi trim + panjang input sesuai `CHECK` DB (`name` `1–120`, `email` `3–160`, `message` `5–4000`), mengubah `catch (err: any)` ke `unknown` tanpa membocorkan error Postgres mentah, dan membersihkan `message` saat klik `"Kirim Pesan Lain"`.
5. **[`DownloadPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/public/DownloadPage.tsx) (`288` baris — `[PUB-04]`, `[PUB-08]`, `[PUB-13]`, `[PUB-14]`):**
   - Menghilangkan URL project produksi hardcoded `vxyyediuoyxbozbizswi`, menurunkan URL rilis dari `VITE_SUPABASE_URL` + `?download=skincluv.apk` (atau `<Alert>` saat belum dikonfigurasi), mengganti klaim `"Bebas biaya langganan"`, menghapus `24` inline style, serta menyelaraskan FAQ ke `.cluv-accordion` dengan `aria-expanded`/`aria-controls`.
6. **[`FaqPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/public/FaqPage.tsx) (`279` baris — `[PUB-02]`, `[PUB-07]`, `[PUB-08]`, `[PUB-09]`, `[PUB-14]`, `[PUB-16]`):**
   - Menyambungkan daftar paket ke `useFaqPricingContext()`, menghapus harga/kuota hardcoded (`Rp 25.000`/`Rp 49.000`/`100x`/`500x`) dan klaim Deep Memory eksklusif PRO, membersihkan literal `*...*`, mengubah `icon: any` ke `LucideIcon`, memperbaiki kelas mati (`cluv-accordion-categories`, `cluv-pb-3`), dan menautkan hak hapus ke `/privacy-center` (`Pusat Privasi & Data`).

### C. Pemecahan Modular Landing Page (`717` → `5` Berkas — `[PUB-05]`, `[PUB-08]`, `[PUB-09]`, `[PUB-11]`, `[PUB-13]`–`[PUB-15]`)
- **[`landingData.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/landing/landingData.ts) (`119`)**, **[`LandingHeroSection.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/landing/LandingHeroSection.tsx) (`132`)**, **[`LandingStoryChapters.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/landing/LandingStoryChapters.tsx) (`285`)**, **[`LandingTrustAndFaqSection.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/landing/LandingTrustAndFaqSection.tsx) (`233`)**, & **[`LandingPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/LandingPage.tsx) (`33`)**:
  - Mengganti `"Niacinamide: Aman & Cocok"` → `"Cocok & Ramah"` (PerBPOM Invarian 13), menghilangkan seluruh `35` inline styles, `5` `#hex` SVG fills, kelas mati `hero-left-column`/`hero-right-column`, dan emoji mentah (`<Cloud>`, `<Sparkles>`, `<Flower2>`), menyeragamkan section 3 Superpowers ke `.landing-section.alt-surface`, mengganti literal `(*Right to be Forgotten*)`, serta melengkapi `aria-expanded`/`aria-controls` pada FAQ Landing.

---

## 3. Inventaris Ukuran Berkas Pasca-Perbaikan (`wc -l`)

| Berkas | Baris (`wc -l`) | Batas `<= 300` |
| :--- | :---: | :---: |
| [`src/hooks/useScrollReveal.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useScrollReveal.ts) | `62` | Lulus |
| [`src/components/layout/PublicLayout.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/PublicLayout.tsx) | `280` | Lulus |
| [`src/pages/public/NotFoundPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/public/NotFoundPage.tsx) | `61` | Lulus |
| [`src/pages/public/AboutPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/public/AboutPage.tsx) | `257` | Lulus |
| [`src/pages/public/ContactPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/public/ContactPage.tsx) | `288` | Lulus |
| [`src/pages/public/DownloadPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/public/DownloadPage.tsx) | `288` | Lulus |
| [`src/pages/public/FaqPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/public/FaqPage.tsx) | `279` | Lulus |
| [`src/components/landing/landingData.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/landing/landingData.ts) | `119` | Lulus *(baru)* |
| [`src/components/landing/LandingHeroSection.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/landing/LandingHeroSection.tsx) | `132` | Lulus *(baru)* |
| [`src/components/landing/LandingStoryChapters.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/landing/LandingStoryChapters.tsx) | `285` | Lulus *(baru)* |
| [`src/components/landing/LandingTrustAndFaqSection.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/landing/LandingTrustAndFaqSection.tsx) | `233` | Lulus *(baru)* |
| [`src/pages/LandingPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/LandingPage.tsx) | `33` | Lulus *(turun dari `717`)* |
| **Total `12` berkas `.ts`/`.tsx`** | **`2317`** | **12/12 Lulus (`33–288` baris)** |

---

## 4. Bukti Verifikasi Perintah (Pasca-Suntingan Akhir `task-2384`)

1. **Linter (`npm run lint` / `oxlint`):**
   - `Found 0 warnings and 0 errors.` (`Finished in 127ms on 222 files with 104 rules using 2 threads.`)
2. **Typecheck & Build Produksi (`npm run build && test ! -f vite.config.d.ts && echo NO_DECLARATION_ARTIFACT_OK`):**
   - Exit code `0`, `✓ 2056 modules transformed.`, `✓ built in 1.78s`, `PWA v1.3.0`, `precache 104 entries (2859.46 KiB)`, dan `NO_DECLARATION_ARTIFACT_OK`.
   - Chunk teramati: `PublicLayout-BlRzZPfR.js` (`8.17 kB │ gzip: 2.26 kB`), `FaqPage-BcKVQkUE.js` (`8.41 kB │ gzip: 3.31 kB`), `ContactPage-3SSt_b79.js` (`8.45 kB │ gzip: 2.67 kB`), `AboutPage-DQw6pvcu.js` (`9.55 kB │ gzip: 2.72 kB`), `DownloadPage-D2CoPmMk.js` (`9.78 kB │ gzip: 2.76 kB`).
3. **Guardrail Statis & CSS:**
   - `grep -En` pada seluruh `12` berkas `.ts`/`.tsx` mengembalikan `BATCH6A1_GUARDRAILS_CLEAN`.
   - `git diff -- src/styles/` mengembalikan `CSS_HEX_CLEAN`.

---

## 5. Batas Verifikasi Jujur (*Epistemic Honesty*)

1. Pengujian runtime live di browser / perangkat seluler (uji visual animasi scroll-reveal & `@media print`, route-change drawer mobile, kirim pesan ke tabel live `contact_messages`, pembacaan live `subscription_tiers`/`quota_configs` oleh `anon` pada `/faq`, dan tautan unduhan APK pada environment ber-`VITE_SUPABASE_URL` serta `VITE_SUPPORT_WHATSAPP_NUMBER`) **belum dijalankan secara live** karena `.env.local` dan CLI `supabase` tidak tersedia di mesin ini.
2. Keempat halaman legal (`PrivacyPolicyPage.tsx`, `MedicalDisclaimerPage.tsx`, `RefundPolicyPage.tsx`, `TermsPage.tsx`) tidak disentuh pada Batch 6A-1 sesuai pembagian **Batch 6A-2**.
