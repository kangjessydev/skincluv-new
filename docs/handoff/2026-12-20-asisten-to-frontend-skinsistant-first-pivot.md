# Brief: Pivot Navigasi & Wajah Utama Skinsistant-First

- **Untuk:** role-frontend   **Dari:** role-asisten   **Tanggal:** 2026-12-20
- **Disetujui user:** ya
- **Status:** done
- **Diselesaikan di:** [`docs/reports/2026-12-20-frontend-skinsistant-first-pivot.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-20-frontend-skinsistant-first-pivot.md)

## Tujuan
Menjadikan `/chatbot` (Skinsistant AI) sebagai pintu masuk utama pasca-login konsumen, urutan menu #1 desktop & center FAB mobile, serta menambahkan Welcome Hero + pintasan cepat terpadu tanpa menghapus `/dashboard` ("Ringkasan Kulit").

## Konteks
- User sudah menyetujui rencana Tahap 1 (`/role-frontend`) → Tahap 2 (`role-tester` + `role-inspektur` Clean-Room).
- Mesin Skinsistant 2.0 (SSE stage, Google Search Grounding, 3 visual artifacts, upload foto kemasan, thumbs up/down feedback) sudah aktif; yang kurang adalah pintu masuk, urutan navigasi, escape hatch mobile `/chatbot`, dan welcome hero.
- Acuan wajib: `.agents/skills/role-frontend/SKILL.md`, `.agents/skills/skincluv-frontend/SKILL.md`, `AGENTS.md` §5.5–5.9 & Invarian 19/23.

## Yang diminta
1. Default authenticated path konsumen ke `/chatbot` (`src/utils/appSurface.ts`, `src/routes/ConsumerSubRouter.tsx`, `src/pages/auth/LoginPage.tsx`, `src/components/layout/PublicLayout.tsx`). `/dashboard` tetap aktif & dapat diakses.
2. Navigasi desktop (`Skinsistant AI` #1, `Ringkasan Kulit`, `Skin Assessment`, `Analisis Komposisi`) dan bottom nav mobile (`Skinsistant` sebagai Center FAB) di `src/components/layout/appLayoutNav.ts` + badge AI di `src/components/layout/AppLayout.tsx`.
3. Ekstrak kontrol mobile `/chatbot` dari `src/components/layout/AppTopbar.tsx` (saat ini `299L`) ke `src/components/layout/ChatbotMobileMenu.tsx` (`<= 100L`), hindari dead `navigate(-1)` di `/chatbot`, dan tambahkan pintasan navigasi ke `/dashboard`, `/face-scan`, `/ingredient-scan`, `/profile` di menu `⋮`.
4. Ekstrak welcome block dari `src/components/chat/ChatMessageList.tsx` (`296L`) ke `src/components/chat/ChatWelcomeHero.tsx` (`<= 115L`) dengan 3 kartu aksi cepat (`Cek Foto Kemasan`, `Skin Assessment AI`, `Ringkasan & Tren 28 Hari`) + 4 `SUGGESTION_CHIPS` artifact starter di `src/pages/app/chatbotTypes.ts`.
5. Tambahkan tombol cepat `ScanFace` (`/face-scan`) & dukungan `fileInputRef` opsional di `src/components/chat/ChatComposer.tsx`, sambungkan dari `src/pages/app/ChatbotPage.tsx`, serta styling token murni `var(--cluv-*)` di `src/styles/cluv/components/chat.css`.
6. Verifikasi `wc -l <= 300L`, `npm run lint` (`0/0`), `npm run build` (`0` error), perbarui `CHANGELOG.md` `[Unreleased]` & `docs/project-map.md`, tulis laporan ke `docs/reports/2026-12-20-frontend-skinsistant-first-pivot.md`, dan ubah `Status: done` pada handoff ini.

## Di luar cakupan
- Tidak mengubah file di `supabase/` (migrasi, Edge Functions, config).
- Tidak mengubah file di `tests/` (kewenangan `role-tester`).
- Tidak mengubah `src/styles/cluv/components/cards.css` maupun keputusan komersial Fase P2.
- Tidak menjalankan `git commit` atau `git push`.

## Kriteria selesai
- Semua `.ts`/`.tsx` yang disentuh `<= 300` baris, `0` `any`, `0` `#hex`/`rgba()` baru, `0` inline layout/theming `style={{}}`.
- `npm run lint` & `npm run build` hijau.
- Laporan dan penutupan handoff terisi lengkap.
