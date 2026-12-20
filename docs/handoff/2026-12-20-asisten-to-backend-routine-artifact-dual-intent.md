# Handoff: role-asisten → role-backend (Dual-Intent ROUTINE_PLAN Artifact Fix)

- **Dari:** role-asisten   **Untuk:** role-backend
- **Tanggal:** 2026-12-20
- **Status:** done
- **Diselesaikan di:** [2026-12-20-backend-routine-artifact-dual-intent.md](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-20-backend-routine-artifact-dual-intent.md)
- **Prioritas:** sedang

## Masalah / kebutuhan
Pada pengujian live Gemini E2E Skenario 2, prompt dual-intent (`"Cari referensi terbaru soal Niacinamide vs Azelaic Acid dan buatkan rutinitas pagi malam singkat"`) memicu `product_comparison` + 6 sumber Google Search, tetapi melewatkan `[ARTIFACT:ROUTINE_PLAN]`. Perlu penguatan prompt & parser agar `routine_plan` tampil konsisten berdampingan dengan perbandingan/referensi web.

## Bukti
- `supabase/functions/invoke-ai/chatbotGuidelines.ts:38-43` — belum menegaskan bahwa beberapa penanda artifact/intent boleh hadir bersamaan dalam satu jawaban maupun larangan code fence markdown di dalam `[ARTIFACT:ROUTINE_PLAN]`.
- `supabase/functions/invoke-ai/skincareArtifacts.ts:144-169` — `parseRoutinePlanArtifact` belum membersihkan pembungkus markdown code fence (```` ```json ... ``` ````) dan belum menerima fallback key Bahasa Indonesia `pagi`/`malam`.

## Tindakan yang disarankan
1. Perbarui `SKINCARE_ARTIFACTS_PROMPT` di `supabase/functions/invoke-ai/chatbotGuidelines.ts` (`<= 300` baris):
   - Tegaskan bahwa beberapa artifact/intent marker BOLEH hadir bersamaan dalam satu respons ketika user menggabungkan beberapa niat (mis. perbandingan/pencarian web + rutinitas pagi/malam).
   - Wajibkan 1 blok JSON mentah `[ARTIFACT:ROUTINE_PLAN]{...}[/ARTIFACT]` tanpa code fence markdown setiap kali user meminta rutinitas pagi & malam.
2. Perbarui `parseRoutinePlanArtifact` di `supabase/functions/invoke-ai/skincareArtifacts.ts` (`<= 300` baris):
   - Strip pembungkus markdown code fence opsional (```` ```(?:json)?\s*([\s\S]*?)\s*``` ````) sebelum `JSON.parse`.
   - Terima fallback key `obj.am ?? obj.pagi` dan `obj.pm ?? obj.malam` sambil tetap mengeluarkan payload kanonikal `{ title, skin_type?, am, pm, note? }`.
3. Verifikasi `npx oxlint -D no-undef supabase/functions/` lulus 0 error dan tutup handoff ini (`Status: done`) dengan laporan ringkas `docs/reports/2026-12-20-backend-routine-artifact-dual-intent.md`.

## Di luar cakupan
- Jangan mengubah file di `src/`, `tests/`, migrasi SQL, atau `.env*`.
- Jangan menjalankan `git push` atau `git commit`.

## Kriteria selesai
- Kedua file `<= 300` baris dan lolos `npx oxlint -D no-undef supabase/functions/`.
- Tidak merusak sanitasi Invarian 19 pada `sanitizeNonTherapeuticText`.
- Handoff ditutup `Status: done` dan laporan tersimpan.

## Disetujui user
ya
