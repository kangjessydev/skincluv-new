# Handoff: role-asisten → role-backend, role-security (Audit Fase 2 — Edge Functions & Shared Modules)

- **Dari:** role-asisten
- **Untuk:** role-backend, role-security (Mode Audit-Only / Read-Only)
- **Tanggal:** 2026-12-12
- **Status:** done  <!-- open → accepted → done | rejected -->
- **Diselesaikan di:** [`docs/reports/2026-12-12-backend-security-phase2-edge-audit.md`](../reports/2026-12-12-backend-security-phase2-edge-audit.md) (Mode Audit-Only / Read-Only aktif via `.agents/.readonly-session`)
- **Prioritas:** tinggi

## Masalah / kebutuhan
Setelah Fase 1 (Database, Migrations, RLS, RPC, & TypeScript Schema Sync) selesai di-harden pada commit `737146b`, seluruh layer server-side Edge Functions dan shared providers perlu diaudit secara menyeluruh dalam Mode Audit-Only (Read-Only) terhadap ancaman keamanan OWASP Top 10 / CWE, celah race/idempotency transaksi AI Credits & Tripay, kebocoran data lintas-tenant (IDOR), kepatuhan regulasi/invarian Skincluv (Invarian 1–23), sinkronisasi kontrak FE ↔ BE, serta kesehatan tipe TypeScript / ukuran God-File.

## Cakupan & Bukti Referensi
- **5 Edge Functions:**
  - `supabase/functions/invoke-ai/index.ts` (2.169 baris)
  - `supabase/functions/tripay-invoice/index.ts` (168 baris)
  - `supabase/functions/tripay-webhook/index.ts` (81 baris)
  - `supabase/functions/tripay-check-status/index.ts` (147 baris)
  - `supabase/functions/admin-set-api-key/index.ts` (183 baris)
- **3 Shared Modules & Konfigurasi:**
  - `supabase/functions/_shared/cors.ts` (15 baris)
  - `supabase/functions/_shared/aiProviders.ts` (482 baris)
  - `supabase/functions/_shared/searchProvider.ts` (435 baris)
  - `supabase/config.toml` (`[functions.*]`), `supabase/functions/tsconfig.json`, `supabase/functions/deno.d.ts`
- **Caller Frontend & RPC Kontrak Terkait:**
  - `src/hooks/useInvokeAI.ts`, `src/pages/app/CheckoutPage.tsx`, `src/pages/app/PaymentSuccessPage.tsx`, `src/pages/admin/AdminModelsPage.tsx`, `src/pages/admin/AdminTransactionsPage.tsx`
  - RPC PostgreSQL: `deduct_coins`, `deduct_quota`, `rollback_deduction`, `process_tripay_payment`, `get_decrypted_secret`, `set_vault_secret`, `is_admin`, `has_role`, `get_chatbot_user_context`, `get_chatbot_scans_by_period`, `match_clinical_condition_rules`, `record_mission_progress`, `ingest_ingredient_scan_knowledge`.

## Tindakan yang disarankan
1. Aktifkan kunci read-only mekanis (`npx --yes github:kangjessydev/kruai lock-readonly`) sebelum penyusunan laporan audit.
2. Lakukan audit statis baris-demi-baris + jalankan pemeriksaan tipe TypeScript (`npx tsc -p supabase/functions/tsconfig.json --noEmit`), linter (`npx oxlint supabase/functions/`), dan cek ketersediaan CLI `deno`.
3. Dokumentasikan seluruh temuan berbasis `file:line`, klasifikasi `[BE-XX]`/`[SEC-XX]`/`[COMP-XX]`/`[ARCH-XX]`, severity `P0`–`P2`, referensi OWASP/CWE/Invarian, skenario kegagalan/eksploitasi, dan opsi perbaikan ke `docs/reports/2026-12-12-backend-security-phase2-edge-audit.md`.
4. Cantumkan keterbatasan verifikasi secara jujur (apa yang belum bisa diuji tanpa CLI `deno` / live Vault / live Tripay sandbox).

## Di luar cakupan
- **DILARANG KERAS** mengubah satu baris kode pun di `src/` maupun `supabase/`.
- Tidak melakukan deployment atau eksekusi ke environment remote DEV/PROD.

## Kriteria selesai
- `.agents/.readonly-session` aktif selama fase audit dan terbukti `0` file kode/migrasi berubah via `git diff --name-only` & `git status --short`.
- Laporan audit tersimpan lengkap di `docs/reports/2026-12-12-backend-security-phase2-edge-audit.md` dan status handoff ini ditutup menjadi `done`.

## Disetujui user
ya
