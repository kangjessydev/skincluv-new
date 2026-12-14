-- ==============================================================================
-- Migration 098: Phase 7 Batch 7A — Post-Refactor RLS Lockdown & Governance Parity
-- Resolves Phase 7 Final QA findings:
--   [QA-01] Remove transitional SELECT policies on ai_request_logs & ai_feedback
--           (all admin pages now consume SECURITY DEFINER RPCs cleanly)
--   [QA-02] Align ai_training_datasets & admin_get_health_telemetry_24h()
--           with App.tsx roleGroup="governance" (super_admin / admin)
-- Idempotent & safe to re-run.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. [QA-01] Lockdown ai_request_logs & ai_feedback direct table SELECT
-- ------------------------------------------------------------------------------

DROP POLICY IF EXISTS "ai_logs_admin_select_all" ON public.ai_request_logs;
CREATE POLICY "ai_logs_admin_select_all"
  ON public.ai_request_logs
  FOR SELECT TO authenticated
  USING (public.is_super_admin());

DROP POLICY IF EXISTS "Admins can view all feedback" ON public.ai_feedback;
CREATE POLICY "Admins can view all feedback"
  ON public.ai_feedback
  FOR SELECT TO authenticated
  USING (public.is_super_admin());

-- ------------------------------------------------------------------------------
-- 2. [QA-02] Align ai_training_datasets & System Health telemetry with governance
-- ------------------------------------------------------------------------------

DROP POLICY IF EXISTS "ai_training_admin_all" ON public.ai_training_datasets;
CREATE POLICY "ai_training_admin_all"
  ON public.ai_training_datasets
  FOR ALL TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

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
BEGIN
  IF COALESCE(current_setting('request.jwt.claim.role', true), '') <> 'service_role'
     AND NOT public.is_super_admin() THEN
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
