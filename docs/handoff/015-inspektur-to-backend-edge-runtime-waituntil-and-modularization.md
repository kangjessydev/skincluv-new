# Handoff 015: role-inspektur → role-backend

- **Dari:** role-inspektur
- **Untuk:** role-backend
- **Tanggal:** 2026-11-28
- **Status:** done (Tuntas via Brief 018; deploy Edge Function invoke-ai ke DEV & PROD menunggu akses SUPABASE_ACCESS_TOKEN / eksekusi lokal)
- **Prioritas:** sedang

## Masalah / kebutuhan
Ditemukan inkonsistensi arsitektur pemanggilan Edge Function di mana halaman admin menggunakan raw `fetch` daripada `supabase.functions.invoke`. Selain itu, logging asinkron pada rate limit di `invoke-ai` belum dibungkus dengan `EdgeRuntime.waitUntil`, yang berpotensi menyebabkan log hilang saat proses di-terminate oleh Deno runtime.

## Bukti
1. [src/pages/admin/AdminModelsPage.tsx:143](file:///home/kangjessy/Documents/projects/skinscan/skincluv/src/pages/admin/AdminModelsPage.tsx#L143) & [Baris 220](file:///home/kangjessy/Documents/projects/skinscan/skincluv/src/pages/admin/AdminModelsPage.tsx#L220): Menggunakan raw `fetch(`${supabaseUrl}/functions/v1/admin-set-api-key`, ...)` alih-alih SDK resmi `supabase.functions.invoke`.
2. [supabase/functions/invoke-ai/index.ts:180-192](file:///home/kangjessy/Documents/projects/skinscan/skincluv/supabase/functions/invoke-ai/index.ts#L180-L192): Panggilan insert rate limit ke `ai_request_logs` berjalan unawaited tanpa proteksi `EdgeRuntime.waitUntil`.

## Tindakan yang disarankan
1. Bungkus penulisan log asinkron pada rate limit di `supabase/functions/invoke-ai/index.ts` menggunakan:
   ```ts
   if (typeof (globalThis as any).EdgeRuntime?.waitUntil === 'function') {
     (globalThis as any).EdgeRuntime.waitUntil(logPromise)
   }
   ```
2. Refactor pemanggilan raw `fetch` di `AdminModelsPage.tsx` menjadi `supabase.functions.invoke('admin-set-api-key', { body: { ... } })`.

## Di luar cakupan
- Dilarang mengubah alur RPC kuota (`deduct_quota`, `deduct_coins`).
- Dilarang memodifikasi Invarian 1 (`universal_ai`) dan Invarian 2 (`face_validation` 0 kredit).

## Kriteria selesai
- Seluruh komunikasi Edge Functions konsisten menggunakan `supabase.functions.invoke`.
- Edge Function background task aman dari terminasi prematur Deno.

## Disetujui user
ya (ditindaklanjuti via Brief 018)
