-- ==============================================================================
-- Migration 110: Explicit Least-Privilege Table & View GRANTs for `authenticated`
-- ==============================================================================
-- Latar belakang:
--   Default Supabase Cloud Data API (PostgreSQL 17) tidak lagi otomatis memberi
--   table-level GRANT kepada role `authenticated` untuk tabel yang dibuat pada
--   migrasi lama tanpa pernyataan GRANT eksplisit. Akibatnya query client yang
--   sudah lolos autentikasi dan punya RLS policy sah tetap ditolak SQLSTATE 42501
--   (termasuk `user_roles`, `profiles`, `subscriptions`, `coin_balances`, dll.).
--
-- Prinsip keamanan:
--   1. HANYA menarget role `authenticated` (dan `service_role` tetap penuh).
--      NOL perubahan pada role `anon` (isolasi publik & anti-scraping tetap utuh).
--   2. Seluruh tabel di bawah ini telah terverifikasi memiliki RLS ENABLED.
--   3. Least-Privilege: tabel sensitif uang/role/kuota/log/audit HANYA diberi
--      SELECT (mutasi tetap wajib melalui RPC SECURITY DEFINER / service_role).
--   4. Tabel internal server-only (`public_tool_usage`, `rate_limit_log`,
--      `search_providers`, `xendit_webhooks`, `mission_progress_events`) tetap
--      tertutup total dari `authenticated` dan `anon`.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Core Auth, RBAC, Profile, Subscription & Financial Ledger (Read-Only / Own)
-- ------------------------------------------------------------------------------
GRANT SELECT ON TABLE public.user_roles TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.skin_profiles TO authenticated;

GRANT SELECT ON TABLE public.coin_balances TO authenticated;
GRANT SELECT ON TABLE public.coin_transactions TO authenticated;
GRANT SELECT ON TABLE public.subscriptions TO authenticated;
GRANT SELECT ON TABLE public.active_subscriptions TO authenticated;
GRANT SELECT ON TABLE public.quota_usage TO authenticated;
GRANT SELECT ON TABLE public.tripay_invoices TO authenticated;
GRANT SELECT ON TABLE public.missions TO authenticated;
GRANT SELECT ON TABLE public.user_missions TO authenticated;

-- ------------------------------------------------------------------------------
-- 2. User-Owned Clinical / Chat / Scan Tables (Protected by auth.uid() RLS)
-- ------------------------------------------------------------------------------
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.chat_sessions TO authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.chat_messages TO authenticated;
GRANT SELECT, DELETE ON TABLE public.chat_session_summaries TO authenticated;
GRANT SELECT, DELETE ON TABLE public.user_clinical_memories TO authenticated;
GRANT SELECT, INSERT ON TABLE public.face_scans TO authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.ingredient_scans TO authenticated;
GRANT SELECT ON TABLE public.ai_feedback TO authenticated;

-- ------------------------------------------------------------------------------
-- 3. AI Config, Pricing, Catalog, Knowledge Base & Admin Operations (RBAC RLS)
-- ------------------------------------------------------------------------------
GRANT SELECT, UPDATE ON TABLE public.ai_features TO authenticated;
GRANT SELECT, UPDATE ON TABLE public.subscription_tiers TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.quota_configs TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.ai_providers TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.provider_deposits TO authenticated;
GRANT SELECT ON TABLE public.provider_balances TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.model_configs TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.prompt_versions TO authenticated;
GRANT SELECT ON TABLE public.ai_request_logs TO authenticated;
GRANT SELECT ON TABLE public.admin_audit_logs TO authenticated;

GRANT SELECT, INSERT, UPDATE ON TABLE public.products TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.skincare_ingredients TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ingredient_interactions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.clinical_condition_rules TO authenticated;
GRANT SELECT, UPDATE ON TABLE public.contact_messages TO authenticated;

-- Idempotent reinforcement for Stage 1 & Stage 2 tables
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.compliance_rules TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.brand_widgets TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.brand_widget_products TO authenticated;
