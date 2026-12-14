# Laporan Fase 7: Clean-Room Final QA & Release Readiness Review (Skincluv Lintas Fase 1–6)

- **Tanggal:** 2026-12-14
- **Peran Auditor:** `role-inspektur` & `role-security` (`strict-qa-reviewer` — mode `pre-release`, Clean-Room Audit-Only)
- **Atribusi Standar Terbuka (`2026-12-14`):** `strict-qa-reviewer` (DuoDiscover Clean-Room Trust Boundary, Audit Anti-Gaming, & Diff Allowlist Check; Trail of Bits Sharp Edges & Variant Analysis; OWASP Top 10 / CWE; Supabase Postgres Best Practices; Vercel Web Interface Guidelines).
- **Handoff Acuan:** [`docs/handoff/060-asisten-to-inspektur-security-phase7-final-qa-readiness.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/060-asisten-to-inspektur-security-phase7-final-qa-readiness.md) (`Status: done`)
- **Basis Commit Terverifikasi:** `5c13ac1` (`31` commit berurutan dari `737146b` Fase 1 hingga `5c13ac1` Fase 6F-2)

---

## 1. QA & Adversarial Review Summary

- **Verdict:** **CONDITIONAL READY** (`0 P0 Blocker`, `2 P1 High Residual RLS/RBAC Parity`, `3 P2 Medium/Ops`)
  - Aplikasi web klien, Edge Functions, dan skema migrasi sudah melewati hardening keamanan, idempotency finansial/kredit, kepatuhan UU PDP/PerBPOM/Non-Terapeutik, serta modularisasi penuh (`0` berkas produksi `> 300` baris di luar generated `database.types.ts` & dev-only `DesignSystemPage.tsx`).
  - Sebelum rilis produksi penuh, tutup dua ketidaksinkronan RLS/RBAC tersisa (`[QA-01]`, `[QA-02]`) dan jalankan **Deployment Runbook** ke Staging terlebih dahulu.
- **Diff Allowlist Check:** **PASS** — Selama sesi Fase 7, **`0` berkas produksi di `src/` maupun `supabase/` diubah**. Seluruh perubahan hanya berupa dokumen audit (`CHANGELOG.md`, Handoff `060`, Laporan `Fase 7`).
- **Test Integrity (Anti-Gaming):** **N/A (Belum Ada Suite Tes Otomatis)** — [`package.json`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/package.json) belum memiliki runner tes unit/E2E (`Vitest`/`Playwright`), sehingga tidak ada tes yang dapat di-game ataupun divalidasi secara otomatis; gerbang kualitas statis dijalankan penuh via `oxlint`, `tsc -b && vite build`, `npm audit --omit=dev`, serta inspeksi SQL & kode 3-Pass.

---

## 2. Ringkasan Audit Lintas Fase 1–6

### Pass 1 — Konkurensi, Transaksi & Kontrak Eksternal
- **Idempotency & Locking (`Migration 093`, `094`, `billing.ts`):** `deduct_coins` mengunci baris `coin_balances` dengan partial unique index `uq_coin_transactions_user_ref_ai_usage` (`23505` duplicate guard); `consume_rate_limit` memakai `pg_advisory_xact_lock`; `rollback_deduction` mewajibkan bukti transaksi sebelum refund; `process_tripay_payment` mengunci transisi `UNPAID -> PAID`.
- **Webhook & Timeout Eksternal:** [`supabase/functions/tripay-webhook/index.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/tripay-webhook/index.ts) memverifikasi HMAC-SHA256 `crypto.subtle.verify` + `X-Callback-Event: payment_status`; panggilan eksternal di `_shared/geminiProvider.ts`, `_shared/aiProviders.ts`, `_shared/searchProvider.ts`, `tripay-*`, dan `admin-system-health/externalProbes.ts` memiliki timeout dan sanitasi error.
- **CORS & Redirect:** [`supabase/functions/_shared/cors.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/_shared/cors.ts) menerapkan allowlist origin (`getCorsHeaders(req)`) dan `resolveSafeWebOrigin(req, allowLocalhost)`; `0` sisa simbol `corsHeaders` legacy di `supabase/functions/`.

### Pass 2 — Otorisasi, Invarian Bisnis & Sinkronisasi Data (`UI ➔ API ➔ DB`)
- **Granular RBAC & CS Isolation (Invarian 16):** `src/utils/adminPermissions.ts`, [`AdminRoute.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/AdminRoute.tsx), [`AdminLayout.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/AdminLayout.tsx), dan [`Migration 097`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000097_phase6b_admin_rbac_telemetry_hardening.sql) memisahkan `business_lead`, `support_agent`, `tech_lead`, `clinical_reviewer`, dan `super_admin`. Seluruh halaman pengguna & admin sudah meninggalkan kueri langsung ke `ai_request_logs` (kecuali catatan transisional `[QA-01]`).
- **Auth/PKCE & Privasi (Invarian 4, 12, 20, 21):** [`AuthCallbackPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/auth/AuthCallbackPage.tsx) membersihkan parameter token URL dengan `history.replaceState`; `useAuthStore` + `clearClientSessionArtifacts()` menyapu artefak sesi saat logout; `Migration 096` menjaga Dual-Track `tripay_invoices.user_id = NULL` saat hapus akun.
- **Dummy Leak & Schema Mirroring:** `0` `TODO`/`FIXME`/`faker`/`lorem ipsum`, `0` tautan `/pricing` aktif, `0` `window.alert`/`service_role`/`dangerouslySetInnerHTML`, serta seluruh form admin (`Pricing`, `Financials`, `Models`, `Prompts`, `Handbook`, `KnowledgeBase`, `Formulas`, `Products`, `Missions`, `TrainingDatasets`) telah menerapkan Schema Mirroring penuh.

### Pass 3 — Zero-Trust Payload, DB Constraints, Anti-Slop UI & Modularisasi
- **Database Integrity (`Migration 093`, `097`):** Semua `SECURITY DEFINER` pada `Migration 093`–`097` menyertakan `SET search_path` eksplisit (`093` `12/12`, `094` `3/3`, `095` `1/1`, `096` `2/2`, dan `097` `17/17` fungsi aktif yang diperiksa baris per baris; kemunculan tambahan pada grep berasal dari komentar dokumentasi). Constraint DB menjaga `universal_ai` & `face_validation` (Invarian 1–2), harga berbayar (`> 0`), serta `missions` (`coin_reward > 0`, `target_count > 0`, `cooldown_hours > 0`).
- **Modularisasi `<= 300` Baris:** `0` berkas produksi `.ts`/`.tsx` `> 300` baris di `src/` maupun `supabase/functions/`.
- **Kosakata Non-Terapeutik & Kanonikal (Invarian 13, 19, 23):** Kemunculan frase medis pada pemindaian `src/pages/` & `src/components/` hanya berada pada klausul penyangkalan negatif resmi di [`TermsPage.tsx:31`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/public/TermsPage.tsx#L31), [`PublicLayout.tsx:273`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/PublicLayout.tsx#L273), [`landingData.ts:44-45`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/landing/landingData.ts#L44), [`LandingTrustAndFaqSection.tsx:106`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/landing/LandingTrustAndFaqSection.tsx#L106), [`medicalDisclaimerClauses.tsx:43-57`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/legal/medicalDisclaimerClauses.tsx#L43), dan [`termsClauses.tsx:68`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/legal/termsClauses.tsx#L68).
- **Verifikasi Toolchain & Keamanan Statis pada `5c13ac1`:**
  - `npm run lint` (`oxlint`): `Found 0 warnings and 0 errors.` (`74ms`, `355` files, `104` rules).
  - `npm run build` (`tsc -b && vite build`): `✓ 2183 modules transformed.`, `✓ built in 1.66s`, `PWA v1.3.0` (`precache  109 entries (3023.73 KiB)`), `NO_DECLARATION_ARTIFACT_OK`.
  - `npm audit --omit=dev --json`: `{"info":0,"low":0,"moderate":0,"high":0,"critical":0,"total":0}`.
  - Semua link `target="_blank"` memakai `rel="noopener noreferrer"`.

---

## 3. Temuan Terverifikasi (`[QA-01]`–`[QA-05]`)

- **[P1] `[QA-01]` Kebijakan RLS Transisional `ai_request_logs` & `ai_feedback` Masih Membuka Akses `SELECT` Langsung ke `business_lead` / Staf**
  - **Location:** [`supabase/migrations/20240001000097_phase6b_admin_rbac_telemetry_hardening.sql:516-529`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000097_phase6b_admin_rbac_telemetry_hardening.sql#L516-L529)
  - **Evidence:** `ai_logs_admin_select_all` & `Admins can view all feedback` menggunakan `USING (public.has_ai_hub_role() OR public.has_business_role())`.
  - **Reproduction / Exploit:** 1. Login dengan akun ber-role `business_lead` atau `clinical_reviewer`. 2. Panggil endpoint PostgREST `/rest/v1/ai_request_logs?select=input_summary,output_summary,raw_output` langsung memakai JWT pengguna. 3. Data mentah percakapan/ringkasan terbaca meski UI (`AdminFinancialsPage`, `AdminLogsPage`) sudah pindah ke RPC ter-sanitasi (`get_admin_financial_summary`, `admin_get_ai_request_logs`).
  - **Variant Sweep:** Diperiksa seluruh `src/` dengan grep — `0` file frontend kini memanggil `.from('ai_request_logs')` atau `.from('ai_feedback')` untuk admin.
  - **Recommended Fix:** Cabut `OR public.has_business_role()` dan kunci SELECT langsung `ai_request_logs` / `ai_feedback` hanya untuk `is_super_admin()` (atau `has_ai_hub_role()` teraudit bila memang diperlukan server), pada `Migration 098`.

- **[P1] `[QA-02]` Ketidaksinkronan RBAC Antara UI `App.tsx` (`governance`) dan RLS/Edge (`tech_lead`) pada Dataset & System Health**
  - **Location:** [`src/App.tsx:198-202`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/App.tsx#L198-L202), [`Migration 097:435-440`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000097_phase6b_admin_rbac_telemetry_hardening.sql#L435-L440), dan [`supabase/functions/admin-system-health/index.ts:53-55`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/admin-system-health/index.ts#L53-L55)
  - **Evidence:**
    - `App.tsx:201` membatasi `/admin/training/datasets` ke `roleGroup="governance"` (`super_admin`/`admin`), tetapi `Migration 097:436-440` masih memberikan `FOR ALL` kepada `public.has_tech_config_role()` (`tech_lead`) di tabel `ai_training_datasets`.
    - `App.tsx:200` menempatkan `/admin/system-health` di `roleGroup="governance"`, sedangkan `admin-system-health/index.ts:53-55` memeriksa `has_role('tech_lead')`.
  - **Reproduction / Exploit:** 1. Akun `tech_lead` ditolak di UI `/admin/training/datasets`, namun dapat langsung memanggil `/rest/v1/ai_training_datasets` (karena belum ada de-identifikasi PII di server) dan memanggil `POST /functions/v1/admin-system-health`.
  - **Variant Sweep:** Rute admin lain (`business`, `users`, `config`, `ai_hub`) di `App.tsx:165-195` sudah selaras dengan helper `Migration 097`.
  - **Recommended Fix:** Pada `Migration 098`, persempit `ai_training_admin_all` ke `public.is_super_admin()`, serta selaraskan `admin-system-health` (`has_role('super_admin')` atau kembalikan rute UI `/admin/system-health` ke `config` sesuai kebijakan operasi tim Anda).

- **[P2] `[QA-03]` Sisa Kecil CSS `rgba(...)`, Anotasi `: any` / `as any`, dan Enum `'openrouter'`**
  - **Location:** [`admin-financials.css:194,635,889,891,973`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/admin-financials.css#L194), [`admin-models.css:133`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/admin-models.css#L133), [`src/types/database.ts:33`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/types/database.ts#L33), dan `12` baris `: any`/`as any` di [`useChatStream.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useChatStream.ts#L219), [`faceScanBenchmarkValidator.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/lib/faceScanBenchmarkValidator.ts#L84), [`chatbotPersistence.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/lib/chatbotPersistence.ts#L222), [`RegisterPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/auth/RegisterPage.tsx#L57), [`LoginPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/auth/LoginPage.tsx#L56), [`ResetPasswordPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/auth/ResetPasswordPage.tsx#L92), serta [`faceScanHelpers.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/faceScanHelpers.ts#L190).
  - **Recommended Fix:** Ganti ke token CSS Cluv (`var(--cluv-*)`), hapus `'openrouter'` di `AiProvider`, dan ubah ke `unknown` + type narrowing pada **Batch 7A**.

- **[P2] `[QA-04]` Dokumentasi `docs/project-map.md` Kedaluwarsa, Handoff `013` Menunggu Copy Landing, & Nihil Automated Test Runner**
  - **Location:** [`docs/project-map.md:3-4`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/project-map.md#L3), [`docs/handoff/013-inspektur-to-frontend-dummy-cleanup-and-landing.md:6`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/013-inspektur-to-frontend-dummy-cleanup-and-landing.md#L6), [`package.json`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/package.json).
  - **Recommended Fix:** Segarkan `docs/project-map.md` di Batch 7A; tambahkan Vitest smoke/invariant suite sebagai prioritas pasca-rilis atau gerbang pra-prod.

- **[P2] `[QA-05]` Artefak Backend Belum Push/Deploy & Producer RPC `record_market_correlation` / `record_formula_cache_hit` Belum Dipanggil**
  - **Location:** `supabase/migrations/20240001000093..97_*.sql`, `supabase/functions/*`, [`src/types/database.types.ts:2054,2077`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/types/database.types.ts#L2054).
  - **Evidence:** Hasil grep di `supabase/functions/` & `src/` menunjukkan `0` pemanggilan `record_market_correlation` maupun `record_formula_cache_hit`.
  - **Recommended Fix:** Ikuti Deployment Runbook di bawah untuk push migrasi & deploy fungsi; jadwalkan wiring non-blocking `record_market_correlation` & `record_formula_cache_hit` di pipeline `invoke-ai` bila fitur matriks korelasi ingin terisi otomatis.

---

## 4. Deployment Runbook (Staging → Produksi)

> ⚠️ Selalu jalankan di **Staging (`dev`) terlebih dahulu**, verifikasi *Smoke Test*, baru ulangi langkah yang sama untuk **Produksi (`prod`)**.

### Langkah 1 — Push Migrasi Database (`Migration 093` → `097`)
Daftar migrasi yang menunggu push:
1. `supabase/migrations/20240001000093_phase1_security_and_integrity_hardening.sql`
2. `supabase/migrations/20240001000094_phase2b_ai_idempotency_and_rate_limit.sql`
3. `supabase/migrations/20240001000095_phase4b1_dashboard_missions_wib.sql`
4. `supabase/migrations/20240001000096_phase5d_uupdp_privacy_hardening.sql`
5. `supabase/migrations/20240001000097_phase6b_admin_rbac_telemetry_hardening.sql`

```bash
# Staging
npm run db:link:dev
npm run db:push

# Produksi (hanya setelah smoke test staging lulus)
# npm run db:link:prod
# npm run db:push
```

### Langkah 2 — Konfigurasi Secrets Edge Functions & Variabel Frontend
Pastikan seluruh variabel yang dibaca runtime tersedia di Supabase Edge Secrets (`supabase secrets set ...`) maupun Vault (`admin-set-api-key`):
- **Edge Functions (`Deno.env`):** `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (otomatis di Supabase), `APP_BASE_URL`, `ALLOWED_ORIGINS`, `TRIPAY_API_KEY`, `TRIPAY_PRIVATE_KEY`, `TRIPAY_MERCHANT_CODE`, `TRIPAY_SANDBOX` (`'true'` untuk staging, `'false'` untuk prod), `TRIPAY_DEFAULT_CUSTOMER_PHONE`.
- **AI & Search Keys (Vault via Admin Vault atau Env Fallback `AI_KEY_<SECRET_NAME>`):** key Gemini (`gemini_api_key` / `gemini`), Tavily, serta fallback Claude/Groq sesuai entri aktif `model_configs.api_key_secret`.
- **Frontend Vite Build Env (`.env` / CI):** `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_SUPPORT_WHATSAPP_NUMBER`, serta opsional `VITE_APK_VERSION` dan `VITE_APK_SIZE`.

### Langkah 3 — Deploy Seluruh 6 Edge Functions (`supabase/config.toml`)
```bash
supabase functions deploy invoke-ai
supabase functions deploy tripay-invoice
supabase functions deploy tripay-check-status
supabase functions deploy admin-set-api-key
supabase functions deploy admin-system-health
# tripay-webhook memverifikasi HMAC-SHA256 X-Callback-Signature, wajib --no-verify-jwt
supabase functions deploy tripay-webhook --no-verify-jwt
```

### Langkah 4 — Live Staging Smoke-Test Checklist
1. **Auth PKCE & Logout Hygiene:** Login & Reset Password lewat `/auth/callback` → pastikan query `?code=`/`token_hash` bersih dari URL via `history.replaceState` dan logout menghapus `skincluv-auth`, `supabase-cache`, serta notifikasi tercache.
2. **Face Assessment & Idempotency:** Upload foto non-wajah → `face_validation` menolak dengan **`0` kredit terpotong**; upload wajah valid 2x identik dalam 48 jam → cache hit (`is_repeat = true`, bebas pemotongan ganda, tidak mencemari grafik tren).
3. **Chatbot SSE & UU PDP Memory Revoke:** Kirim pesan chatbot → verifikasi progres tahapan + token streaming tampil real-time; matikan *Memory Consent* dan pastikan `user_clinical_memories` + `chat_session_summaries` terhapus atomik.
4. **Checkout & Webhook Tripay:** Uji transaksi sandbox di `/checkout` → verifikasi callback `tripay-webhook` menolak signature palsu (`401`/`403`), menerima signature sah, dan mengaktifkan paket tanpa double-settlement saat status `PAID` dipanggil ulang.
5. **Privasi Hapus Akun Dual-Track:** Hapus akun dummy → verifikasi objek Storage `face-images`, riwayat chat/scan terhapus, sementara baris `tripay_invoices` tersisa dengan `user_id = NULL`.
6. **Matriks RBAC Portal Admin:** Uji login sebagai `support_agent` (hanya lihat `/admin/users` tanpa `avatar_url`), `clinical_reviewer` (hanya AI Hub & `/admin/logs`), `business_lead` (Finansial, Transaksi, Pricing, Intelijen Pasar), `tech_lead`, dan `super_admin` (`AdminSystemHealthPage` probe live, Audit Logs, serta Training Datasets setelah Batch 7A).

---

## 5. Batas Verifikasi Jujur (*Epistemic Honesty*)

1. Seluruh hasil Fase 7 bersumber dari audit statis Clean-Room (`0` suntingan di `src/` / `supabase/`), linter `oxlint`, compiler `tsc -b`, bundler `vite build`, dan `npm audit --omit=dev` pada mesin lokal.
2. Pengujian runtime langsung terhadap Supabase PostgreSQL/RLS live, eksekusi Deno Edge Functions, webhook Tripay live, serta interaksi browser multi-role tetap menunggu Anda menjalankan **Deployment Runbook Staging** di atas karena tidak adanya `.env.local`, `supabase` CLI, dan `deno` CLI secara lokal.
