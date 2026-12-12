# Handoff: role-asisten → role-backend (Fase 2 Batch 2A — Payment, Admin Vault, Config & Shared Modules)

- **Dari:** role-asisten
- **Untuk:** role-backend
- **Tanggal:** 2026-12-12
- **Status:** done  <!-- open → accepted → done | rejected -->
- **Diselesaikan di:** [`docs/reports/2026-12-12-backend-phase2a-payment-admin-shared-hardening.md`](../reports/2026-12-12-backend-phase2a-payment-admin-shared-hardening.md) & [`docs/contract/api-specs.md`](../contract/api-specs.md)
- **Prioritas:** tinggi

## Masalah / kebutuhan
Menindaklanjuti audit read-only Fase 2 (`13c1fcc`, Handoff `029`) pada **Batch 2A**: menutup seluruh temuan P0/P1 pada konfigurasi deployment (`supabase/config.toml`), 3 endpoint pembayaran Tripay, 1 endpoint Admin Vault, serta memecah dan memperkeras 3 modul `_shared/*` menjadi modul fokus berukuran `≤ 300` baris sambil menjaga kompatibilitas impor `invoke-ai/index.ts` hingga Batch 2B.

## Bukti & Target Temuan
Lihat laporan [`docs/reports/2026-12-12-backend-security-phase2-edge-audit.md`](../reports/2026-12-12-backend-security-phase2-edge-audit.md) untuk rincian `file:line`:
- **`[BE-E04]` (P0):** `supabase/config.toml:416-425` (hapus blok mati `xendit-invoice`, daftarkan 5 fungsi aktif termasuk `[functions.tripay-webhook]` dengan `verify_jwt = false`).
- **`[BE-E01]`, `[SEC-E03]`, `[BE-E07]`, `[BE-E08]`, `[SEC-E07]`, `[BE-E12]` (P0–P2):** `supabase/functions/tripay-invoice/index.ts` (cek error upsert `tripay_invoices`, allowlist web `origin`, timeout 15s + JSON parse defensif, wajib `is_active = true` & fail-closed DB harga tanpa angka hardcoded, sanitasi error).
- **`[SEC-E06]` (P1):** `supabase/functions/tripay-webhook/index.ts` (constant-time `crypto.subtle.verify`, cek `X-Callback-Event === 'payment_status'`, validasi `merchant_ref` & `Number.isFinite(amountReceived)`, sinkron status `EXPIRED`/`FAILED`/`REFUND`).
- **`[BE-E02]`, `[SEC-E06]`, `[BE-E07]`, `[SEC-E07]` (P0–P1):** `supabase/functions/tripay-check-status/index.ts` (jangan kembalikan `PAID`/`is_paid: true` jika fallback settlement RPC gagal, sinkron `EXPIRED`/`FAILED` dari `UNPAID`, timeout 15s, proyeksi DTO `tripay_detail`, sanitasi error).
- **`[SEC-E05]`, `[SEC-E07]` (P1):** `supabase/functions/admin-set-api-key/index.ts` (ganti `is_admin()` ke `has_role('tech_lead')`, allowlist `secret_name` & `provider`, catat mutasi Vault ke `admin_audit_logs`, sanitasi error).
- **`[SEC-E08]` (P2):** `supabase/functions/_shared/cors.ts` (`getCorsHeaders(req)`, `resolveSafeWebOrigin(req, allowLocalhost)`, `handleCors(req)`, plus deprecated `corsHeaders` sementara untuk `invoke-ai`).
- **`[BE-E06]` (P1):** `supabase/functions/_shared/aiProviders.ts` -> pecah ke `aiTypes.ts`, `aiPricing.ts`, `geminiProvider.ts` (key via header `x-goog-api-key`, 504 pada `AbortError`), dan `aiProviders.ts` (timeout + `AiProviderError` untuk Claude & Groq).
- **`[BE-E07]`, `[COMP-E01]`, `[BE-E13]` (P1–P2):** `supabase/functions/_shared/searchProvider.ts` -> pecah ke `searchQuery.ts` (hapus ekstraksi kata kapital bebas agar 0 PII ke Tavily/Brave) dan `searchProvider.ts` (timeout 8s, SHA-256 `hashQuery`, `saveToCache` dalam `EdgeRuntime.waitUntil`).

## Daftar Berkas Cakupan (*Allowlist*)
- `supabase/config.toml`
- `supabase/functions/_shared/{cors,aiTypes,aiPricing,geminiProvider,aiProviders,searchQuery,searchProvider}.ts`
- `supabase/functions/tripay-invoice/index.ts`
- `supabase/functions/tripay-webhook/index.ts`
- `supabase/functions/tripay-check-status/index.ts`
- `supabase/functions/admin-set-api-key/index.ts`
- `docs/contract/api-specs.md`
- `CHANGELOG.md`
- `docs/handoff/030-asisten-to-backend-phase2a-payment-admin-shared-hardening.md`
- `docs/reports/2026-12-12-backend-phase2a-payment-admin-shared-hardening.md`

## Di luar cakupan
- **DILARANG KERAS** mengubah `supabase/functions/invoke-ai/index.ts` (masuk Batch 2B) atau file frontend `src/*`.
- Tidak menjalankan aksi ke database/deployment produksi.

## Kriteria selesai
- Semua berkas Batch 2A berukuran `≤ 300` baris.
- `npx oxlint supabase/functions/`, `npm run lint`, dan `npm run build` lulus 0 error.
- `npx tsc -p supabase/functions/tsconfig.json --noEmit` menghasilkan `0` error pada seluruh berkas Batch 2A (`_shared/*`, `tripay-*`, `admin-set-api-key`), hanya menyisakan error lama di `invoke-ai/index.ts` yang belum disentuh.
- Kontrak `docs/contract/api-specs.md`, `CHANGELOG.md`, dan laporan Batch 2A tersimpan lengkap.

## Disetujui user
ya
