# Laporan Audit Fase 1: `role-database` & `role-security` — Database, 92 Migrasi SQL, RLS, RPC & Kontrak TypeScript

- **Tanggal:** 2026-12-12   **Brief/handoff terkait:** [028-asisten-to-database-security-phase1-db-audit.md](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/028-asisten-to-database-security-phase1-db-audit.md)
- **Mode:** normal (`Audit-Only / Read-Only` dengan `.agents/.readonly-session` aktif)
- **Profil Risiko:** **Ketat (Strict)** ([docs/project-brief.md](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/project-brief.md))
- **Acuan Terbuka:** OWASP Top 10 (A01 Broken Access Control, A03 Injection, A04 Insecure Design), CWE (CWE-284, CWE-362, CWE-426, CWE-639, CWE-841), Supabase Postgres Best Practices (RLS & `SECURITY DEFINER`), UU PDP No. 27/2022, dan 23 Invarian [AGENTS.md](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/AGENTS.md).

---

## Ringkasan Eksekutif

Audit *static read-only* terhadap seluruh **92 berkas migrasi SQL** (`11.142` baris), **43 tabel publik aktif** (+ 1 tabel arsip `provider_topups_deprecated`), **2 views** (`active_subscriptions`, `provider_balances`), **44 fungsi SQL** (`34` RPC non-trigger + `10` trigger functions), **27 pemanggilan `.rpc()`** serta **38 tabel** dari kode aplikasi (`src/` & `supabase/functions/`), dan dua berkas tipe TypeScript menemukan:

- **6 Temuan P0 (Blocker / Crash Runtime / Pelanggaran UU PDP & Transaksi Kritis):**
  2 RPC aktif **pasti gagal/crash 100% di runtime** (`admin_adjust_user_coins` & `track_profile_completion`), penghapusan memori klinis user via UI gagal diam-diam (`user_clinical_memories` tanpa policy `DELETE`), celah state transition & NULL `user_id` crash di `process_tripay_payment`, replay migrasi dari nol rusak di `chat_sessions`/`chat_messages`, serta user bisa memanipulasi `cost_usd`/`tokens_used` miliknya sendiri di `ai_request_logs`.
- **9 Temuan P1 (Risiko Tinggi / Security / Logic / Schema Drift):**
  Eskalasi privilege `tech_lead` → `super_admin`, kebocoran prompt & config model lewat RLS `SELECT` publik/authenticated, celah `deduct_quota`, inkonsistensi consent fail-open di `get_face_scan_chat_context`, overload RPC lama belum dihapus, bug timezone UTC vs WIB pada misi, pelanggaran terminologi Invarian 19 & 23 di RPC, serta drift berat antara skema SQL vs `database.types.ts` & `database.ts`.
- **4 Temuan P2 (Performa, Hygiene, Copy & Artefak):**
  Trigger ganda di `model_configs`/`prompt_versions`, 18 FK tanpa indeks, seed teks melanggar Invarian 19/23 & URL placeholder, serta tabel/skrip legacy dan artefak non-kode di root.

> **Batasan Jujur Audit AI:** Pemeriksaan ini berbasis analisis statis seluruh 92 berkas migrasi dan kode sumber di worktree lokal (`.env*` dan `supabase` CLI belum tersedia, sehingga tidak dilakukan uji eksekusi ke PostgreSQL/Supabase live maupun penetration testing manual). Audit AI bukan pengganti pengujian runtime di database staging/dev dan uji penetrasi oleh manusia untuk data biometrik serta transaksi uang nyata.

---

## Yang Dikerjakan (Bukti Pemeriksaan)

1. Inventaris seluruh tabel, policy RLS, view, trigger, fungsi, overload, `REVOKE`/`GRANT`, dan indeks FK di `supabase/migrations/20240001000001_*.sql` s.d. `20240001000092_*.sql`.
2. Pemetaan seluruh pemanggilan `.from(...)`, `.rpc(...)`, dan `.storage.from(...)` di `src/` dan `supabase/functions/`.
3. Pembacaan langsung seluruh RPC kritis dan mutasi sensitif (`001`, `002`, `003`, `004`, `005`, `006`, `007`, `014`, `017`, `018`, `019`, `022`, `029`, `032`, `033`, `037`, `038`, `042`, `045`, `046`, `049`, `054`, `057`, `059`, `061`, `062`, `063`, `064`, `065`, `066`, `067`, `068`, `069`, `070`, `072`, `073`, `076`, `077`, `079`, `080`, `081`, `082`, `083`, `084`, `085`, `086`, `087`, `090`, `092`).
4. Perbandingan kolom & signature antara SQL vs [`src/types/database.types.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/types/database.types.ts), [`src/types/database.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/types/database.ts), dan [`src/hooks/useDashboardData.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useDashboardData.ts).
5. Pemeriksaan berkas pendukung [`supabase/all_migrations.sql`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/all_migrations.sql), [`supabase/seed_models_prompts.sql`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/seed_models_prompts.sql), [`supabase/seed_products.sql`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/seed_products.sql), dan [`supabase/config.toml`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/config.toml).

---

## Temuan Audit (Berbasis Bukti `file:baris`)

### A. Temuan P0 — Blocker Kritis (Wajib Fix Sebelum MVP)

#### `[DB-01 / P0]` `admin_adjust_user_coins` Crash 100% di Runtime
- **Referensi:** Integrity Schema & Business Logic (Migration `080` vs `004` & `073`)
- **Bukti:**
  - [`supabase/migrations/20240001000080_admin_audit_logs.sql:214-226`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000080_admin_audit_logs.sql#L214-L226) melakukan:
    `INSERT INTO public.coin_transactions (user_id, amount, type, description, balance_after) VALUES (..., CASE WHEN p_amount >= 0 THEN 'bonus'::public.coin_tx_type ELSE 'spend'::public.coin_tx_type END, p_reason, v_new_balance);`
  - Skema aktual [`supabase/migrations/20240001000004_coins_missions.sql:15-23`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000004_coins_missions.sql#L15-L23) hanya memiliki kolom `(id, user_id, amount, type, reference_id, notes, created_at)` dengan `type text CHECK (type IN ('mission_reward','ai_usage','admin_adjustment'))`. Kolom `description`, `balance_after`, dan tipe `public.coin_tx_type` **tidak pernah ada** di migrasi mana pun.
  - Selain itu, `080:165-238` juga menghilangkan validasi eksistensi `p_target_user_id` di `public.profiles` yang sebelumnya ada di [`073:129-131`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000073_multi_role_rbac_and_cs_safe_rpc.sql#L129-L131).
  - Konsumen aktif: [`src/pages/admin/AdminUsersPage.tsx:273`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminUsersPage.tsx#L273).
- **Skenario Risiko:** Setiap kali admin/CS menyesuaikan saldo AI Credits pengguna dari panel Admin, RPC melempar error SQL `type "public.coin_tx_type" does not exist` / `column "description" does not exist`.
- **Opsi Remediasi:** Perbaiki `admin_adjust_user_coins` agar mengembalikan cek `profiles` eksisting, memasukkan kolom `(user_id, amount, type, notes)` dengan nilai `'admin_adjustment'`, dan tetap memanggil `record_admin_audit_log(...)` dengan pencatatan `previous_balance` & `new_balance`.

#### `[DB-02 / P0]` `track_profile_completion` Crash 100% di Runtime
- **Referensi:** Integrity Schema (Migration `022` vs `001`)
- **Bukti:**
  - [`supabase/migrations/20240001000022_secure_coins_and_missions.sql:270-275`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000022_secure_coins_and_missions.sql#L270-L275) membaca `SELECT full_name, username, skin_type INTO v_profile FROM public.profiles WHERE id = v_user_id;`
  - Tabel `public.profiles` ([`20240001000001_profiles_skin_profiles.sql:7-14`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000001_profiles_skin_profiles.sql#L7-L14)) **tidak memiliki kolom `skin_type`**; kolom `skin_type` berada di `public.skin_profiles` (`001:21`).
  - Konsumen aktif: [`src/pages/profile/ProfileSkinPage.tsx:175`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/profile/ProfileSkinPage.tsx#L175).
- **Skenario Risiko:** Setiap pemanggilan `supabase.rpc('track_profile_completion')` gagal dengan `column "skin_type" does not exist`, sehingga misi `complete_profile` tidak pernah bisa terekam otomatis.
- **Opsi Remediasi:** Ubah query di `track_profile_completion()` agar memeriksa `full_name` & `username` dari `public.profiles` serta keberadaan `skin_type` aktif pada `public.skin_profiles` (`WHERE user_id = v_user_id AND is_active = true`).

#### `[SEC-01 / P0]` `user_clinical_memories` Tanpa Policy RLS `DELETE` (Melanggar UU PDP / Invarian 4)
- **Referensi:** OWASP A01, CWE-284, UU PDP No. 27/2022, Invarian 4 ([`AGENTS.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/AGENTS.md))
- **Bukti:**
  - [`20240001000032:103-127`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000032_ai_knowledge_memory_training_flywheel.sql#L103-L127) hanya membuat policy `SELECT`/`INSERT`/`UPDATE` untuk pemilik dan `DELETE` untuk admin (`clinical_memories_admin_delete`).
  - [`20240001000038:10-11`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000038_market_correlations_and_privacy_hardening.sql#L10-L11) menghapus `clinical_memories_admin_delete` tanpa menambahkan `clinical_memories_delete_own`.
  - Klien memanggil langsung [`src/pages/app/ChatbotPage.tsx:290,330,341`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/ChatbotPage.tsx#L290) (`supabase.from('user_clinical_memories').delete()`).
- **Skenario Risiko:** Saat user mencabut *Memory Consent* atau menghapus item memori di Chatbot, Postgres RLS menolak secara diam-diam (`0 rows deleted` tanpa error SQL), sehingga data sensitif alergi/sensitivitas tetap tertinggal di DB (pelanggaran langsung Invarian 4 & UU PDP).
- **Opsi Remediasi:** Tambahkan policy `CREATE POLICY "clinical_memories_delete_own" ON public.user_clinical_memories FOR DELETE TO authenticated USING (auth.uid() = user_id);`.

#### `[SEC-02 / P0]` Celah State Machine, Crash `NULL user_id`, & Hardcode Harga di `process_tripay_payment`
- **Referensi:** OWASP A04, CWE-841, CWE-362, Invarian 18 & 20 ([`AGENTS.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/AGENTS.md))
- **Bukti:**
  - [`20240001000063_fix_process_tripay_payment_lock.sql:60-86`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000063_fix_process_tripay_payment_lock.sql#L60-L86): Guard idempotency hanya mengecek `IF v_invoice.status = 'PAID'`, lalu menjalankan `UPDATE public.tripay_invoices ... WHERE id = v_invoice.id AND status = 'UNPAID'` **tanpa memeriksa `IF NOT FOUND`**. Invoice berstatus `'FAILED'` atau `'REFUND'` (atau `'EXPIRED'`) tidak terupdate, namun fungsi tetap lanjut mengaktifkan/memperpanjang subscription user!
  - [`063:46-50,160`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000063_fix_process_tripay_payment_lock.sql#L46-L50): Sejak [`20240001000079:10-11`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000079_dual_track_account_deletion_and_privacy_center.sql#L10-L11) mengubah `tripay_invoices.user_id` menjadi nullable (`ON DELETE SET NULL`), jika webhook terlambat datang setelah akun user dihapus, `v_user_id` bernilai `NULL` dan `INSERT INTO public.subscriptions` gagal dengan `NOT NULL constraint violation` (berisiko memicu retry loop webhook).
  - [`063:119-138`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000063_fix_process_tripay_payment_lock.sql#L119-L138): Jika `v_target_tier.price_idr <= 0`, `v_new_rate = 0` menyebabkan `division by zero`. Selain itu `v_current_rate` masih di-hardcode `25000.0` / `49000.0` (`L121-125`), bukan mengambil `price_idr` aktual dari `public.subscription_tiers` (melanggar dinamisasi `077` & Invarian 18).
- **Skenario Risiko:** Pembayaran kedaluwarsa/refund bisa memberi hak akses langganan gratis; webhook untuk akun terhapus memicu error 500 berulang; perubahan harga paket di Admin tidak tercermin pada prorata upgrade.
- **Opsi Remediasi:** Wajibkan transisi `v_invoice.status = 'UNPAID'` (tolak selain `UNPAID`/`PAID` dengan `INVALID_INVOICE_STATUS`); tangani `v_user_id IS NULL` dengan menandai invoice atau mengembalikan status aman `USER_DELETED` tanpa membuat subscription; ambil `price_idr` dari `subscription_tiers` dengan guard `price_idr > 0`; dan tambah `ORDER BY created_at DESC LIMIT 1` saat mengunci `subscriptions`.

#### `[DB-03 / P0]` Replay Migrasi Bersih (`001..092`) Rusak pada `chat_sessions` & `chat_messages` + Celah Insert Lintas Sesi
- **Referensi:** Schema Replay Integrity & OWASP A01 / CWE-639
- **Bukti:**
  - [`20240001000005:51-65`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000005_logs_ratelimit_webhooks_chat.sql#L51-L65) membuat `chat_sessions` (kolom `last_activity`, **tanpa `updated_at`**) dan `chat_messages` (kolom `role`, **tanpa `sender` atau `user_id`**).
  - [`20240001000018:6-50`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000018_chat_history.sql#L6-L50) memakai `CREATE TABLE IF NOT EXISTS` (sehingga dilewati saat replay dari `001`!), lalu hanya menambahkan `chat_messages.user_id`, dan memasang trigger `chat_sessions_updated_at` (`018:35`) yang memanggil `set_updated_at()` (`NEW.updated_at = now()` — kolom yang **tidak pernah dibuat** pada migrasi `005`!). Selain itu `018:60-61` (`chat_messages_insert_own`) hanya mengecek `auth.uid() = user_id` tanpa memverifikasi `session_id` adalah milik `auth.uid()`.
- **Skenario Risiko:** `supabase db reset` atau setup environment baru akan crash pada setiap `UPDATE public.chat_sessions` (`record "new" has no field "updated_at"`), dan user berpotensi menyisipkan baris ke `chat_messages` dengan `session_id` milik user lain jika memanggil PostgREST langsung.
- **Opsi Remediasi:** Pastikan migrasi perbaikan menambah `chat_sessions.updated_at` & `chat_messages.sender` (jika diperlukan), sinkronkan/standarkan `role` vs `sender`, dan perketat policy `chat_messages_insert_own` agar memeriksa `auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.chat_sessions s WHERE s.id = session_id AND s.user_id = auth.uid())`.

#### `[SEC-03 / P0]` Policy RLS `FOR UPDATE` Terbuka pada `ai_request_logs` Memungkinkan Pemalsuan Biaya & Telemetri
- **Referensi:** OWASP A01, CWE-284, Invarian 17
- **Bukti:**
  - [`20240001000005:84-86`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000005_logs_ratelimit_webhooks_chat.sql#L84-L86): `"ai_logs_update_feedback" ON public.ai_request_logs FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id)` masih aktif (tidak pernah di-drop).
  - Padahal [`20240001000081:26-97`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000081_db_invariant_hardening_and_ai_feedback.sql#L26-L97) sudah memindahkan feedback user ke tabel khusus `public.ai_feedback` dan RPC `record_ai_feedback`.
- **Skenario Risiko:** Pengguna terautentikasi dapat memanggil API Supabase langsung untuk mengubah `cost_usd`, `tokens_used`, `input_tokens`, `output_tokens`, `status`, atau `provider_id` pada baris log miliknya sendiri, merusak perhitungan saldo view `provider_balances` (`087:130-182`) dan statistik kualitas AI.
- **Opsi Remediasi:** `DROP POLICY IF EXISTS "ai_logs_update_feedback" ON public.ai_request_logs;` dan `REVOKE UPDATE ON public.ai_request_logs FROM anon, authenticated;`.

---

### B. Temuan P1 — Risiko Tinggi (Keamanan, Logika & Kontrak)

#### `[SEC-04 / P1]` Eskalasi Hak Akses pada `admin_set_user_role` (`tech_lead` / `admin` → `super_admin`)
- **Referensi:** OWASP A01, CWE-269 (Improper Privilege Management)
- **Bukti:** [`20240001000080:115-160`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000080_admin_audit_logs.sql#L115-L160) mengizinkan siapa pun dengan role `('super_admin', 'tech_lead', 'admin')` untuk memanggil `admin_set_user_role(p_target_user_id, 'super_admin')` bahkan terhadap akunnya sendiri atau terhadap akun `super_admin` eksisting.
- **Skenario Risiko:** Staf `tech_lead` dapat menaikkan hak akses dirinya menjadi `super_admin` atau mencabut akses `super_admin` pemilik proyek.
- **Opsi Remediasi:** Batasi pemberian/pencabutan `super_admin` hanya untuk caller ber-role `super_admin` (atau legacy `admin`), larang non-`super_admin` mengubah user yang saat ini memegang `super_admin`, dan cegah admin mengubah role miliknya sendiri.

#### `[SEC-05 / P1]` Kebocoran Prompt Sistem, Konfigurasi Model & Data Korelasi via RLS `SELECT`
- **Referensi:** OWASP A01, CWE-200 (Exposure of Sensitive Information)
- **Bukti:**
  - `market_skin_product_correlations`: Policy `"market_corr_select"` ([`038:43-47`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000038_market_correlations_and_privacy_hardening.sql#L43-L47)) tetap memberi `SELECT TO authenticated USING (true)`, membypass proteksi `is_admin()` yang ditambahkan di RPC `get_market_correlations()` ([`087:28`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000087_rpc_security_and_provider_balance_hardening.sql#L28)).
  - `prompt_versions`: Policy `"prompt_versions_select_all"` ([`002:117`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000002_ai_features_prompts_models.sql#L117)) mengizinkan user login membaca seluruh `system_prompt` dan `user_prompt` (termasuk versi draft/non-aktif).
  - `model_configs`: Policy `"model_configs_select_all"` ([`002:118`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000002_ai_features_prompts_models.sql#L118)) membuka detail arsitektur model, parameter failover, dan nama Vault secret ke seluruh user login.
  - Verifikasi kode klien (`grep -rn "prompt_versions\|model_configs\|market_skin_product_correlations" src/`): **0 halaman non-admin** yang membaca ketiga tabel tersebut; hanya halaman `/admin/*` dan Edge Functions (`service_role`) yang mengaksesnya.
- **Opsi Remediasi:** Ubah policy `SELECT` ketiga tabel tersebut agar hanya mengizinkan `public.is_admin()`.

#### `[SEC-06 / P1]` `deduct_quota` Tanpa `SET search_path`, Validasi Pemilik/Kedaluwarsa, & Bypass Limit `0`
- **Referensi:** CWE-426, CWE-639, Supabase `SECURITY DEFINER` Best Practices
- **Bukti:** [`20240001000006_atomic_functions.sql:10-75`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000006_atomic_functions.sql#L10-L75):
  - Tidak memiliki `SET search_path = ''` atau `public, pg_temp` (satu-satunya `SECURITY DEFINER` RPC tanpa `search_path` eksplisit).
  - Baris `25-28` hanya mengecek `WHERE id = p_subscription_id AND status = 'active'` tanpa `AND user_id = p_user_id` dan tanpa `AND (expires_at IS NULL OR expires_at > now())`.
  - Baris `57-61`: jika `v_limit = 0` (kuota 0 untuk fitur tertentu) dan baris `quota_usage` belum ada, kondisi `IF NOT FOUND` langsung mengeksekusi `INSERT ... used_count = 1` dan mengembalikan `true` (bypass kuota `0` pada pemakaian pertama!).
- **Opsi Remediasi:** Tambahkan `SET search_path = ''`, cek `user_id = p_user_id AND (expires_at IS NULL OR expires_at > now())`, dan cek `IF v_limit = 0 THEN RETURN false; END IF;` sebelum membuat baris `quota_usage`.

#### `[SEC-07 / P1]` Inkonsistensi Consent UU PDP (Fail-Open) di `get_face_scan_chat_context`
- **Referensi:** UU PDP No. 27/2022, Invarian 4
- **Bukti:**
  - [`20240001000061:27-37`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000061_get_face_scan_chat_context_rpc.sql#L27-L37) memakai `SELECT COALESCE(chatbot_face_scan_consent, chatbot_scan_master_consent, true)`.
  - Pada [`20240001000057:43-46`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000057_chatbot_scan_privacy_consents.sql#L43-L46), saat consent diatur tanpa `p_face`, `chatbot_face_scan_consent` otomatis diisi `true`. Jika master consent kemudian diubah menjadi `false`, `COALESCE(true, false, true)` tetap menghasilkan `true`! Juga jika keduanya `NULL` (belum pernah ditanya), hasilnya `true` (fail-open), berlawanan dengan `get_chatbot_user_context` (`059:56`: `IF v_master_consent IS NOT TRUE` = fail-closed).
- **Opsi Remediasi:** Terapkan logika identik dengan `get_chatbot_user_context`: wajib `chatbot_scan_master_consent IS TRUE AND COALESCE(chatbot_face_scan_consent, true) IS TRUE`.

#### `[DB-04 / P1]` `tripay_invoices.settled_by` Menghalangi Penghapusan Akun Staf + Manual Settle Tanpa Audit Log
- **Referensi:** Invarian 20, Tata Kelola Admin (`080`)
- **Bukti:**
  - [`20240001000065:10`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000065_admin_tripay_settlement_and_manual_pass.sql#L10): `settled_by uuid REFERENCES public.profiles(id)` tanpa `ON DELETE SET NULL` (default `NO ACTION`).
  - `admin_manual_settle_invoice` (`065:13-85`) dan `admin_manual_create_and_settle_pass` (`065:88-180`) tidak memanggil `public.record_admin_audit_log(...)` ([`080:39-99`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000080_admin_audit_logs.sql#L39-L99)).
- **Skenario Risiko:** Staf yang pernah melakukan manual settlement tidak dapat menghapus akunnya (`delete_user_account` akan gagal karena FK violation); mutasi finansial manual tidak terekam di tabel terpusat `admin_audit_logs`.
- **Opsi Remediasi:** Ubah FK `settled_by` menjadi `ON DELETE SET NULL`, dan panggil `record_admin_audit_log` di kedua RPC manual settlement (`065`).

#### `[DB-05 / P1]` Overload Lama `record_mission_progress(uuid, text, integer)` Masih Hidup
- **Referensi:** PostgreSQL Function Overloading Hazard
- **Bukti:** [`20240001000054:22-28`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000054_secure_mission_anti_abuse.sql#L22-L28) menulis komentar *"Drop existing overload if signature differs"*, namun tidak ada perintah `DROP FUNCTION` pada `054`. Signature 3-argumen dari [`023:135-140`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000023_fix_weekly_and_daily_mission_resets.sql#L135-L140) masih berdampingan dengan signature 4-argumen dari `054`.
- **Opsi Remediasi:** Jalankan `DROP FUNCTION IF EXISTS public.record_mission_progress(uuid, text, integer);`.

#### `[DB-06 / P1]` Bug Timezone UTC vs WIB, Pelanggaran Invarian 19/23, & Anomali Baseline/Counter Dashboard
- **Referensi:** Invarian 9, 14, 19, 23 ([`AGENTS.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/AGENTS.md))
- **Bukti:**
  - **UTC vs WIB:** `claim_mission` ([`049:136-137,165`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000049_financial_concurrency_hardening.sql#L136-L137)), `record_mission_progress` ([`054:75-76`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000054_secure_mission_anti_abuse.sql#L75-L76)), dan `track_daily_login` ([`022:206,229`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000022_secure_coins_and_missions.sql#L206)) memakai `current_date` / `to_char(now(), 'YYYYMMDD')` berbasis UTC, bukan WIB (`Asia/Jakarta`, UTC+7) seperti `069`. User yang login/misi pukul 00:00–06:59 WIB masih dihitung hari kemarin!
  - **Invarian 23 (`Koin` → `Credits`):** `claim_mission` ([`049:203`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000049_financial_concurrency_hardening.sql#L203)) mengembalikan pesan `'Berhasil mengklaim ... koin!'`.
  - **Invarian 19 (Non-Therapeutic):** `get_user_dashboard_summary` ([`082:136`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000082_restore_dashboard_rpc_canonical_schema.sql#L136)) mengembalikan `'Mulai Face Scan untuk diagnosa'`.
  - **Anomali `missions.completed` (`082:155-157`):** Menghitung seluruh `user_missions WHERE is_completed = true` tanpa filter misi aktif/periode hari-minggu berjalan (`completed` bisa > `total`).
  - **Celah Baseline `is_repeat` (`082:66-88`):** Jika scan terbaru adalah `is_repeat = true`, `id <> v_face_latest.id` tidak mengecualikan scan asli yang diduplikasi, sehingga scan duplikat membandingkan dirinya dengan versi aslinya (`delta = 0`).
- **Opsi Remediasi:** Normalisasi tanggal misi dengan `(now() AT TIME ZONE 'Asia/Jakarta')::date`, ganti teks `'koin'`/`'diagnosa'`, hitung `missions.completed` hanya untuk misi aktif pada periode valid, dan ambil `v_face_latest` untuk kalkulasi baseline dari scan terbaru yang `is_repeat = false`.

#### `[DB-07 / P1]` `ingredient_scans` Tidak Memiliki Policy RLS `DELETE`
- **Referensi:** UU PDP No. 27/2022 & Invarian 12
- **Bukti:** [`20240001000031_ai_memory_and_ingredient_scans.sql`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000031_ai_memory_and_ingredient_scans.sql) hanya mendefinisikan `SELECT` dan `INSERT` untuk `auth.uid() = user_id` — tidak ada policy `DELETE`.
- **Opsi Remediasi:** Tambahkan policy `CREATE POLICY "ingredient_scans_delete_own" ON public.ingredient_scans FOR DELETE TO authenticated USING (auth.uid() = user_id);` agar selaras dengan `face_scans`.

#### `[DB-08 / P1]` Drift Berat Kontrak TypeScript ↔ Skema PostgreSQL
- **Referensi:** Aturan 5.1 [`AGENTS.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/AGENTS.md)
- **Bukti:**
  - **[`src/types/database.types.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/types/database.types.ts):**
    - Hilang **6 tabel** dari 43 tabel SQL: `chat_session_summaries`, `clinical_condition_rules`, `ingredient_interactions`, `market_skin_product_correlations`, `mission_progress_events`, `search_providers`.
    - Hilang **6 RPC** dari 34 non-trigger RPC: `admin_manual_create_and_settle_pass`, `admin_manual_settle_invoice`, `cs_get_customer_summary`, `get_chatbot_scans_by_period`, `get_my_roles`, `has_role`.
    - Drift **8 kolom** pada 4 tabel: `ai_request_logs` (hilang `input_tokens`, `output_tokens`), `chat_messages` (hilang `sender`), `provider_deposits` (hilang `amount_paid_usd`), `skincare_ingredients` (hilang `is_banned_substance`, `is_drug_only`, `photosensitizing`, `pregnancy_safe`, `usage_time`).
    - Signature `record_mission_progress` (`L1827`) masih 3-argumen lama tanpa `p_reference_id`.
  - **[`src/types/database.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/types/database.ts):**
    - Hanya mencakup **26** dari 43 tabel; belum punya tipe untuk `active_subscriptions`, `provider_balances`, `ai_providers`, `provider_deposits`, `ai_feedback`, `contact_messages`, `skincluv_handbook`, `skincluv_knowledge_cache`, `products`, `user_roles`, dll.
    - Drift tipe enum/union: `AiProvider` (`L27`: hanya `'google' | 'anthropic' | 'openai'`, kurang `'groq' | 'deepseek' | 'openrouter' | 'tavily'`); `FeatureSlug` (`L28`: kurang `'universal_ai'`).
    - Drift kolom pada 7 interface: `FaceScan` (kurang `image_content_hash`, `analysis_version`, `is_repeat`), `SubscriptionTier` (kurang `original_price_idr`, `features_list`, `promo_badge`, `is_popular`), `AiRequestLog` (kurang `input_tokens`, `output_tokens`, `provider_id`), `ChatSession` (kurang `updated_at`), `ChatMessage` (kurang `metadata`, `sender`, `user_id`), `TripayInvoice` (kurang `total_amount_idr`, `paid_at`, `settlement_type`, `admin_notes`, `settled_by`, serta `user_id` masih `string` padahal nullable pasca `079`), `SkincareIngredient` (kurang 5 kolom BPOM/keamanan).
    - Kontrak [`useDashboardData.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useDashboardData.ts) terverifikasi **cocok 1:1** dengan `get_user_dashboard_summary()` di `082` (perlu pembaruan kecil hanya jika `missions.completed` atau baseline diubah).
- **Opsi Remediasi:** Buat `docs/contract/database-schema.md` sebagai sumber kebenaran tunggal dan selaraskan `database.types.ts` + `database.ts` agar sesuai 100% dengan migrasi `001..093` (yang sekaligus mengurangi kebutuhan `as any` pada panggilan `.rpc()` & `.from()`).

---

### C. Temuan P2 — Pemeliharaan, Performa, Kepatuhan & Hygiene

1. **`[DB-09 / P2]` Trigger Duplikat pada `model_configs` & `prompt_versions`:**
   [`002:61-86`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000002_ai_features_prompts_models.sql#L61-L86) membuat `prompt_versions_single_active` & `model_configs_single_active`, yang tidak di-drop saat [`090:31-65`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000090_enforce_atomic_single_active_model_and_prompt.sql#L31-L65) menambahkan `trg_enforce_single_active_*` (sehingga 2 trigger identik berjalan ganda setiap insert/update).
2. **`[DB-10 / P2]` 18 Kolom Foreign Key Tanpa Indeks B-Tree:**
   `ai_training_datasets.source_log_id`, `chat_messages.user_id`, `chat_sessions.user_id`, `contact_messages.user_id`, `model_configs.created_by`, `model_configs.feature_id`, `prompt_versions.created_by`, `provider_deposits.created_by`, `provider_topups.created_by` (tabel sudah rename ke `_deprecated`), `quota_configs.feature_id`, `quota_configs.updated_by`, `quota_usage.feature_id`, `quota_usage.subscription_id`, `subscriptions.tier_id`, `tripay_invoices.settled_by`, `user_missions.mission_id`, `user_roles.granted_by`, `xendit_invoices.user_id`. Prioritas tinggi untuk indeks: `chat_sessions.user_id`, `chat_messages.user_id`, `quota_usage.subscription_id`, `subscriptions.tier_id`, `user_missions.mission_id`.
3. **`[DB-11 / P2]` Kepatuhan Copy & Placeholder pada Seed DB:**
   - [`20240001000067:53,72,90-100`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000067_temporal_scan_retrieval_and_handbook.sql#L53) pada `skincluv_handbook` masih mengandung kata terlarang Invarian 19/23 (`"dermatologis"`, `"diagnosa"`, `"Koin"`).
   - [`20240001000092:29,41,53,65,77`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000092_seed_initial_recommended_products.sql#L29) pada `products.marketplace_url` memakai domain generik `'https://shopee.co.id'` alih-alih tautan produk terverifikasi.
4. **`[DB-12 / P2]` Objek Orphan, Skrip Usang, Storage & Artefak Root:**
   - **Objek SQL tidak dipanggil di kode `src/` atau `supabase/functions/`:** tabel `xendit_invoices`, `xendit_webhooks`, `provider_topups_deprecated`, `ai_feedback`; fungsi `credit_coins`, `record_ai_feedback`, `record_formula_cache_hit`, `record_market_correlation`. (Evaluasi lebih lanjut bersama Fase 2 & 4 apakah `ai_feedback` / `record_formula_cache_hit` memang semestinya dipakai.)
   - **Berkas SQL usang:** [`supabase/all_migrations.sql`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/all_migrations.sql) hanya memuat 6 migrasi awal (`755` baris), [`supabase/seed_models_prompts.sql`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/seed_models_prompts.sql) masih menyebut `gemini-2.5-flash` tanpa `universal_ai`, dan [`supabase/seed_products.sql`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/seed_products.sql) berstatus draft.
   - **Storage `face-images`:** Bucket `face-images` hanya dipanggil oleh [`AdminSystemHealthPage.tsx:196`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminSystemHealthPage.tsx#L196) (`.list('', { limit: 1 })`) — tidak ada upload foto wajah mentah ke bucket tersebut, dan belum ada definisi bucket/policy `storage.objects` untuk `face-images` di `supabase/migrations/`.
   - **Artefak non-kode di root repo:** `dashboard-asisten-perawatan-kulit.zip` dan direktori `kerja hari ini/`.

---

## Belum Terverifikasi
- Uji eksekusi aktual `supabase db reset` / `supabase db push` dan kueri `pg_policies` / `pg_proc` langsung terhadap database DEV (`gapctakvmorjafqxaqjk`) maupun PROD (`vxyyediuoyxbozbizswi`) — belum dilakukan karena `supabase` CLI dan `.env*` tidak tersedia di worktree ini.
- Status aktual kolom `chat_sessions` dan `chat_messages` di database DEV/PROD live (apakah pernah ditambah manual di luar migrasi atau memang belum ada `updated_at` / `sender`).

---

## Handoff / Paket Tindak Lanjut yang Disiapkan
- **Batch 1A (`role-database`):** 1 berkas migrasi baru `supabase/migrations/20240001000093_phase1_security_and_integrity_hardening.sql` untuk menutup seluruh temuan P0, P1 SQL, dan P2 trigger/indeks (siap direview & di-push setelah persetujuan user).
- **Batch 1B (`role-database` / `role-frontend`):** Pembuatan `docs/contract/database-schema.md`, sinkronisasi `src/types/database.types.ts` & `src/types/database.ts`, serta pembersihan artefak root + pembaruan `CHANGELOG.md`.

---

## Rangkuman Sesi & Diff Allowlist Check
- Mode Read-Only (`.agents/.readonly-session`) aktif penuh sepanjang audit; **0 baris** di `src/` atau `supabase/` diubah.
- Handoff [028-asisten-to-database-security-phase1-db-audit.md](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/028-asisten-to-database-security-phase1-db-audit.md) ditutup dengan status `done`.
