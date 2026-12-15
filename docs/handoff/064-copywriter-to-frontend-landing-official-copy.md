# Handoff 064: role-copywriter → role-frontend (Pemasangan Copy Resmi Landing Page — Penyelesaian Handoff 013 Bagian B)

- **Dari:** role-copywriter   **Untuk:** role-frontend
- **Tanggal:** 2026-12-15
- **Status:** done  <!-- open → accepted → done | rejected -->
- **Diselesaikan di:** [`src/components/landing/`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/landing/landingData.ts), [`tests/repoInvariants.test.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/repoInvariants.test.ts), & [`CHANGELOG.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/CHANGELOG.md) (Audit Clean-Room PASS + `48/48` Vitest hijau)
- **Prioritas:** sedang (Menutup sisa handoff `013` Bagian B sebelum rilis publik)

## Masalah / kebutuhan
Copy Landing Page saat ini (`src/components/landing/*`) masih mengandung 4 kelompok inkonsistensi pra-MVP: (1) 3 testimoni fiktif berlabel *"Cerita nyata"* (`Nadia Amanda`, `Tara Clarissa`, `Rania Putri`), (2) klaim kontradiktif *"tanpa vonis angka"* / *"40/100"* padahal aplikasi memiliki `ScoreRing` 0–100 & grafik tren 28 hari, (3) ketidakakuratan detail fitur (*"3 detik"*, *"check-in pagi dan malam"*), serta (4) klaim mutlak `"100% Aman"` & istilah tereservasi *Medis/Diagnosis/Resep/Dermatologi* (Invarian 13, 19, 23).

Seluruh naskah pengganti resmi beserta deklarasi kejujuran telah disusun di [`docs/reports/2026-12-15-copywriter-landing-page-official-copy.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-15-copywriter-landing-page-official-copy.md).

## Bukti
- [`src/components/landing/landingData.ts:30-119`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/landing/landingData.ts#L30-L119)
- [`src/components/landing/LandingHeroSection.tsx:44-125`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/landing/LandingHeroSection.tsx#L44-L125)
- [`src/components/landing/LandingStoryChapters.tsx:22-279`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/landing/LandingStoryChapters.tsx#L22-L279)
- [`src/components/landing/LandingTrustAndFaqSection.tsx:34-228`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/landing/LandingTrustAndFaqSection.tsx#L34-L228)

## Tindakan yang disarankan
1. Pasang seluruh naskah resmi yang telah disetujui user dari [`docs/reports/2026-12-15-copywriter-landing-page-official-copy.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-15-copywriter-landing-page-official-copy.md) (Bagian 2, Seksi 1–9) ke 4 berkas target:
   - `src/components/landing/landingData.ts`
   - `src/components/landing/LandingHeroSection.tsx`
   - `src/components/landing/LandingStoryChapters.tsx`
   - `src/components/landing/LandingTrustAndFaqSection.tsx`
2. Pastikan preferensi final user atas **gaya sapaan** (`kamu` vs `Anda`) dan **teks CTA utama** diterapkan konsisten di keempat berkas.
3. Tutup [`docs/handoff/013-inspektur-to-frontend-dummy-cleanup-and-landing.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/013-inspektur-to-frontend-dummy-cleanup-and-landing.md) (`Status: done`) dan handoff `064` ini setelah pemasangan dan verifikasi selesai.

## Di luar cakupan
- Dilarang mengubah layout grid CSS (`src/styles/landing.css`), rute navigasi (`/register`, `/dashboard`, `/download`), maupun logika backend/DB.
- Tidak mengubah file di `src/pages/DesignSystemPage.tsx` (dev-only).

## Kriteria selesai
1. Hasil `grep -rnE "Nadia Amanda|Tara Clarissa|Rania Putri|40/100|50/100|tanpa vonis|Cermin Alami 3 Detik|100% Aman|Etika Medis|check-in pagi dan malam" src/components/landing/` mengembalikan `0` baris.
2. Seluruh berkas `src/components/landing/*` tetap `<= 300` baris, `npm test` (`48/48`), `npm run lint` (`0 warnings/0 errors`), dan `npm run build` lulus bersih.
3. Tiket `013` dan `064` berstatus `done`.

## Disetujui user
ya (disetujui user 2026-12-15)
