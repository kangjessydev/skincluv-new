# Brief: Fase 2 — Konsistensi SDK `supabase.functions.invoke` & Proteksi `EdgeRuntime.waitUntil`

- **Untuk:** role-backend   **Dari:** role-asisten   **Tanggal:** 2026-12-07
- **Status:** done (Laporan: docs/reports/2026-12-07-backend-phase2-sdk-invoke-and-waituntil.md)
- **Disetujui user:** ya (Delegasi berkelanjutan disetujui)
- **Rujukan:** [015-inspektur-to-backend-edge-runtime-waituntil-and-modularization.md](./015-inspektur-to-backend-edge-runtime-waituntil-and-modularization.md)

## Tujuan
Menyeragamkan pemanggilan Edge Function `admin-set-api-key` via SDK resmi `supabase.functions.invoke` dan membungkus seluruh operasi background *fire-and-forget* di `invoke-ai` dengan `EdgeRuntime.waitUntil` agar tidak terputus prematur oleh Deno runtime.

## Konteks
- **Dokumen acuan:** [project-brief.md](../project-brief.md), [conventions.md](../conventions.md), [AGENTS.md](../../AGENTS.md) (Invarian 1, 2, 23), dan [Handoff 015](./015-inspektur-to-backend-edge-runtime-waituntil-and-modularization.md).
- **Profil risiko:** **Ketat (Strict)**.
- **Catatan klarifikasi kode aktual:** Handoff 015 menyebut tabel `ai_request_logs` pada blok rate limit, namun inspeksi aktual di [`supabase/functions/invoke-ai/index.ts`](file:///home/antigravity/kangjessydev/skincluv-new/supabase/functions/invoke-ai/index.ts#L179-L192) menunjukkan penulisan *fire-and-forget* tersebut menyasar tabel `rate_limit_log`. Selain itu, terdapat 2 panggilan RPC *fire-and-forget* lain di file yang sama ([baris 1140–1150](file:///home/antigravity/kangjessydev/skincluv-new/supabase/functions/invoke-ai/index.ts#L1140-L1150) dan [baris 1399–1410](file:///home/antigravity/kangjessydev/skincluv-new/supabase/functions/invoke-ai/index.ts#L1399-L1410)) yang perlu ikut dibungkus `EdgeRuntime.waitUntil`.

## Yang diminta
1. **[`src/pages/admin/AdminModelsPage.tsx`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminModelsPage.tsx#L138-L236)**:
   - Refactor 2 pemanggilan raw `fetch(\`${supabaseUrl}/functions/v1/admin-set-api-key\`, ...)` (`test_connection` di baris 138–161 dan penyimpanan secret di baris 214–236) agar menggunakan `supabase.functions.invoke('admin-set-api-key', { body: ... })`.
   - Pertahankan perilaku validasi sesi/token serta penanganan error (`error`, `data?.error`, `!data?.success`) yang informatif bagi UI admin.
2. **[`supabase/functions/invoke-ai/index.ts`](file:///home/antigravity/kangjessydev/skincluv-new/supabase/functions/invoke-ai/index.ts)**:
   - Tambahkan helper lokal ringan (misal `scheduleBackground(promise)`) yang mengecek `typeof (globalThis as any).EdgeRuntime?.waitUntil === 'function'` lalu meneruskan promise ke `EdgeRuntime.waitUntil(...)`, selaras dengan pola yang sudah dipakai di [baris 1424–1455](file:///home/antigravity/kangjessydev/skincluv-new/supabase/functions/invoke-ai/index.ts#L1424-L1455).
   - Terapkan pembungkusan `EdgeRuntime.waitUntil` pada ketiga operasi background yang belum terproteksi:
     1. Insert & cleanup `rate_limit_log` ([baris 179–192](file:///home/antigravity/kangjessydev/skincluv-new/supabase/functions/invoke-ai/index.ts#L179-L192)) — pastikan promise berantai termasuk operasi cleanup `.delete()` ditunggu sampai selesai oleh `waitUntil` dan error tetap tertangkap aman.
     2. RPC `record_mission_progress` ([baris 1140–1150](file:///home/antigravity/kangjessydev/skincluv-new/supabase/functions/invoke-ai/index.ts#L1140-L1150)).
     3. RPC `ingest_ingredient_scan_knowledge` ([baris 1399–1410](file:///home/antigravity/kangjessydev/skincluv-new/supabase/functions/invoke-ai/index.ts#L1399-L1410)).

## Di luar cakupan
- Dilarang mengubah alur RPC kuota dan kredit (`deduct_quota`, `deduct_coins`, `rollback_deduction`).
- Dilarang memodifikasi Invarian 1 (`universal_ai`) maupun Invarian 2 (`face_validation` 0 kredit).
- Dilarang melakukan modularisasi/pemecahan file besar `invoke-ai/index.ts` di sesi ini (rencana modularisasi dipisah ke sesi khusus agar tidak melanggar Phase-Gating).

## Kriteria selesai
- Hasil `grep -n "functions/v1/admin-set-api-key" src/` mengembalikan 0 hasil.
- Ketiga operasi background di `supabase/functions/invoke-ai/index.ts` terbungkus `EdgeRuntime.waitUntil` dengan penangkapan error yang aman.
- `npm run build` (`tsc -b && vite build`) dan `npm run lint` lulus dengan 0 error.
- Laporan hasil tersimpan di `docs/reports/`, `CHANGELOG.md` diperbarui, status Brief `018` dan induk [Handoff 015](./015-inspektur-to-backend-edge-runtime-waituntil-and-modularization.md) diubah ke `done`.
- Catat pengingat status deploy Edge Function `invoke-ai` ke DEV (`gapctakvmorjafqxaqjk`) dan PROD (`vxyyediuoyxbozbizswi`) sesuai `docs/conventions.md` (menunggu `SUPABASE_ACCESS_TOKEN` atau deploy dari mesin lokal).

## Pertanyaan terbuka
- Tidak ada.
