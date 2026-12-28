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

-- ------------------------------------------------------------------------------
-- 4. Restore Full Backend Privileges for `service_role` (Edge Functions on PG17)
-- ------------------------------------------------------------------------------
-- Pada default Supabase Cloud PG17 terbaru, `service_role` juga tidak otomatis
-- mendapat GRANT pada tabel/fungsi lama sehingga Edge Function seperti
-- `admin-system-health`, `invoke-ai`, `tripay-invoice`, dan `tripay-webhook`
-- terkena SQLSTATE 42501.
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO service_role;

-- ------------------------------------------------------------------------------
-- 5. Fix `service_role` Detection in `admin_get_health_telemetry_24h()`
-- ------------------------------------------------------------------------------
-- Pada API key Supabase baru (`sb_secret_...`), PostgREST men-set `role` /
-- `auth.role()` menjadi 'service_role' tanpa mengisi `request.jwt.claim.role`.
CREATE OR REPLACE FUNCTION public.admin_get_health_telemetry_24h()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_since            timestamptz := now() - interval '24 hours';
  v_total_calls      integer := 0;
  v_success_calls    integer := 0;
  v_error_calls      integer := 0;
  v_no_face_calls    integer := 0;
  v_no_quota_calls   integer := 0;
  v_avg_latency_ms   integer := 0;
  v_paid_invoices    integer := 0;
  v_unpaid_invoices  integer := 0;
  v_active_models    integer := 0;
  v_cache_entries    integer := 0;
  v_latest_ai_log    jsonb := NULL;
  v_is_service_role  boolean := (
    COALESCE(current_setting('request.jwt.claim.role', true), '') = 'service_role'
    OR COALESCE(current_setting('role', true), '') = 'service_role'
    OR COALESCE(auth.role(), '') = 'service_role'
  );
BEGIN
  IF NOT v_is_service_role AND NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'Akses ditolak: hanya Super Admin / Admin atau service_role yang dapat membaca telemetri sistem';
  END IF;

  SELECT
    count(*),
    count(*) FILTER (WHERE status = 'success'),
    count(*) FILTER (WHERE status = 'error'),
    count(*) FILTER (WHERE status = 'rejected_no_face'),
    count(*) FILTER (WHERE status = 'rejected_no_quota'),
    ROUND(COALESCE(avg(latency_ms) FILTER (WHERE status = 'success' AND latency_ms > 0), 0))::integer
  INTO
    v_total_calls,
    v_success_calls,
    v_error_calls,
    v_no_face_calls,
    v_no_quota_calls,
    v_avg_latency_ms
  FROM public.ai_request_logs
  WHERE created_at >= v_since
    AND COALESCE(input_summary, '') NOT LIKE '[BG:%';

  SELECT jsonb_build_object(
    'status', l.status,
    'latency_ms', l.latency_ms,
    'provider_id', COALESCE(l.provider_id, mc.provider),
    'model_name', mc.model_name,
    'created_at', l.created_at
  )
  INTO v_latest_ai_log
  FROM public.ai_request_logs l
  LEFT JOIN public.model_configs mc ON mc.id = l.model_config_id
  WHERE COALESCE(l.input_summary, '') NOT LIKE '[BG:%'
  ORDER BY l.created_at DESC
  LIMIT 1;

  SELECT
    count(*) FILTER (WHERE status = 'PAID' AND COALESCE(paid_at, updated_at) >= v_since),
    count(*) FILTER (WHERE status = 'UNPAID' AND created_at >= v_since)
  INTO v_paid_invoices, v_unpaid_invoices
  FROM public.tripay_invoices;

  SELECT count(*) INTO v_active_models
  FROM public.model_configs
  WHERE is_active = true;

  SELECT count(*) INTO v_cache_entries
  FROM public.skincluv_knowledge_cache
  WHERE expires_at > now();

  RETURN jsonb_build_object(
    'window_hours', 24,
    'total_ai_calls', v_total_calls,
    'success_calls', v_success_calls,
    'error_calls', v_error_calls,
    'rejected_no_face_calls', v_no_face_calls,
    'rejected_no_quota_calls', v_no_quota_calls,
    'success_rate', CASE
      WHEN v_total_calls > 0 THEN ROUND((v_success_calls::numeric / v_total_calls) * 100, 1)
      ELSE NULL
    END,
    'avg_latency_ms', v_avg_latency_ms,
    'latest_ai_log', v_latest_ai_log,
    'paid_invoices_24h', v_paid_invoices,
    'unpaid_invoices_24h', v_unpaid_invoices,
    'active_models', v_active_models,
    'search_cache_entries', v_cache_entries
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_health_telemetry_24h() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_get_health_telemetry_24h() TO authenticated, service_role;
