# Laporan: `/role-backend` — Fase A: Proteksi `EdgeRuntime.waitUntil` di `searchProvider.ts`

- **Tanggal:** 2026-12-07   **Brief/handoff terkait:** [021-asisten-to-backend-phase-a-search-provider-waituntil.md](../handoff/021-asisten-to-backend-phase-a-search-provider-waituntil.md) (menutup induk [020-inspektur-to-backend-search-provider-waituntil.md](../handoff/020-inspektur-to-backend-search-provider-waituntil.md))
- **Mode:** normal

## Ringkasan
Menuntaskan cakupan Fase A (`Brief 021`) pada `supabase/functions/_shared/searchProvider.ts`: membungkus pembaruan `hit_count` tabel `skincluv_knowledge_cache` dalam `fetchFromCache` menggunakan `EdgeRuntime.waitUntil` beserta logging `console.warn` untuk error PostgREST maupun promise rejection. Dengan ini, seluruh operasi background di `supabase/functions/` terproteksi dari terminasi prematur Deno runtime, dan Handoff `020` resmi ditutup (`done`).

## Yang dikerjakan
1. **[`supabase/functions/_shared/searchProvider.ts`](file:///home/antigravity/kangjessydev/skincluv-new/supabase/functions/_shared/searchProvider.ts#L205-L223)** (`fetchFromCache`):
   - Mengganti pemanggilan *fire-and-forget* `.then(() => {})` ([baris 205–211](file:///home/antigravity/kangjessydev/skincluv-new/supabase/functions/_shared/searchProvider.ts#L205-L223)) dengan `hitUpdatePromise` yang menangkap baik `{ error }` dari respons PostgREST maupun rejection promise melalui `console.warn`.
   - Mendaftarkan `hitUpdatePromise` ke `(globalThis as any).EdgeRuntime.waitUntil(...)` bila tersedia pada runtime Deno.

## Hasil Verifikasi Grep, Build, & Lint
- **`grep -rn "\.then(() => {})" supabase/functions/`**: **0 hasil** (`0 matches`).
- **`npx oxlint supabase/functions/_shared/searchProvider.ts`**: **0 warning, 0 error** (`55ms`).
- **`npm run build` (`tsc -b && vite build`)**: Lolos bersih **0 error** (`2005` modul, `✓ built in 3.07s`, PWA `96` entries).
- **`npm run lint` (`oxlint`)**: **0 error** pada 102 file (`75ms`; 20 warning pra-sesi di file frontend lain yang tidak disentuh).

## Checklist SOP (`role-backend`)
- [x] **Batas Cakupan & Phase-Gating**: Patuh (hanya mengubah tepat 1 file: `supabase/functions/_shared/searchProvider.ts`).
- [x] **Invarian 5 (Sanitasi PII Tavily)**: Patuh (`buildSearchQuery` dan TTL cache tidak disentuh).
- [x] **Resiliensi Background Edge Runtime**: Patuh (`hit_count` terbungkus `EdgeRuntime.waitUntil` dan mencatat warning error).
- [x] **Sinkronisasi `docs/project-map.md`**: Tidak diperlukan perubahan karena tidak ada endpoint baru.

## Perubahan
- File kode diubah (1 file):
  - `supabase/functions/_shared/searchProvider.ts`: +19 / -6 baris
- File dokumentasi diperbarui: `docs/handoff/021-asisten-to-backend-phase-a-search-provider-waituntil.md` (`Status: done`), `docs/handoff/020-inspektur-to-backend-search-provider-waituntil.md` (`Status: done`), `CHANGELOG.md`.
- Dipakai ulang: pola guard `(globalThis as any).EdgeRuntime?.waitUntil` yang sudah terstandar di `invoke-ai/index.ts`.

## Belum terverifikasi
- **Deploy Edge Function live ke Deno**: Perubahan `_shared/searchProvider.ts` ikut terbawa saat `invoke-ai` di-deploy ke **DEV (`gapctakvmorjafqxaqjk`)** dan **PROD (`vxyyediuoyxbozbizswi`)** dari mesin lokal atau environment dengan `SUPABASE_ACCESS_TOKEN`:
  - `supabase functions deploy invoke-ai --project-ref gapctakvmorjafqxaqjk`
  - `supabase functions deploy invoke-ai --project-ref vxyyediuoyxbozbizswi`

## Log Penyimpangan
| Langkah/pertanyaan tambahan | Alasan | Disetujui user? |
|---|---|---|
| Tidak ada | Sesuai persetujuan Opsi 1 & Brief `021` | Ya |

## Handoff yang dibuat
- Tidak ada handoff baru; Brief [021](../handoff/021-asisten-to-backend-phase-a-search-provider-waituntil.md) dan induk [Handoff 020](../handoff/020-inspektur-to-backend-search-provider-waituntil.md) resmi ditutup ke `done`.

## Rangkuman sesi
Fase A (`Brief 021`) dan penutupan Handoff `020` tuntas dan di-push ke `origin/main`. Langkah berikutnya: panggil **`/role-frontend`** untuk mengeksekusi **Fase B — [Brief 022](file:///home/antigravity/kangjessydev/skincluv-new/docs/handoff/022-asisten-to-frontend-phase-b-public-koin-and-chatbot-escape.md)**.
