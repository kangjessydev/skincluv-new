# Handoff 020: role-inspektur → role-backend

- **Dari:** role-inspektur   **Untuk:** role-backend
- **Tanggal:** 2026-12-07
- **Status:** done (Tuntas via Brief 021; deploy invoke-ai ke DEV & PROD menunggu eksekusi lokal/token Supabase)
- **Prioritas:** sedang

## Masalah / kebutuhan
Ditemukan satu sisa panggilan database asinkron *fire-and-forget* tanpa proteksi `EdgeRuntime.waitUntil` pada helper shared pencarian (`supabase/functions/_shared/searchProvider.ts`), di mana pembaruan `hit_count` cache pengetahuan berisiko terputus oleh Deno runtime sebelum selesai dan menelan error tanpa logging.

## Bukti
- [`supabase/functions/_shared/searchProvider.ts:205-211`](file:///home/antigravity/kangjessydev/skincluv-new/supabase/functions/_shared/searchProvider.ts#L205-L211):
  ```ts
  // Increment hit count (fire-and-forget)
  supabase
    .from('skincluv_knowledge_cache')
    .update({ hit_count: (data.hit_count ?? 1) + 1 })
    .eq('query_hash', queryHash)
    .then(() => {})
  ```

## Tindakan yang disarankan
1. Bungkus pembaruan `hit_count` di `fetchFromCache` menggunakan `EdgeRuntime.waitUntil` (jika tersedia di `globalThis`) disertai penangkapan error `console.warn(...)` untuk error PostgREST maupun promise rejection.
2. Setelah perubahan, pastikan Edge Function yang mengimpor `_shared/searchProvider.ts` (khususnya `invoke-ai`) ikut ter-deploy ke DEV & PROD.

## Di luar cakupan
- Dilarang mengubah logika sanitasi PII kueri Tavily (`buildSearchQuery`, Invarian 5).
- Dilarang mengubah struktur tabel atau kebijakan TTL `skincluv_knowledge_cache`.

## Kriteria selesai
- Operasi update `hit_count` di `supabase/functions/_shared/searchProvider.ts` aman dari terminasi prematur Deno runtime (`EdgeRuntime.waitUntil`) dan mencatat warning bila gagal.
- `npm run build && npm run lint` lulus 0 error.

## Disetujui user
ya (ditindaklanjuti via Brief 021 — Opsi 1)
