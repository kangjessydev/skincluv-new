# Laporan: role-frontend — Pivot Navigasi & Wajah Utama Skinsistant-First

- **Tanggal:** 2026-12-20
- **Brief/handoff terkait:** [`docs/handoff/2026-12-20-asisten-to-frontend-skinsistant-first-pivot.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/2026-12-20-asisten-to-frontend-skinsistant-first-pivot.md)
- **Mode:** normal (Brownfield)

## Ringkasan
Pivot navigasi dan wajah utama konsumen Skincluv ke **Skinsistant-First** (`/chatbot`) telah selesai diterapkan di seluruh router, CTA publik, navigasi desktop/mobile, header mobile `/chatbot`, welcome hero, dan composer chat tanpa menghapus `/dashboard` (*Ringkasan Kulit*). Seluruh berkas `.ts`/`.tsx` yang disentuh berukuran `<= 293` baris, bersih `any`, bebas literal `#hex`/`rgba()` dan inline `style={{}}` baru, mematuhi kosakata non-terapeutik (Invarian 19 & 23), serta lolos `oxlint` (`0/0`) dan `tsc -b && vite build` (`0` error).

## Yang dikerjakan

### 1. Default Authenticated Route -> `/chatbot`
- [`src/utils/appSurface.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/appSurface.ts): `getDefaultAuthenticatedPath` kini mengembalikan `'/chatbot'` untuk surface konsumen (`'admin'` tetap `'/admin'`), dan `getMainAppDashboardHref` mengembalikan `'/chatbot'` (atau `${origin}/chatbot` dari surface admin).
- [`src/routes/ConsumerSubRouter.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/routes/ConsumerSubRouter.tsx): `<Route path="app" element={<Navigate to="/chatbot" replace />} />`; rute `/dashboard` tetap aktif penuh.
- [`src/pages/auth/LoginPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/auth/LoginPage.tsx): menambahkan `'/chatbot'` pada daftar excluded paths `isSafeNext` redirect OAuth Google.
- [`src/components/layout/PublicLayout.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/PublicLayout.tsx): CTA desktop & mobile saat user login diarahkan ke `/chatbot` dengan label `Skinsistant AI` / `Buka Skinsistant` dan ikon `MessageCircle`.

### 2. Navigasi Desktop, Mobile Bottom Nav & Escape Hatch Mobile `/chatbot`
- [`src/components/layout/appLayoutNav.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/appLayoutNav.ts):
  - `navMainItems`: #1 `/chatbot` (`Skinsistant AI`, badge `'AI'`), #2 `/dashboard` (`Ringkasan Kulit`), #3 `/face-scan` (`Skin Assessment`), #4 `/ingredient-scan` (`Analisis Komposisi`).
  - `navOtherItems`: `/scan-history` (`Riwayat Scan`), `/missions` (`Misi Glow`), `/paket` (`Paket Akses`), `/faq` (`Bantuan & FAQ`).
  - `mobileBottomNavItems`: `/dashboard` (`Ringkasan`), `/ingredient-scan` (`Komposisi`), `/chatbot` (`Skinsistant`, `isCenterFab: true`), `/face-scan` (`Wajah AI`), `/profile` (`Profil`).
  - `getPageContextTitle`: `/dashboard` -> `'Ringkasan Kulit'`, `/face-scan` -> `'Skin Assessment'`, `/ingredient-scan` -> `'Analisis Komposisi'`, fallback `'Skinsistant AI'`.
- [`src/components/layout/AppLayout.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/AppLayout.tsx): brand link sidebar `<Link to="/chatbot">`, render optional `{badge && <span className="cluv-sidebar-badge">{badge}</span>}` pada loop `navMainItems`, `isActive` tepat untuk `/chatbot` (`startsWith`) dan `/dashboard` (`===` + `end`).
- [`src/components/layout/ChatbotMobileMenu.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/ChatbotMobileMenu.tsx) (**baru, `96L`**): mengekstrak kontrol mobile `/chatbot` (`+` Chat Baru & dropdown `⋮`), menambahkan tautan cepat ke `/dashboard`, `/face-scan`, `/ingredient-scan`, dan `/profile` dengan `<button type="button" role="menuitem">`, serta tutup otomatis saat klik item, navigasi, `Escape`, atau klik luar.
- [`src/components/layout/AppTopbar.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/AppTopbar.tsx) (**`299L -> 256L`**): menganggap `/chatbot` sebagai home surface (`isHomeRoute`), brand kiri mobile mengarah ke `/chatbot` (tidak lagi tombol mati `navigate(-1)`), dan merender `<ChatbotMobileMenu />` secara eksklusif (`isChatbotRoute ? <ChatbotMobileMenu /> : isHomeRoute ? <Bell ... />`) agar ikon notifikasi mobile tidak duplikat/bertumpuk.

### 3. Skinsistant-First Welcome Hero & Unified Composer
- [`src/pages/app/chatbotTypes.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/chatbotTypes.ts): memperbarui `SUGGESTION_CHIPS` ke 4 artifact starter prompts.
- [`src/components/chat/ChatWelcomeHero.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/ChatWelcomeHero.tsx) (**baru, `97L`**): copy non-terapeutik Invarian 19, 3 kartu aksi cepat berbasis `<button type="button">` (`Cek Foto Kemasan` -> `onTriggerPhotoUpload`, `Skin Assessment AI` -> `/face-scan`, `Ringkasan & Tren 28 Hari` -> `/dashboard`), dan 4 `SUGGESTION_CHIPS`.
- [`src/components/chat/ChatMessageList.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/ChatMessageList.tsx) (**`296L -> 281L`**): memakai `<ChatWelcomeHero />` dengan prop opsional `onTriggerPhotoUpload`.
- [`src/components/chat/ChatComposer.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/ChatComposer.tsx): menambah prop opsional `fileInputRef`, tombol aksesibel `ScanFace` (`/face-scan`, `aria-label="Buka Skin Assessment AI"`), dan placeholder baru `'Tanyakan skincare, cek bentrok bahan, atau lampirkan foto kemasan...'`.
- [`src/pages/app/ChatbotPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/ChatbotPage.tsx) (**`290L -> 293L`**): menyambungkan `composerFileInputRef` antara `ChatComposer` dan `ChatMessageList` (`onTriggerPhotoUpload`).
- [`src/styles/cluv/components/chat.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/components/chat.css): menambahkan gaya murni token `var(--cluv-*)` untuk `.cluv-chat-quick-grid`, `.cluv-chat-quick-card`, `.cluv-chat-quick-icon` (`.is-purple`, `.is-gold`), `.cluv-chat-quick-body`, `.cluv-chat-quick-title`, `.cluv-chat-quick-desc`, grid `.cluv-chat-chips-grid` (2 kolom desktop, 1 kolom mobile `<= 640px`), `:focus-visible`, dan `@media (prefers-reduced-motion: reduce)`.

## Bukti Verifikasi Nyata
- **`wc -l` berkas `.ts`/`.tsx` tersentuh (`<= 300L`):**
  - `src/utils/appSurface.ts`: `68`
  - `src/routes/ConsumerSubRouter.tsx`: `107`
  - `src/pages/auth/LoginPage.tsx`: `281`
  - `src/components/layout/PublicLayout.tsx`: `280`
  - `src/components/layout/appLayoutNav.ts`: `81`
  - `src/components/layout/AppLayout.tsx`: `185`
  - `src/components/layout/ChatbotMobileMenu.tsx`: `96` (`<= 100L`)
  - `src/components/layout/AppTopbar.tsx`: `256` (`< 270L`)
  - `src/pages/app/chatbotTypes.ts`: `235`
  - `src/components/chat/ChatWelcomeHero.tsx`: `97` (`<= 115L`)
  - `src/components/chat/ChatMessageList.tsx`: `281`
  - `src/components/chat/ChatComposer.tsx`: `225`
  - `src/pages/app/ChatbotPage.tsx`: `293`
- **Scan invarian diff (`git diff -- src/` + 2 file baru):** `CLEAN_DIFF`, `CLEAN_NEW_FILES` (`0` `#hex`, `0` `rgba()`, `0` `style={{}}`, `0` `<style>`, `0` `any`).
- **Scan Invarian 19 (kata tereservasi medis pada diff & file baru):** `CLEAN_COPY_DIFF`, `CLEAN_COPY_NEW`.
- **`npm run lint` (`oxlint`):** `Found 0 warnings and 0 errors. Finished in 194ms on 400 files with 104 rules using 2 threads.`
- **`npm run build` (`tsc -b && vite build`):** exit `0`, `✓ 2205 modules transformed.`, `✓ built in 1.85s`, PWA generated (`precache 112 entries (2120.01 KiB)`).
- **Allowlist:** `12` file modified + `2` file baru di `src/` (`+201/-117` pada diff file existing), ditambah `CHANGELOG.md`, `docs/project-map.md`, laporan ini, dan penutupan handoff. Nol perubahan di `supabase/`, `tests/`, atau `cards.css`; nol `git commit`/`git push`.

## Checklist SOP (peran penulis kode)
- [x] `<= 300` baris per file `.ts`/`.tsx` tersentuh (maks `293L` pada `ChatbotPage.tsx`).
- [x] `0` `any`, `0` `#hex`/`rgba()` baru di CSS/TSX, `0` inline layout/theming `style={{}}`, `0` `<style>` baru.
- [x] Elemen interaktif semantik `<button type="button">` dengan `aria-label`, `role="menu"`/`role="menuitem"`, `:focus-visible`, dan `Escape`.
- [x] Animasi hemat GPU (`transform`, `border-color`, `background-color`, `box-shadow`, `180ms`) + `@media (prefers-reduced-motion: reduce)`.
- [x] Kepatuhan Invarian 19 & 23 (tanpa register medis tereservasi; istilah kanonikal `Skinsistant AI`, `Skin Assessment`, `Analisis Komposisi`, `Ringkasan Kulit`).
- [x] Sinkronisasi `CHANGELOG.md` (`[Unreleased]`) & `docs/project-map.md`.
- [x] Batas wewenang dipatuhi (`supabase/`, `tests/`, `cards.css`, `git commit/push` tidak disentuh).

## Perubahan (peran penulis kode)
- **File diubah (`src/`):** `appSurface.ts`, `ConsumerSubRouter.tsx`, `LoginPage.tsx`, `PublicLayout.tsx`, `appLayoutNav.ts`, `AppLayout.tsx`, `AppTopbar.tsx`, `chatbotTypes.ts`, `ChatMessageList.tsx`, `ChatComposer.tsx`, `ChatbotPage.tsx`, `chat.css` (`+201/-117` baris).
- **File baru (`src/`):** `src/components/layout/ChatbotMobileMenu.tsx` (`96L`), `src/components/chat/ChatWelcomeHero.tsx` (`97L`).
- **Docs diperbarui:** `CHANGELOG.md`, `docs/project-map.md`, `docs/handoff/2026-12-20-asisten-to-frontend-skinsistant-first-pivot.md`, dan laporan ini.
- **Dipakai ulang:** `.cluv-topbar-action-btn`, `.cluv-topbar-more-wrap`, `.cluv-topbar-more-dropdown`, `.cluv-topbar-more-item`, `.cluv-dropdown-sep`, `.cluv-sidebar-badge`, `.cluv-chat-welcome`, `.cluv-chat-chip`, token `var(--cluv-*)`.
- **Buat baru karena:** ekstraksi `ChatbotMobileMenu.tsx` & `ChatWelcomeHero.tsx` agar `AppTopbar.tsx` dan `ChatMessageList.tsx` tetap modular `< 300L`, serta class `.cluv-chat-quick-*` eksklusif komponen chat di `src/styles/cluv/components/chat.css`.

## Belum terverifikasi & Catatan untuk Tahap 2
- **`tests/appSurfaceAndAdminNav.test.ts` (di luar wewenang `role-frontend`):** ekspektasi `getDefaultAuthenticatedPath('app'/'all')` dan `getMainAppDashboardHref(...)` masih menguji `'/dashboard'` (baris 29–30, 35–44) dan perlu diperbarui oleh `role-tester` menjadi `'/chatbot'` pada Tahap 2.
- Verifikasi visual interaktif di browser (desktop & mobile `<= 640px`, drawer `⋮`, klik kartu `Cek Foto Kemasan` memicu file picker) belum dijalankan pada sesi build-statis ini — disarankan dicakup dalam audit Clean-Room `role-inspektur` / QA runtime.

## Log Penyimpangan
| Langkah/pertanyaan tambahan | Alasan | Disetujui user? |
|---|---|---|
| (tidak ada) | - | - |

## Handoff yang dibuat
- Tidak membuat handoff baru (handoff Tahap 2 untuk `role-tester` dan `role-inspektur` sudah ada pada antrean parent).

## Rangkuman sesi
Pivot Skinsistant-First selesai di lapisan frontend, terverifikasi statis (`wc -l`, invariant scan, `oxlint 0/0`, `tsc -b && vite build` hijau), siap masuk verifikasi Tahap 2 (`role-tester` untuk pembaruan `tests/appSurfaceAndAdminNav.test.ts` + `role-inspektur` Clean-Room).
