# Laporan: `/role-backend` — Fase 2: Konsistensi SDK `supabase.functions.invoke` & Proteksi `EdgeRuntime.waitUntil`

- **Tanggal:** 2026-12-07   **Brief/handoff terkait:** [018-asisten-to-backend-phase2-sdk-invoke-and-waituntil.md](../handoff/018-asisten-to-backend-phase2-sdk-invoke-and-waituntil.md) (menutup induk [015-inspektur-to-backend-edge-runtime-waituntil-and-modularization.md](../handoff/015-inspektur-to-backend-edge-runtime-waituntil-and-modularization.md))
- **Mode:** normal

## Ringkasan
Menuntaskan seluruh cakupan Brief `018` (Fase 2): mengganti 2 panggilan raw `fetch` ke Edge Function `admin-set-api-key` di `AdminModelsPage.tsx` menjadi SDK resmi `supabase.functions.invoke`, serta membungkus ketiga operasi background *fire-and-forget* di `supabase/functions/invoke-ai/index.ts` menggunakan `EdgeRuntime.waitUntil` agar aman dari terminasi prematur Deno runtime.

## Yang dikerjakan
1. **[`src/pages/admin/AdminModelsPage.tsx`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminModelsPage.tsx)**:
   - Menambahkan helper `extractFunctionErrorMessage` ([baris 55–68](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminModelsPage.tsx#L55-L68)) untuk mengekstrak pesan error JSON dari `FunctionsHttpError.context`.
   - Merefaktor pemanggilan `test_connection` ([baris 152–170](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminModelsPage.tsx#L152-L170)) ke `supabase.functions.invoke('admin-set-api-key', { body: ... })`.
   - Merefaktor pemanggilan penyimpanan Vault secret di `handleSaveConfig` ([baris 222–237](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/admin/AdminModelsPage.tsx#L222-L237)) ke `supabase.functions.invoke('admin-set-api-key', { body: ... })`.
2. **[`supabase/functions/invoke-ai/index.ts`](file:///home/antigravity/kangjessydev/skincluv-new/supabase/functions/invoke-ai/index.ts)**:
   - Menambahkan helper `scheduleBackground(task)` ([baris 62–67](file:///home/antigravity/kangjessydev/skincluv-new/supabase/functions/invoke-ai/index.ts#L62-L67)) yang meneruskan promise ke `(globalThis as any).EdgeRuntime.waitUntil(...)` bila tersedia.
   - Membungkus insert + cleanup delete `rate_limit_log` dalam async IIFE ber-`try/catch` dan mendaftarkannya via `scheduleBackground(rateLimitLogPromise)` ([baris 186–203](file:///home/antigravity/kangjessydev/skincluv-new/supabase/functions/invoke-ai/index.ts#L186-L203)).
   - Membungkus RPC `record_mission_progress` ([baris 1151–1167](file:///home/antigravity/kangjessydev/skincluv-new/supabase/functions/invoke-ai/index.ts#L1151-L1167)) dan RPC `ingest_ingredient_scan_knowledge` ([baris 1415–1431](file:///home/antigravity/kangjessydev/skincluv-new/supabase/functions/invoke-ai/index.ts#L1415-L1431)) dengan `scheduleBackground(...)` serta pengecekan error PostgREST (`{ error }`) maupun promise rejection.
   - Menyelaraskan 3 blok `EdgeRuntime.waitUntil` eksisting (`enrichPromise`, `memPromise`, `summaryPromise`, [baris 1445–1471](file:///home/antigravity/kangjessydev/skincluv-new/supabase/functions/invoke-ai/index.ts#L1445-L1471)) memakai helper `scheduleBackground(...)`.

## Hasil Verifikasi Grep, Build, & Lint
- **`grep -rn "functions/v1/" src/`**: **0 hasil** (seluruh pemanggilan Edge Function di `src/` konsisten memakai `supabase.functions.invoke`).
- **`grep -n "scheduleBackground\|EdgeRuntime\.waitUntil\|\.then(" supabase/functions/invoke-ai/index.ts`**: seluruh 6 tugas background (`rateLimitLogPromise`, `missionPromise`, `knowledgePromise`, `enrichPromise`, `memPromise`, `summaryPromise`) terhubung ke `scheduleBackground`.
- **`npx oxlint src/pages/admin/AdminModelsPage.tsx supabase/functions/invoke-ai/index.ts`**: **0 warning, 0 error** (30ms).
- **`npm run build` (`tsc -b && vite build`)**: Lolos bersih **0 error** (`2005 modules transformed`, `✓ built in 2.75s`, PWA `96 entries`).
- **`npm run lint` (`oxlint`)**: **0 error** pada 102 file (20 warning bawaan pra-sesi di file frontend lain yang tidak disentuh).

## Checklist SOP (`role-backend`)
- [x] **Batas Cakupan & Phase-Gating**: Patuh (hanya mengubah tepat 2 file sesuai Brief `018`; tanpa modularisasi besar `invoke-ai`).
- [x] **Proteksi Invarian 1, 2, & Kuota**: Patuh (`deduct_quota`, `deduct_coins`, `rollback_deduction`, `universal_ai`, dan `face_validation` tidak tersentuh).
- [x] **Zero-Trust & Konsistensi SDK**: Patuh (`AdminModelsPage.tsx` memakai `supabase.functions.invoke` sehingga otomatis memanfaatkan auto-refresh token Supabase client).
- [x] **Zero New Dependencies / Zero DB Schema Change**: Patuh.
- [x] **Sinkronisasi `docs/project-map.md`**: Tidak diperlukan perubahan karena tidak ada endpoint baru atau perubahan kontrak API.

## Perubahan
- File kode diubah (2 file):
  - `src/pages/admin/AdminModelsPage.tsx`: +33 / -32 baris
  - `supabase/functions/invoke-ai/index.ts`: +50 / -35 baris
- File dokumentasi diperbarui: `docs/handoff/018-asisten-to-backend-phase2-sdk-invoke-and-waituntil.md` (`Status: done`), `docs/handoff/015-inspektur-to-backend-edge-runtime-waituntil-and-modularization.md` (`Status: done`), dan `CHANGELOG.md`.
- Dipakai ulang: pola `supabase.functions.invoke` + parsing `error.context.json()` eksisting di proyek (`CheckoutPage.tsx`) dan mekanisme `EdgeRuntime.waitUntil` eksisting di `invoke-ai/index.ts`.

## Belum terverifikasi
- **Deploy & runtime test Deno live Edge Function `invoke-ai`**: Deno CLI dan Supabase CLI / `SUPABASE_ACCESS_TOKEN` tidak terpasang di VM sandbox, sehingga perubahan `supabase/functions/invoke-ai/index.ts` belum dijalankan di Deno runtime maupun di-deploy ke **DEV (`gapctakvmorjafqxaqjk`)** & **PROD (`vxyyediuoyxbozbizswi`)**.
- Jalankan dari mesin lokal setelah `git pull` (atau setelah `SUPABASE_ACCESS_TOKEN` disiapkan):
  - `supabase functions deploy invoke-ai --project-ref gapctakvmorjafqxaqjk`
  - `supabase functions deploy invoke-ai --project-ref vxyyediuoyxbozbizswi`

## Log Penyimpangan
| Langkah/pertanyaan tambahan | Alasan | Disetujui user? |
|---|---|---|
| Menyelaraskan 3 blok `EdgeRuntime.waitUntil` eksisting (`enrichPromise`, `memPromise`, `summaryPromise`) ke helper `scheduleBackground()` | Menyeragamkan pemanggilan `EdgeRuntime.waitUntil` di satu file tanpa mengubah perilaku logika | Ya (selaras Brief `018`) |

## Handoff yang dibuat
- Tidak ada handoff baru; Brief [018](../handoff/018-asisten-to-backend-phase2-sdk-invoke-and-waituntil.md) dan induk [Handoff 015](../handoff/015-inspektur-to-backend-edge-runtime-waituntil-and-modularization.md) resmi ditutup ke `done`.

## Rangkuman sesi
Fase 2 (`Brief 018`) dan penutupan Handoff `015` tuntas di kode, lolos build & lint, serta di-commit dan di-push ke `origin/main` (tinggal deploy Edge Function `invoke-ai` ke Supabase DEV & PROD).
