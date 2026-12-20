# Kontrak Skema Database Skincluv (Single Source of Truth)

_Terakhir disinkronkan: 2026-12-20 | Cakupan Migrasi: `20240001000001` s.d. `20240001000103`_  
_Rujukan Wajib: [AGENTS.md](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/AGENTS.md) (23 Invarian & Anti-Schema Drift) · [docs/conventions.md](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/conventions.md)_

> **Aturan Mutlak:** Seluruh perubahan tabel, kolom, view, RLS, atau payload JSONB RPC **WAJIB** memperbarui dokumen ini, [src/types/database.types.ts](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/types/database.types.ts), dan [src/types/database.ts](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/types/database.ts) dalam fase yang sama.

---

## 1. Inventaris Tabel Publik (43 Tabel + 1 Arsip)

### A. Identitas, Profil, Privasi & RBAC
| Tabel | Kunci Utama & Relasi Inti | Kebijakan RLS Aktif | Catatan Penting |
|---|---|---|---|
| `profiles` | `id` → `auth.users(id) CASCADE` | `SELECT`, `INSERT` (`profiles_insert_own`, `101`), `UPDATE` own (`auth.uid() = id`); Admin `SELECT` (`is_admin()`). `profiles_admin_update` dicabut (`101`) | Menyimpan `chatbot_memory_consent` & hierarki `chatbot_*_consent` (`045`, `057`). Tidak punya kolom `skin_type`. |
| `skin_profiles` | `user_id` → `profiles(id) CASCADE` | `SELECT`, `INSERT`, `UPDATE` own (`auth.uid() = user_id`) | 1 baris aktif per user (`skin_profiles_active_unique`). Menyimpan `skin_type` & `skin_concerns`. |
| `user_roles` | `user_id` → `auth.users(id) CASCADE`, `granted_by` → `auth.users(id) SET NULL` | `SELECT` own; Admin `SELECT` (`is_admin()`). Write via RPC saja | Role valid: `admin`, `super_admin`, `tech_lead`, `business_lead`, `support_agent`, `clinical_reviewer`. |
| `contact_messages` | `user_id` → `auth.users(id) SET NULL` | **INSERT anon langsung ditutup (`103`)** (publik via Edge Function `submit-contact` + `service_role`); Staff CRM `SELECT`/`UPDATE` (`has_users_crm_role()`); Super Admin `DELETE` (`is_super_admin()`) | Form kontak publik `/contact` (`087`). Kolom `admin_notes`/`updated_at` serta index `(status, created_at DESC)` & `(lower(email), created_at DESC)` ditambahkan di `103`. |

### B. Pemindaian AI, Chatbot & Knowledge Base
| Tabel | Kunci Utama & Relasi Inti | Kebijakan RLS Aktif | Catatan Penting |
|---|---|---|---|
| `face_scans` | `user_id` → `profiles(id) CASCADE` | `SELECT`, `INSERT`, `DELETE` own | Kolom idempotency (`image_content_hash`, `analysis_version`, `is_repeat` dari `064`). `is_repeat = true` dikecualikan dari tren. |
| `ingredient_scans` | `user_id` → `profiles(id) CASCADE` | `SELECT`, `INSERT`, `DELETE` own (`093`) | Pemindaian komposisi & skor keamanan kosmetik. |
| `chat_sessions` | `user_id` → `profiles(id) CASCADE` | `SELECT`, `INSERT`, `UPDATE`, `DELETE` own | Memiliki `last_activity` & `updated_at` (`005`, `018`, `093`). |
| `chat_messages` | `session_id` → `chat_sessions(id) CASCADE`, `user_id` → `profiles(id) CASCADE` | `SELECT`, `INSERT`, `DELETE` terikat kepemilikan `chat_sessions.user_id = auth.uid()` (`093`) | Kolom aktif: `role` (`'user'|'assistant'`), `content`, `metadata` (reference-only, Invarian 11). `user_id DEFAULT auth.uid()`. |
| `chat_session_summaries` | `session_id` → `chat_sessions(id) CASCADE`, `user_id` → `auth.users(id) CASCADE` | `SELECT`, `DELETE` own | Ringkasan lintas sesi ≤ 700 karakter (`046`), ditulis `service_role`. |
| `user_clinical_memories` | `user_id` → `profiles(id) CASCADE` | `SELECT`, `INSERT`, `UPDATE`, `DELETE` own (`093`); **tidak ada akses admin** | Isolasi UU PDP No. 27/2022 (`038` mencabut akses admin, `093` memulihkan `DELETE` pemilik). |
| `skincluv_handbook` | `slug` `UNIQUE` | Public `SELECT` (`is_published = true`); AI Hub `ALL` (`has_ai_hub_role()`, `097`) | Ontologi produk anti-halusinasi dengan `what_it_is_not` (`067`, diselaraskan Invarian 15/19/23 di `093`, `097`). Trigger audit admin (`097`). |
| `skincare_ingredients` | `canonical_name` `UNIQUE` | Public `SELECT`; AI Hub `ALL` (`has_ai_hub_role()`, `097`) | Kamus bahan aktif + flag regulasi BPOM (`is_drug_only`, `is_banned_substance`, `photosensitizing`, `pregnancy_safe`, `usage_time`). Trigger audit admin (`097`). |
| `skincare_product_formulas` | `formula_hash` `UNIQUE` | Authenticated `SELECT`; AI Hub `ALL` (`has_ai_hub_role()`, `097`) | Semantic formula cache & `scan_hit_count`. Trigger audit admin (`097`). |
| `products` | `id` | Authenticated `SELECT` (`is_active = true`); Tech/Admin `SELECT` all, `INSERT`, `UPDATE` (`has_tech_config_role()`, `097`) | Katalog produk rekomendasi (`organic`, `affiliate`, `endorse`). Kebijakan `products_admin_select_all` (`097`) memulihkan produk nonaktif + trigger audit. |
| `ingredient_interactions` | Pasangan case-insensitive `UNIQUE` | Public `SELECT`; AI Hub `ALL` (`has_ai_hub_role()`, `097`) | Matriks deterministik kontraindikasi antar bahan (Invarian 6) + trigger audit (`097`). |
| `clinical_condition_rules` | `(condition_flag, ingredient_category)` `UNIQUE` | Public `SELECT`; AI Hub `ALL` (`has_ai_hub_role()`, `097`) | Matriks deterministik kondisi kulit × kategori bahan (Invarian 6) + trigger audit (`097`). |
| `skincluv_knowledge_cache` | `query_hash` `UNIQUE` | `SELECT` (`expires_at > now()`) | Cache pencarian web Tavily ber-TTL 7 hari (`047`). |
| `market_skin_product_correlations` | `(skin_concern, product_name, source_feature)` `UNIQUE` | Business `ALL` only (`has_business_role()`, `097`) | Statistik agregat tanpa PII; diakses via RPC `get_market_correlations()`. |

### C. Konfigurasi AI, Telemetri & Keuangan Akrual
| Tabel | Kunci Utama & Relasi Inti | Kebijakan RLS Aktif | Catatan Penting |
|---|---|---|---|
| `ai_features` | `slug` `UNIQUE` | Authenticated `SELECT`; Business `UPDATE` (`has_business_role()`, `097`) | **Invarian 1, 2, 23:** `chk_universal_ai_active`, `chk_face_validation_zero_cost` (`081`), `chk_ai_features_paid_positive_cost` (`097`), trigger proteksi delete (`084`) & audit (`097`). |
| `prompt_versions` | `(feature_id, version)` `UNIQUE` | AI Hub `SELECT` (`has_ai_hub_role()`); Tech `INSERT`/`UPDATE` (`has_tech_config_role()`, `097`) | Trigger `trg_enforce_single_active_prompt_version` (`090`) & audit admin (`097`). |
| `model_configs` | `feature_id` → `ai_features(id) CASCADE` | AI Hub `SELECT` (`has_ai_hub_role()`); Tech `INSERT`/`UPDATE` (`has_tech_config_role()`, `097`) | `chk_model_configs_active_supported_provider` (`google`/`anthropic`/`groq` saat aktif, `097`), trigger `trg_enforce_single_active_model_config` (`090`) & audit (`097`). `100` meng-upgrade model aktif ke `gemini-3.1-flash-lite` (`face_validation`) & `gemini-3.5-flash-lite` (`ingredient_scan`, `chatbot`, `face_analysis`); `101` menyetel `thinking_level: "high"` (tanpa `thinking_budget`) pada `face_analysis` & `max_tokens: 2048` pada `chatbot`. |
| `search_providers` | `name` `UNIQUE` | RLS aktif tanpa policy publik (`service_role` only) | Konfigurasi Tavily/Brave (`048`). |
| `ai_request_logs` | `user_id` → `profiles(id) CASCADE`, `feature_id`, `prompt_version_id`, `model_config_id`, `provider_id` | `SELECT` own; Super Admin `SELECT` (`is_super_admin()`, `098`). **Zero client `UPDATE` (`093`)** | Sumber biaya akrual (`cost_usd`, `input_tokens`, `output_tokens`, `tokens_used`). Staf membaca ringkasan ter-sanitasi via `admin_get_ai_request_logs()` agar prompt/output UU PDP tidak bocor. |
| `ai_feedback` | `(log_id, user_id)` `UNIQUE` | `ALL` own; Super Admin `SELECT` (`is_super_admin()`, `098`) | Ledger feedback terpisah dari `ai_request_logs` (`081`). |
| `ai_training_datasets` | `source_log_id` → `ai_request_logs(id) SET NULL` | Super Admin `ALL` (`is_super_admin()`, `098`) | Exemplar benchmark & kurasi training terbatas `governance` (`032`, `085`, `098`). |
| `ai_providers` | `id` `PK` (`google`, `groq`, `deepseek`, `openrouter`, `anthropic`, `openai`, `tavily`) | Tech/Business `SELECT`; Business `ALL` (`097`) | Master vendor AI & Search (`category`, `billing_type`) + trigger audit (`097`). |
| `provider_deposits` | `provider_id` → `ai_providers(id) RESTRICT` | Business `ALL` (`has_business_role()`, `097`) | Catatan deposit prabayar (`effective_rate_idr` generated column) + trigger audit (`097`). |
| `rate_limit_log` | `user_id` → `profiles(id) CASCADE` | RLS aktif (`service_role` only) | Rate limiting gateway AI atomik via `consume_rate_limit` (`005`, `094`). |

### D. Langganan, Kuota, Credits, Misi & Pembayaran
| Tabel | Kunci Utama & Relasi Inti | Kebijakan RLS Aktif | Catatan Penting |
|---|---|---|---|
| `subscription_tiers` | `slug` `UNIQUE` | Public `SELECT` (`078`); Business `INSERT`, `UPDATE` (`has_business_role()`, `097`) | `chk_subscription_tiers_*` (`price_idr >= 0`, tier berbayar `> 0`, `free` wajib aktif, `097`) + trigger audit (`097`). |
| `subscriptions` | `user_id` → `profiles(id) CASCADE`, `tier_id` → `subscription_tiers(id)` | `SELECT` own; Admin `SELECT` | Status `active` / `expired` / `cancelled`. |
| `quota_configs` | `(tier_id, feature_id)` `UNIQUE` | Public `SELECT` (`078`); Business `INSERT`, `UPDATE` (`has_business_role()`, `097`) | `-1` = unlimited; `0` = ditolak (`093`) + trigger audit (`097`). |
| `quota_usage` | `(user_id, feature_id, subscription_id)` `UNIQUE` | `SELECT` own | Direset per perpanjangan/upgrade pass (`063`, `093`). |
| `coin_balances` | `user_id` `UNIQUE` → `profiles(id) CASCADE` | `SELECT` own; Admin `SELECT`. Write via RPC only | Kolom `balance >= 0`; UI memakai label **AI Credits** (Invarian 23). |
| `coin_transactions` | `user_id` → `profiles(id) CASCADE` | `SELECT` own; Admin `SELECT`. Write via RPC only | Kolom aktual: `id, user_id, amount, type ('mission_reward'|'ai_usage'|'admin_adjustment'), reference_id, notes, created_at`. Unique `(user_id, reference_id)` where not null (`049`). |
| `missions` | `slug` `UNIQUE` | Authenticated `SELECT` (`is_active = true`); Tech `SELECT`, `INSERT`, `UPDATE` (`has_tech_config_role()`, `097`) | Tipe: `daily`, `weekly`, `one_time`, `streak`, `social` + trigger audit (`097`). |
| `user_missions` | `(user_id, mission_id)` `UNIQUE` | `SELECT` own. Write via RPC only | Progres & reset periode WIB (`093`). |
| `mission_progress_events` | `(user_id, action, reference_id)` `UNIQUE` | `service_role` `ALL` | Idempotency misi anti-replay (`054`). |
| `tripay_invoices` | `merchant_ref` `UNIQUE`, `user_id` → `profiles(id) SET NULL`, `settled_by` → `profiles(id) SET NULL` | `SELECT` own; Business `SELECT` (`has_business_role()`, `097`) | **Invarian 20:** `user_id` nullable `ON DELETE SET NULL` (`079`); `settled_by` `ON DELETE SET NULL` (`093`); status CHECK `UNPAID|PAID|FAILED|REFUND|EXPIRED`. |
| `tripay_callback_logs` | `id` | Business `SELECT` only (`has_business_role()`, `101`) | Log forensik webhook Tripay (`062`; read-only pasca `101`). |
| `admin_audit_logs` | `actor_id` → `auth.users(id) SET NULL` | Super Admin `SELECT` (`is_super_admin()`, `097`); write via `record_admin_audit_log()` / `trg_audit_admin_table_mutation` (`097`) | Audit trail mutasi role, adjust credits, manual settlement, serta 14 tabel konfigurasi/finansial/knowledge admin (`080`, `093`, `097`). |

### E. Tabel Legacy / Arsip
- `xendit_invoices` (`012`), `xendit_webhooks` (`005`), `provider_topups_deprecated` (`044` → `070`) — peninggalan gateway lama sebelum migrasi penuh ke Tripay dan `provider_deposits`.

---

## 2. Views Publik (2 Views — `security_invoker = true`)

| View | Sumber | Proteksi | Kegunaan |
|---|---|---|---|
| `active_subscriptions` | `subscriptions` ⋈ `subscription_tiers` | `security_invoker = true`, `GRANT SELECT TO authenticated, service_role` | Hanya mengembalikan baris `status = 'active' AND expires_at > now()` (mencegah Zombie Pass, `062`, `087`). |
| `provider_balances` | `ai_providers`, `provider_deposits`, `ai_request_logs` | `security_invoker = true`, `GRANT SELECT TO authenticated, service_role` (tabel dasar admin-only) | Saldo WAC prabayar & konsumsi riil `status = 'success'` sejak `first_deposited_at` (`087`). |

---

## 3. Stored Procedures / RPC (46 Non-Trigger RPC)

### A. Server-Only (`service_role` ONLY — dicabut dari `PUBLIC`, `anon`, `authenticated`)
- `process_tripay_payment(p_merchant_ref text, p_tripay_reference text, p_amount_received integer)` → `jsonb` (`093`)
- `revoke_refunded_tripay_subscription(p_merchant_ref text)` → `jsonb` (`101`; `pg_advisory_xact_lock`, transisi idempoten `PAID -> REFUND`, mencabut `subscriptions` aktif terkait bila `user_id IS NOT NULL`)
- `deduct_quota(p_user_id uuid, p_feature_id uuid, p_subscription_id uuid)` → `boolean` (`093`)
- `deduct_coins(p_user_id uuid, p_amount integer, p_reference_id uuid)` → `boolean` (`094`; row-lock balance first, rejects duplicate `ai_usage` ref with `23505 DUPLICATE_OPERATION_REF`, enforced by partial unique index `uq_coin_transactions_user_ref_ai_usage`)
- `rollback_deduction(p_user_id uuid, p_feature_id uuid, p_subscription_id uuid, p_mode text, p_coin_amount integer, p_coin_ref uuid)` → `void` (`094`; requires authentic `ai_usage` deduction before refunding `coin`)
- `consume_rate_limit(p_user_id uuid, p_feature_slug text, p_window_seconds integer, p_max_requests integer)` → `boolean` (`094`; atomic `pg_advisory_xact_lock` + synchronous insert/cleanup)
- `credit_coins(p_user_id uuid, p_amount integer, p_mission_id uuid, p_notes text)` → `void` (`049`)
- `record_mission_progress(p_user_id uuid, p_action text, p_count integer, p_reference_id text)` → `jsonb` (`093`; overload 3-argumen dihapus)
- `ingest_ingredient_scan_knowledge(...)` → `uuid` (`032`)
- `record_formula_cache_hit(p_formula_id uuid, p_tokens_saved integer)` → `void` (`032`)
- `record_market_correlation(...)` → `void` (`038`, `087`)
- `get_decrypted_secret(secret_name text)` → `text` (`007`)
- `set_vault_secret(secret_name text, secret_value text, secret_description text)` → `uuid` (`029`)

### B. Authenticated / User RPC (`auth.uid()` isolation)
- `get_user_dashboard_summary()` → `jsonb` (`095`; `v_active_missions` menyertakan `slug`/`action` + reset harian/mingguan WIB; kontrak 1:1 dengan [`useDashboardData.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useDashboardData.ts))
- `get_chatbot_user_context()` → `jsonb` (`067`)
- `get_chatbot_scans_by_period(p_start_date date, p_end_date date, p_tz_offset_minutes integer)` → `jsonb` (`069`, `101` fail-closed `chatbot_scan_master_consent IS TRUE` serta `chatbot_face_scan_consent`/`chatbot_product_scan_consent`)
- `get_face_scan_chat_context(p_scan_id uuid)` → `jsonb` (`093` fail-closed master & face consent)
- `match_clinical_condition_rules(p_condition_flags text[], p_ingredient_categories text[])` → `jsonb` (`059`)
- `set_chatbot_scan_consent(p_master boolean, p_face boolean, p_product boolean)` → `jsonb` (`057`)
- `claim_mission(p_mission_slug text)` → `jsonb` (`093` WIB & AI Credits; `102` self-heal baris legacy `ALREADY_CLAIMED` non-daily/non-weekly)
- `track_daily_login()` → `jsonb` (`093` WIB; `102` mempertahankan milestone streak dengan `is_completed = true`)
- `track_profile_completion()` → `jsonb` (`093` baca `skin_profiles.skin_type`)
- `record_ai_feedback(p_log_id uuid, p_feedback smallint)` → `boolean` (`081`)
- `delete_user_face_scans_only(p_user_id uuid)` → `jsonb` (`079`)
- `delete_user_account(p_user_id uuid, p_confirmation text)` → `jsonb` (`079`)
- `get_my_roles()` → `text[]` (`073`)
- `has_role(p_role text)` → `boolean` (`073`)
- `is_admin()` → `boolean` (`073`)
- `is_super_admin()` · `has_business_role()` · `has_users_crm_role()` · `has_tech_config_role()` · `has_ai_hub_role()` · `has_any_staff_role()` → `boolean` (`097`; helper grup RBAC 1:1 dengan `AdminRoute.tsx`)

### C. Admin / Staff RBAC RPC (wajib cek helper RBAC per domain)
- `admin_adjust_user_coins(p_target_user_id uuid, p_amount integer, p_reason text)` → `integer` (`097`; `has_users_crm_role()`, catat effective delta aktual + cegah 0/negatif saat saldo `0`)
- `admin_set_user_role(p_target_user_id uuid, p_role text)` → `boolean` (`093`; anti-eskalasi `super_admin`)
- `admin_manual_settle_invoice(p_merchant_ref text, p_notes text)` → `jsonb` (`097`; `has_business_role()`, wajib catatan ≥ 3 char, blokir non-`UNPAID`)
- `admin_manual_create_and_settle_pass(p_user_id uuid, p_plan text, p_notes text)` → `jsonb` (`097`; `has_business_role()`, wajib catatan ≥ 3 char, blokir tier `'free'`/nonaktif)
- `cs_get_customer_summary(p_target_user_id uuid)` → `jsonb` (`097`; `has_users_crm_role()`, DTO bebas data biometrik per Invarian 16, mencegah false-`'expired'` akun gratis)
- `cs_list_customers(p_search text, p_tier text, p_role text, p_limit integer, p_offset integer)` → `jsonb` (`097`; `has_users_crm_role()`, direktori CRM aman untuk `support_agent` & KPI global)
- `admin_get_ai_request_logs(p_limit integer, p_offset integer, p_status text, p_feature_slug text, p_search text, p_include_background boolean)` → `jsonb` (`097`; `has_ai_hub_role()`, tanpa `input_summary`/`output_summary`, join `ai_feedback`)
- `get_admin_financial_summary(p_start timestamptz, p_end timestamptz, p_prev_start timestamptz, p_prev_end timestamptz)` → `jsonb` (`097`; `has_business_role()`, agregasi kas/akrual/WAC/runway/per-fitur/harian tanpa pemotongan baris klien)
- `admin_get_health_telemetry_24h()` → `jsonb` (`098`; `service_role` / `is_super_admin()`, agregat telemetri AI & faktur 24 jam)
- `get_market_intelligence_stats()` → `jsonb` (`097`; `has_business_role()`, filter `skin_profiles.is_active = true`, feedback dari `ai_feedback`, eksklusi log `[BG:%`/`[ADMIN:%`)
- `get_market_correlations(p_concern text)` → `TABLE` (`097`; `has_business_role()`)
- `record_admin_audit_log(p_action text, p_target_type text, p_target_id text, p_details jsonb)` → `uuid` (`080`; dipanggil juga oleh trigger otomatis `trg_audit_admin_table_mutation` pada `097`)

---

## 4. Storage Buckets (`storage.buckets` & `storage.objects`)
| Bucket | Akses | Batas & MIME | Kebijakan RLS & Catatan |
|---|---|---|---|
| `face-images` | Privat (`public = false`, `099`) | 5 MB (`image/jpeg`, `image/png`, `image/webp`) | `SELECT`/`INSERT`/`UPDATE`/`DELETE` khusus pemilik folder `auth.uid()::text` (`authenticated`); dibersihkan saat hapus akun (`privacyActions.ts`, Invarian 16 & 20). |
| `app-releases` | Publik (`public = true`, `086`) | 100 MB (`.apk`, `octet-stream`, `zip`) | Read-only publik untuk unduhan resmi APK Android pada `/download`. |
