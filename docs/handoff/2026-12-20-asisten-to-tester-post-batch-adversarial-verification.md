# Brief: Verifikasi Adversarial Independen Pasca Batch A–D-2 & Skinsistant-First

- **Untuk:** role-tester   **Dari:** role-asisten   **Tanggal:** 2026-12-20
- **Disetujui user:** ya
- **Status:** done
- **Diselesaikan di:** [docs/reports/2026-12-20-tester-post-batch-adversarial-verification.md](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-20-tester-post-batch-adversarial-verification.md)

## Tujuan
Menjalankan verifikasi Clean-Room independen dan pengujian adversarial terhadap alur Skinsistant-First serta perubahan Batch A–D-2 tanpa mengubah kode produksi.

## Konteks
- Perubahan Batch A (`00191d2`), Batch B (`bfb2bd9`), Batch C (`f43ebba`), Batch D-1 (`7056df6`), Batch D-2 (`37de76d`), dan pivot Skinsistant-First (`role-frontend`) perlu diverifikasi oleh peran penguji independen sesuai Clean-Room Trust Boundary di `.agents/rules/team-protocol.md`.
- Acuan wajib: `.agents/skills/role-tester/SKILL.md`.

## Yang diminta
1. Perbarui `tests/appSurfaceAndAdminNav.test.ts` agar selaras dengan kontrak baru Skinsistant-First (`getDefaultAuthenticatedPath('app'|'all') === '/chatbot'`, `getMainAppDashboardHref` -> `/chatbot`).
2. Buat suite tes adversarial baru `tests/skinsistantFirstAndCleanRoom.test.ts` yang menguji:
   - Urutan navigasi Skinsistant-First (`navMainItems[0].to === '/chatbot'`, `/dashboard` tetap ada sebagai `'Ringkasan Kulit'`, label kanonikal Invarian 23 `'Skin Assessment'` & `'Analisis Komposisi'`, mobile bottom bar center FAB `/chatbot`).
   - Escape hatch navigasi mobile `/chatbot` di `AppTopbar.tsx` + `ChatbotMobileMenu.tsx` (tidak menjebak di `navigate(-1)` dan menyediakan akses ke `/dashboard`, `/face-scan`, `/ingredient-scan`, `/profile`).
   - Kontrak `SUGGESTION_CHIPS`, `ChatWelcomeHero.tsx`, dan `ChatComposer.tsx` (non-terapeutik Invarian 19, `0` `#hex`, tombol aksesibel, pemicu upload foto & `/face-scan`).
   - Probe regresi adversarial lintas Batch A–D-2 (`parseIngredientNamesFromText`, `normalizeMarketConcern` variasi injeksi PII, `sanitizeUuid`, `isTurnstileUiError`, `submit-contact/validation.ts` XSS/oversized input).
3. Jalankan `npm test`, `npm run lint`, `npm run build`, `npm run build:app` (audit 0 chunk admin/design-system & 0 wasm di SW), dan `npm run build:admin` (audit 0 chunk consumer & 0 SW).
4. Tulis laporan lengkap ke `docs/reports/2026-12-20-tester-post-batch-adversarial-verification.md` dan ubah `Status: done` pada handoff ini.

## Di luar cakupan
- **DILARANG KERAS mengubah berkas apa pun di `src/` atau `supabase/`.** Jika ditemukan bug produksi nyata, laporkan jujur sebagai TEMUAN GAGAL tanpa melemahkan tes.
- Tidak menjalankan `git commit` atau `git push`.

## Kriteria selesai
- Semua tes di `tests/` jujur, tidak tautologis, dan melapor bukti output perintah nyata.
- Laporan dan status handoff selesai diperbarui.
