# Laporan Fase 6 Batch 6B: Hardening Database Admin (`Migration 097`) & Edge Function `admin-system-health`

- **Tanggal:** 2026-12-13
- **Peran Pelaksana:** `role-backend` & `role-database` (koordinasi `role-asisten`)
- **Handoff Acuan:** [`docs/handoff/052-asisten-to-backend-db-phase6b-admin-db-hardening-health.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/052-asisten-to-backend-db-phase6b-admin-db-hardening-health.md) (`Status: done`)
- **Commit Dasar:** `bc3a591` (*fix(public): phase 6 batch 6a-2 modular legal pages & uu pdp compliance*)
- **Cakupan Temuan yang Ditutup (Lapisan DB & Edge Function):** `[ADM-03]`, `[ADM-04]`, `[ADM-05]`, `[ADM-06]`, `[ADM-07]`, `[ADM-08]`, `[ADM-09]`, `[ADM-13]`, `[ADM-14]`, `[ADM-15]`, `[ADM-16]`, `[ADM-19]`, `[ADM-20]`.

---

## 1. Ringkasan Pekerjaan & Artefak Perubahan

### A. Database Hardening (`Migration 097`)
Berkas: [`supabase/migrations/20240001000097_phase6b_admin_rbac_telemetry_hardening.sql`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000097_phase6b_admin_rbac_telemetry_hardening.sql)

1. **6 Helper RBAC Granular (1:1 dengan `src/components/admin/AdminRoute.tsx`):**
   - `is_super_admin()`, `has_business_role()`, `has_users_crm_role()`, `has_tech_config_role()`, `has_ai_hub_role()`, dan `has_any_staff_role()` (`STABLE SECURITY DEFINER`, `SET search_path = public, pg_temp`, `REVOKE ALL FROM PUBLIC, anon`).
2. **Database `CHECK` Constraints & Pembersihan Invarian 15:**
   - `subscription_tiers`: `chk_subscription_tiers_non_negative_price`, `chk_subscription_tiers_paid_positive_price` (`slug = 'free' OR price_idr > 0`), `chk_subscription_tiers_free_active` (`slug <> 'free' OR is_active = true`).
   - `ai_features`: `chk_ai_features_paid_positive_cost` (`slug IN ('face_validation', 'universal_ai') OR credit_cost >= 1`).
   - `model_configs`: `chk_model_configs_active_supported_provider` (`is_active = false OR provider IN ('google', 'anthropic', 'groq')`).
   - `skincluv_handbook`: membersihkan teks `'0-Credit'` dan `'5-Credits'` hardcoded pada entri `slug = 'face_scan'`.
3. **Trigger Audit Otomatis (`trg_audit_admin_table_mutation`):**
   - Terpasang idempoten pada 14 tabel admin (`subscription_tiers`, `quota_configs`, `ai_features`, `provider_deposits`, `ai_providers`, `model_configs`, `prompt_versions`, `skincluv_handbook`, `skincare_ingredients`, `skincare_product_formulas`, `ingredient_interactions`, `clinical_condition_rules`, `products`, `missions`).
   - Lewati otomatis (`no-op`) saat `auth.uid() IS NULL` atau pemanggil bukan staf (aman untuk migrasi, `service_role`, dan background enrichment).
4. **Penyelarasan RLS Policy:**
   - Menambahkan `products_admin_select_all` (`has_tech_config_role()`) sehingga produk nonaktif tetap muncul di portal admin (`[ADM-09]`).
   - Membuka akses CRUD Knowledge Hub (`skincluv_handbook`, `skincare_ingredients`, `skincare_product_formulas`, `ingredient_interactions`, `clinical_condition_rules`) dan baca `model_configs`/`prompt_versions`/`ai_request_logs`/`ai_feedback` bagi `clinical_reviewer` (`has_ai_hub_role()`, `[ADM-13]`).
   - Mempersempit tabel bisnis (`tripay_invoices`, `subscription_tiers`, `quota_configs`, `ai_features`, `provider_deposits`, `ai_providers`, `market_skin_product_correlations`) ke `has_business_role()` dan `admin_audit_logs` ke `is_super_admin()`, sambil mempertahankan izin transisional `has_business_role()` pada `ai_request_logs` sampai `Batch 6D-1`.
5. **Hardening 6 RPC Eksisting & 4 RPC Baru:**
   - Hardening: `admin_manual_settle_invoice` (wajib `notes >= 3`, tolak non-`UNPAID`, `has_business_role()`), `admin_manual_create_and_settle_pass` (tolak `'free'` & tier nonaktif), `admin_adjust_user_coins` (`effective_amount` nyata di `coin_transactions`, tolak pengurangan di saldo `0`), `cs_get_customer_summary` (query aktif langsung & cegah status `'expired'` palsu pada user gratis), `get_market_intelligence_stats` (`is_active = true`, `ai_feedback`, eksklusi `[BG:%`/`[ADMIN:%`), dan `get_market_correlations`.
   - Baru:
     - `cs_list_customers(...)` — Direktori CS terpaginasi + KPI global bebas `avatar_url`/data biometrik untuk `support_agent` & tim CRM (`[ADM-05]`).
     - `admin_get_ai_request_logs(...)` — Telemetri & diagnostik error aman tanpa `input_summary`/`output_summary`, join `ai_feedback`, dan flag background job (`[ADM-06]`, `[ADM-16]`).
     - `get_admin_financial_summary(...)` — Agregasi kas `PAID` (`paid_at`), akrual `cost_usd`, kurs WAC eksklusif `credited_amount_usd > 0`, runway USD vs Token terpisah, breakdown per fitur, & seri harian WIB (`[ADM-03]`, `[ADM-10]`).
     - `admin_get_health_telemetry_24h()` — Agregat log AI 24 jam & faktur untuk `admin-system-health` (`[ADM-08]`).

### B. Edge Functions & Gateway Config
1. [`supabase/functions/admin-system-health/`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/admin-system-health/index.ts):
   - Dipecah ke 4 berkas modular `<= 280` baris (`index.ts` `119`, `types.ts` `89`, `infraProbes.ts` `176`, `externalProbes.ts` `280`).
   - Digerbang JWT + `has_role('tech_lead')`; menguji DB (`ai_features`), Storage (`getBucket('face-images')` & `'app-releases'` tanpa `.list()`), Google Gemini (`v1beta/models`), Tavily (`/usage`), dan Tripay (`/merchant/payment-channel`); menghapus OpenRouter.
2. [`supabase/functions/tripay-check-status/index.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/tripay-check-status/index.ts) (`223` baris): Memperketat cek inspeksi faktur lintas pengguna ke `has_role('business_lead')`.
3. [`supabase/config.toml`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/config.toml): Mendaftarkan `[functions.admin-system-health]` (`verify_jwt = true`).

### C. Kontrak & Tipe
- [`src/types/database.types.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/types/database.types.ts) (menjaga `ai_providers.billing_type` transisional hingga `AdminFinancialsPage` diperbarui pada Batch 6D-1), [`docs/contract/database-schema.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/contract/database-schema.md), [`docs/contract/api-specs.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/contract/api-specs.md), dan [`CHANGELOG.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/CHANGELOG.md).

---

## 2. Verifikasi Statis & Diff Allowlist Check

Seluruh pemeriksaan statis berikut dijalankan pada status akhir Batch 6B (dicatat pada log verifikasi eksekusi):
- **Ukuran Berkas (`wc -l <= 300`):** Seluruh `5` berkas Edge Function baru/diubah berukuran `89–280` baris.
- **Anti-Any & Guardrails:** `0` pemakaian `: any` / `as any`, `0` referensi OpenRouter, dan `0` `storage.from('face-images').list()` pada berkas Batch 6B.
- **Audit Statis SQL (`Migration 097`):** Pasangan dollar-quote seimbang, seluruh fungsi `SECURITY DEFINER` menyertakan `SET search_path` eksplisit serta `REVOKE ... FROM PUBLIC, anon` + `GRANT EXECUTE`, dan `admin_get_ai_request_logs` tidak memproyeksikan `input_summary`, `output_summary`, maupun `raw_output` mentah.
- **Linter & Build (`npm run lint` & `npm run build`):** `oxlint` lulus dengan `0 warnings and 0 errors`, dan `tsc -b && vite build` selesai kode `0` tanpa artefak deklarasi nyasar.
- **Diff Allowlist Check (`git status --short`):** Hanya berisi berkas cakupan Batch 6B (belum di-commit agar dapat direview pengguna).

---

## 3. Batas Verifikasi Jujur (*Epistemic Honesty*)

1. Lingkungan lokal tidak memiliki `.env.local`, CLI `supabase`, maupun CLI `deno`, sehingga:
   - `Migration 096` (Batch 5D) dan `Migration 097` (Batch 6B) **belum dijalankan ke database remote (`supabase db push`)**.
   - Edge Function `admin-system-health` baru dan pembaruan `tripay-check-status` **belum di-typecheck oleh Deno runtime ataupun di-deploy (`supabase functions deploy`)**.
   - Eksekusi live atas 4 RPC baru, trigger audit 14 tabel, dan probe HTTP eksternal ke Gemini/Tavily/Tripay menunggu eksekusi push/deploy di lingkungan Supabase target.
