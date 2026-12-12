# Laporan Implementasi Fase 2 Batch 2A: Hardening Payment, Admin Vault, Config, & Modularisasi Shared Modules

- **Tanggal:** 2026-12-12
- **Peran Pelaksana:** `role-backend` (mengikuti kontrak Handoff `030` & audit `13c1fcc`)
- **Handoff Terkait:** [`docs/handoff/030-asisten-to-backend-phase2a-payment-admin-shared-hardening.md`](../handoff/030-asisten-to-backend-phase2a-payment-admin-shared-hardening.md)
- **Baseline Commit:** `13c1fcc` (Fase 2 Audit Docs)
- **Profil Risiko:** `ketat` (dibagi dalam Sub-Batch `2A.1` dan `2A.2` dengan verifikasi di setiap batch)

---

## 1. Ringkasan Perubahan Per Berkas & Ukuran Baris

Seluruh 11 berkas TypeScript yang disentuh atau dipecah pada Batch 2A berada di bawah batas target `≤ 300` baris (`50–240` baris/berkas), sementara `supabase/functions/invoke-ai/index.ts` dan seluruh `src/` sengaja dipertahankan **tidak tersentuh** (`Batch 2B` & Fase 3+):

| Berkas | Baris | Temuan Audit yang Ditutup | Ringkasan Perubahan |
| :--- | :---: | :--- | :--- |
| `supabase/config.toml` | 440 (`L416-440` baru) | `[BE-E04]` (P0) | Menghapus `[functions.xendit-invoice]`; mendaftarkan 5 fungsi aktif (`tripay-webhook` diset `verify_jwt = false`). |
| `supabase/functions/_shared/cors.ts` | 93 | `[SEC-E08]` (P2), `[SEC-E03]` (P1) | Menambah allowlist origin `getCorsHeaders(req)` + `Vary: Origin`, `resolveSafeWebOrigin(req, allowLocalhost)`, & `handleCors(req)`. |
| `supabase/functions/tripay-invoice/index.ts` | 220 | `[BE-E01]` (P0), `[SEC-E03]`, `[BE-E07]`, `[BE-E08]`, `[SEC-E07]`, `[BE-E12]` | Cek `{ error }` saat `upsert` `tripay_invoices`, filter `.eq('is_active', true)` tanpa harga hardcoded, allowlist `return_url`, timeout `15s` + JSON defensif, sanitasi error. |
| `supabase/functions/tripay-webhook/index.ts` | 158 | `[SEC-E06]` (P1) | Constant-time `crypto.subtle.verify`, wajib `X-Callback-Event: payment_status`, validasi `merchant_ref` & `Number.isFinite(amountReceived)`, sinkronisasi `EXPIRED`/`FAILED`/`REFUND`. |
| `supabase/functions/tripay-check-status/index.ts` | 221 | `[BE-E02]` (P0), `[SEC-E06]`, `[BE-E07]`, `[SEC-E07]` | Tidak lagi mengembalikan `PAID`/`is_paid=true` palsu saat settlement gagal (`SETTLEMENT_PENDING`, `settlement_error: true`), sinkron `EXPIRED`/`FAILED`, timeout `15s`, proyeksi DTO `tripay_detail`. |
| `supabase/functions/admin-set-api-key/index.ts` | 234 | `[SEC-E05]` (P1), `[SEC-E07]` (P1) | Ketatkan gate ke `has_role('tech_lead')`, allowlist `secret_name` & `provider`, sanitasi error, log mutasi ke `admin_audit_logs`. |
| `supabase/functions/_shared/aiTypes.ts` | 50 | `[BE-E06]` (P1) | Ekstraksi interface AI & `AiProviderError` terstruktur. |
| `supabase/functions/_shared/aiPricing.ts` | 74 | `[BE-E06]` (P1) | Ekstraksi `interpolatePrompt` (`Object.hasOwn` guard) & `estimateCostUsd`. |
| `supabase/functions/_shared/geminiProvider.ts` | 232 | `[BE-E06]` (P1) | Key dikirim via header `x-goog-api-key` (tanpa `?key=` query string), pelaporan `504 DEADLINE_EXCEEDED` akurat saat timeout, JSON parse defensif. |
| `supabase/functions/_shared/aiProviders.ts` | 240 | `[BE-E06]` (P1) | Timeout & `AiProviderError` pada `callClaude` (`30s`) dan `callGroq` (`25s`, limit `max_tokens` dinaikkan ke `4096`), serta typed `400 UNSUPPORTED_PROVIDER` untuk `openai`. |
| `supabase/functions/_shared/searchQuery.ts` | 158 | `[COMP-E01]` (P1) | Penghapusan regex kata kapital bebas agar 0 PII (nama/klinik/kota) terkirim ke Tavily/Brave (Invarian #5). |
| `supabase/functions/_shared/searchProvider.ts` | 237 | `[BE-E07]` (P1), `[BE-E13]` (P2) | Timeout `8s` untuk Tavily/Brave, `hashQuery` SHA-256 hex, `saveToCache` di dalam `EdgeRuntime.waitUntil`. |
| `docs/contract/api-specs.md` | Baru | Kontrak API Tunggal | Dokumentasi kontrak resmi 5 Edge Functions & `_shared` policy. |

---

## 2. Bukti Verifikasi Statis (Setelah Edit Akhir)

- **Linter Edge Functions:** `npx oxlint supabase/functions/` -> `0 errors, 0 warnings` (13 files).
- **Type Check Edge Functions:** `npx tsc -p supabase/functions/tsconfig.json --noEmit` -> **`0` error** di seluruh berkas `_shared/*`, `tripay-invoice`, `tripay-webhook`, `tripay-check-status`, dan `admin-set-api-key` (hanya menyisakan 10 error lama pada `supabase/functions/invoke-ai/index.ts` yang memang di luar cakupan Batch 2A).
- **Linter & Build Frontend:** Diverifikasi `npm run lint` (`oxlint`) dan `npm run build` (`tsc -b && vite build`) di akhir sesi ini.
- **Diff Allowlist Check:** Diverifikasi `git status --short` dan `git diff --name-only` untuk memastikan `supabase/functions/invoke-ai/index.ts` dan seluruh `src/` `0` baris berubah.

---

## 3. Batasan Kejujuran & Langkah Selanjutnya

- **Belum Terverifikasi:** Eksekusi runtime Deno v2 (`deno check`), live Vault secret write (`set_vault_secret`), live `admin_audit_logs` insert, dan simulasi Tripay webhook sandbox masih **belum terverifikasi** secara langsung karena `deno` CLI, `supabase` CLI, dan `.env.local` tidak berada di worktree ini.
- **Clean-Room Trust Boundary:** Perubahan ini adalah kode backend yang ditulis di fase `role-backend`; pengujian runtime / integrasi terpisah oleh `role-tester` / `role-inspektur` atau smoke-test di lingkungan dev tetap diperlukan saat kredensial dev tersedia.
- **Langkah Lanjutan:** Lanjut ke **Batch 2B** untuk menutup seluruh P0/P1 pada `supabase/functions/invoke-ai/index.ts` sekaligus memecah 2.169 baris monolith menjadi modul-modul fokus `≤ 300` baris.
