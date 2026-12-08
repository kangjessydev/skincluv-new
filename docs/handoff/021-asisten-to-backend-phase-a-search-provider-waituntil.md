# Brief: Fase A — Proteksi `EdgeRuntime.waitUntil` di `searchProvider.ts`

- **Untuk:** role-backend   **Dari:** role-asisten   **Tanggal:** 2026-12-07
- **Status:** done (Laporan: docs/reports/2026-12-07-backend-phase-a-search-provider-waituntil.md)
- **Disetujui user:** ya (Delegasi berkelanjutan disetujui — Opsi 1)
- **Rujukan:** [020-inspektur-to-backend-search-provider-waituntil.md](./020-inspektur-to-backend-search-provider-waituntil.md)

## Tujuan
Mengamankan pembaruan `hit_count` cache pengetahuan di `supabase/functions/_shared/searchProvider.ts` dengan `EdgeRuntime.waitUntil` dan error logging agar tidak terputus prematur oleh Deno runtime.

## Konteks
- **Dokumen acuan:** [project-brief.md](../project-brief.md), [conventions.md](../conventions.md), [AGENTS.md](../../AGENTS.md) (Invarian 5), dan [Handoff 020](./020-inspektur-to-backend-search-provider-waituntil.md).
- **Profil risiko:** **Ketat (Strict)**.
- **Phase-Gating:** Cakupan 1 file (`searchProvider.ts`).

## Yang diminta
1. **[`supabase/functions/_shared/searchProvider.ts`](file:///home/antigravity/kangjessydev/skincluv-new/supabase/functions/_shared/searchProvider.ts#L205-L211)** (`fetchFromCache`):
   - Bungkus pembaruan `hit_count` pada `skincluv_knowledge_cache` dengan guard/helper `EdgeRuntime.waitUntil` (`typeof (globalThis as any).EdgeRuntime?.waitUntil === 'function'`).
   - Tangani error baik dari field `{ error }` PostgREST maupun promise rejection menggunakan `console.warn(...)` (tidak boleh menelan error secara diam-diam dengan `.then(() => {})`).

## Di luar cakupan
- Dilarang mengubah logika sanitasi PII kueri pencarian Tavily (`buildSearchQuery`, Invarian 5).
- Dilarang mengubah TTL cache, struktur tabel `skincluv_knowledge_cache`, atau file `supabase/functions/invoke-ai/index.ts`.

## Kriteria selesai
- `grep -n "\.then(() => {})" supabase/functions/` mengembalikan **0 hasil**.
- `npx oxlint supabase/functions/_shared/searchProvider.ts` lulus 0 error dan 0 warning baru.
- `npm run build && npm run lint` lulus 0 error.
- Laporan hasil tersimpan di `docs/reports/`, `CHANGELOG.md` diperbarui, status Brief `021` dan induk [Handoff 020](./020-inspektur-to-backend-search-provider-waituntil.md) diubah ke `done`.
- Perubahan di-commit dan di-push ke `origin/main` (sertakan pengingat deploy `invoke-ai` ke DEV `gapctakvmorjafqxaqjk` & PROD `vxyyediuoyxbozbizswi`).

## Pertanyaan terbuka
- Tidak ada.
