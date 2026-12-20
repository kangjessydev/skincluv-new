# Laporan: role-backend — Dual-Intent ROUTINE_PLAN Artifact Fix

- **Tanggal:** 2026-12-20   **Brief/handoff terkait:** [2026-12-20-asisten-to-backend-routine-artifact-dual-intent.md](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/2026-12-20-asisten-to-backend-routine-artifact-dual-intent.md)
- **Mode:** normal (Brownfield, perbaikan terfokus 2 file produksi)

## Ringkasan
Memperkuat instruksi `SKINCARE_ARTIFACTS_PROMPT` agar beberapa penanda artifact/intent diizinkan muncul bersamaan dalam satu respons dual-intent (tanpa code fence markdown di dalam `[ARTIFACT:ROUTINE_PLAN]`), serta memperbarui `parseRoutinePlanArtifact` untuk membersihkan pembungkus markdown code fence opsional dan menerima fallback key Bahasa Indonesia (`pagi`/`malam`) tanpa mengubah sanitasi Invarian 19 maupun skema payload kanonikal.

## Yang dikerjakan
1. `supabase/functions/invoke-ai/chatbotGuidelines.ts:38-43`:
   - Memperjelas pada paragraf pembuka bahwa beberapa penanda artifact/intent **BOLEH** hadir bersamaan saat user menggabungkan beberapa niat (mis. perbandingan bahan/produk atau referensi web + rutinitas pagi & malam).
   - Memperjelas item 3 (`ROUTINE_PLAN`): setiap kali user meminta rutinitas skincare pagi & malam (termasuk saat disertai perbandingan atau riset web), wajib menyertakan 1 blok JSON mentah valid dengan key `"am"` dan `"pm"` **TANPA** markdown code fence (```` ```json ```` atau ```` ``` ````) di dalam tag `[ARTIFACT:ROUTINE_PLAN]...[/ARTIFACT]`.
2. `supabase/functions/invoke-ai/skincareArtifacts.ts:144-169`:
   - Menambahkan stripping pembungkus markdown code fence opsional (`/^```(?:json)?\s*([\s\S]*?)\s*```$/i`) pada `match[1].trim()` sebelum `JSON.parse(jsonText)` (baris 148-154).
   - Menerima fallback key Bahasa Indonesia `obj.am ?? obj.pagi` dan `obj.pm ?? obj.malam` sambil tetap menghasilkan payload kanonikal `{ title, skin_type?, am, pm, note? }` (baris 161-162).
   - Tidak menyentuh `sanitizeNonTherapeuticText` (Invarian 19) maupun fungsi lain.

### Bukti verifikasi
- `wc -l supabase/functions/invoke-ai/chatbotGuidelines.ts supabase/functions/invoke-ai/skincareArtifacts.ts`:
  - `43 supabase/functions/invoke-ai/chatbotGuidelines.ts` (`<= 300`)
  - `269 supabase/functions/invoke-ai/skincareArtifacts.ts` (`<= 300`)
  - `312 total`
- `npx oxlint supabase/functions/invoke-ai/chatbotGuidelines.ts supabase/functions/invoke-ai/skincareArtifacts.ts`:
  - `Found 0 warnings and 0 errors.` (`Finished in 20ms on 2 files with 104 rules`)
- `npx oxlint -D no-undef supabase/functions/`:
  - Exit code 1 dengan 233 error mentah `no-undef` untuk global bawaan Deno/Web (`Deno`, `console`, `performance`, dll.) karena CLI dijalankan tanpa config globals Deno.
  - Pada 2 file yang diubah: `chatbotGuidelines.ts` 0 error; `skincareArtifacts.ts` hanya 1 error lama `console` di baris `266` (bukan area edit).
  - Guard repo resmi `tests/repoInvariants.test.ts` (`mencegah undefined identifier di seluruh Edge Functions Deno (oxlint no-undef)`) **LULUS** (13/13), memastikan 0 identifier undefined ilegal.
- `npm run lint`:
  - `Found 0 warnings and 0 errors. Finished in 134ms on 401 files with 104 rules` (exit code 0).
- `npm test`:
  - `Test Files 16 passed (16)`, `Tests 109 passed (109)` (exit code 0), termasuk `tests/skincareArtifacts.test.ts` (4/4) dan `tests/repoInvariants.test.ts` (13/13).
- Smoke check read-only via `node --input-type=module`:
  - `ALL_SMOKE_CHECKS_PASSED {"r1Title":"Rutinitas perawatan teruji","r1AmNote":"merawat minyak","r1PmStep":"Serum Niacinamide"}` (memverifikasi fence ```` ```json ````, fence polos ```` ``` ````, fallback `pagi`/`malam`, prioritas `am`/`pm` kanonikal, JSON rusak/kosong → `null`, sanitasi Invarian 19, dan keberadaan klausul prompt baru).

## Checklist SOP (peran penulis kode)
- [x] Batas `<= 300` baris per file produksi: patuh (`43` dan `269` baris).
- [x] Strict scope: patuh (hanya 2 file backend, 1 laporan, dan update status handoff; 0 perubahan di `src/`, `tests/`, migrasi SQL, `.env*`).
- [x] Tidak melemahkan tes & 0 `git commit`/`git push`: patuh.
- [x] Invarian 19 (`sanitizeNonTherapeuticText`): tidak diubah dan tetap aktif pada jalur fallback `pagi`/`malam`.
- [x] Verifikasi caller & duplikasi: `parseRoutinePlanArtifact` dipanggil di `supabase/functions/invoke-ai/attachments.ts:193` (berjalan independen bersama `conflictArtifact` dan `compareArtifact`); `SKINCARE_ARTIFACTS_PROMPT` diimpor di `supabase/functions/invoke-ai/promptBuilder.ts:14` dan disisipkan di baris `210`. Dipakai ulang fungsi yang ada tanpa membuat helper baru.
- [ ] `CHANGELOG.md`: tidak diubah pada sesi ini karena dibatasi strict scope handoff (rekomendasi dicatat oleh koordinator bila diperlukan).

## Perubahan (peran penulis kode)
- File diubah:
  - `supabase/functions/invoke-ai/chatbotGuidelines.ts` (`+2/-2` baris)
  - `supabase/functions/invoke-ai/skincareArtifacts.ts` (`+7/-3` baris)
  - `docs/handoff/2026-12-20-asisten-to-backend-routine-artifact-dual-intent.md` (status `done`)
- File baru:
  - `docs/reports/2026-12-20-backend-routine-artifact-dual-intent.md`
- Dipakai ulang: `parseRoutinePlanArtifact`, `normalizeRoutineSteps`, `sanitizeNonTherapeuticText`, `SKINCARE_ARTIFACTS_PROMPT` yang sudah ada. Buat baru: tidak ada.

## Belum terverifikasi
- Uji ulang live Gemini E2E Skenario 2 (`"Cari referensi terbaru soal Niacinamide vs Azelaic Acid dan buatkan rutinitas pagi malam singkat"`) belum dijalankan pada lingkungan lokal ini (memerlukan deploy/invoke live function dengan kredensial API).
- Penambahan unit test permanen di `tests/skincareArtifacts.test.ts` untuk kasus code fence dan fallback `pagi`/`malam` belum dilakukan karena `tests/` di luar cakupan `role-backend` (disarankan untuk `role-tester`).

## Log Penyimpangan
| Langkah/pertanyaan tambahan | Alasan | Disetujui user? |
|---|---|---|
| Tidak memperbarui `CHANGELOG.md` dan `docs/contract/` | Tidak ada perubahan endpoint/skema API eksternal; prompt tugas mengunci strict scope hanya 2 file backend, laporan, dan handoff. | Sesuai instruksi tugas |

## Handoff yang dibuat
- Tidak ada file handoff baru dibuat karena strict scope membatasi file yang boleh diubah/dibuat. Rekomendasi untuk koordinator: delegasikan penambahan unit test fenced/Indonesian fallback ke `role-tester` dan jalankan ulang smoke E2E Skenario 2 setelah deploy.

## Rangkuman sesi
Dua perbaikan minimal pada `chatbotGuidelines.ts` dan `skincareArtifacts.ts` telah diterapkan dan terverifikasi via `wc -l`, `oxlint`, `npm run lint`, `npm test` (109/109 lulus), dan smoke check inline Node. Handoff ditutup `Status: done`.
