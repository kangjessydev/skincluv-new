-- ==============================================================================
-- Migration 101: Batch A Critical Security, UU PDP Consent, Refund Pass Revocation & AI Tuning
-- Addresses Clean-Room Audit findings: [DB-H01], [DB-H02], [DB-H03], [PAY-H01], [CODE-H01]
-- Idempotent & preserves Invariants 1-23 (universal_ai, face_validation=0, ON DELETE SET NULL).
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. [DB-H01] Fail-closed UU PDP consent enforcement in get_chatbot_scans_by_period
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_chatbot_scans_by_period(
  p_start_date DATE,
  p_end_date DATE,
  p_tz_offset_minutes INT DEFAULT -420
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID;
  v_master_consented BOOLEAN := false;
  v_face_consented BOOLEAN := false;
  v_product_consented BOOLEAN := false;
  v_start TIMESTAMPTZ;
  v_end TIMESTAMPTZ;
  v_face_matches JSONB := '[]'::jsonb;
  v_ing_matches JSONB := '[]'::jsonb;
  v_nearest_before JSONB := NULL;
  v_nearest_after JSONB := NULL;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('error', 'unauthorized', 'matches', '[]'::jsonb);
  END IF;

  IF (p_end_date - p_start_date) > 90 THEN
    RETURN jsonb_build_object('error', 'range_too_large', 'message', 'Rentang tanggal maksimal 90 hari');
  END IF;

  -- Fail-closed UU PDP consent check before reading any personal biometric or product history
  SELECT
    (chatbot_scan_master_consent IS TRUE),
    COALESCE(chatbot_face_scan_consent, true),
    COALESCE(chatbot_product_scan_consent, true)
  INTO v_master_consented, v_face_consented, v_product_consented
  FROM public.profiles
  WHERE id = v_uid;

  IF NOT COALESCE(v_master_consented, false) THEN
    RETURN jsonb_build_object(
      'requested_start', p_start_date,
      'requested_end', p_end_date,
      'master_consented', false,
      'has_matches', false,
      'face_scans', '[]'::jsonb,
      'ingredient_scans', '[]'::jsonb,
      'nearest_before', NULL,
      'nearest_after', NULL
    );
  END IF;

  -- Konversi tanggal lokal ke interval UTC half-open [v_start, v_end)
  v_start := (p_start_date::timestamp + (COALESCE(p_tz_offset_minutes, -420) || ' minutes')::interval) AT TIME ZONE 'UTC';
  v_end   := (((p_end_date + interval '1 day')::date)::timestamp + (COALESCE(p_tz_offset_minutes, -420) || ' minutes')::interval) AT TIME ZONE 'UTC';

  IF v_face_consented THEN
    SELECT COALESCE(jsonb_agg(f_row), '[]'::jsonb)
    INTO v_face_matches
    FROM (
      SELECT jsonb_build_object(
        'id', fs.id,
        'scanned_at', fs.created_at,
        'local_date', (fs.created_at AT TIME ZONE 'Asia/Jakarta')::date,
        'capture_hour', EXTRACT(HOUR FROM (fs.created_at AT TIME ZONE 'Asia/Jakarta')),
        'overall_score', fs.overall_score,
        'skin_type', fs.skin_type,
        'skin_status_title', fs.skin_status_title,
        'skin_concerns', fs.skin_concerns,
        'hero_actives', fs.product_recommendations,
        'is_repeat', COALESCE(fs.is_repeat, false),
        'area_evaluations', fs.area_evaluations
      ) AS f_row
      FROM public.face_scans fs
      WHERE fs.user_id = v_uid
        AND fs.created_at >= v_start
        AND fs.created_at < v_end
      ORDER BY fs.created_at DESC
    ) sub_face;

    IF jsonb_array_length(v_face_matches) = 0 THEN
      SELECT jsonb_build_object(
        'id', fs.id,
        'local_date', (fs.created_at AT TIME ZONE 'Asia/Jakarta')::date,
        'overall_score', fs.overall_score,
        'skin_status_title', fs.skin_status_title
      )
      INTO v_nearest_before
      FROM public.face_scans fs
      WHERE fs.user_id = v_uid AND fs.created_at < v_start
      ORDER BY fs.created_at DESC
      LIMIT 1;

      SELECT jsonb_build_object(
        'id', fs.id,
        'local_date', (fs.created_at AT TIME ZONE 'Asia/Jakarta')::date,
        'overall_score', fs.overall_score,
        'skin_status_title', fs.skin_status_title
      )
      INTO v_nearest_after
      FROM public.face_scans fs
      WHERE fs.user_id = v_uid AND fs.created_at >= v_end
      ORDER BY fs.created_at ASC
      LIMIT 1;
    END IF;
  END IF;

  IF v_product_consented THEN
    SELECT COALESCE(jsonb_agg(i_row), '[]'::jsonb)
    INTO v_ing_matches
    FROM (
      SELECT jsonb_build_object(
        'id', ings.id,
        'scanned_at', ings.created_at,
        'local_date', (ings.created_at AT TIME ZONE 'Asia/Jakarta')::date,
        'product_name', ings.product_name,
        'brand', ings.brand,
        'safety_score', ings.safety_score,
        'is_safe', ings.is_safe,
        'key_ingredients', ings.key_ingredients,
        'matched_concerns', ings.matched_concerns
      ) AS i_row
      FROM public.ingredient_scans ings
      WHERE ings.user_id = v_uid
        AND ings.created_at >= v_start
        AND ings.created_at < v_end
      ORDER BY ings.created_at DESC
    ) sub_ing;
  END IF;

  RETURN jsonb_build_object(
    'requested_start', p_start_date,
    'requested_end', p_end_date,
    'master_consented', true,
    'face_scan_consented', v_face_consented,
    'product_scan_consented', v_product_consented,
    'has_matches', (jsonb_array_length(v_face_matches) > 0 OR jsonb_array_length(v_ing_matches) > 0),
    'face_scans', v_face_matches,
    'ingredient_scans', v_ing_matches,
    'nearest_before', v_nearest_before,
    'nearest_after', v_nearest_after
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_chatbot_scans_by_period(DATE, DATE, INT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_chatbot_scans_by_period(DATE, DATE, INT) TO authenticated, service_role;

-- ------------------------------------------------------------------------------
-- 2. [DB-H02] Allow authenticated self-healing INSERT on own profiles row
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = id);

-- ------------------------------------------------------------------------------
-- 3. [DB-H03] Remove legacy overbroad admin write policies (UU PDP & webhook forensics)
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "profiles_admin_update" ON public.profiles;

DROP POLICY IF EXISTS "tripay_callback_logs_admin" ON public.tripay_callback_logs;
CREATE POLICY "tripay_callback_logs_admin" ON public.tripay_callback_logs
  FOR SELECT TO authenticated
  USING (public.has_business_role());

-- ------------------------------------------------------------------------------
-- 4. [PAY-H01] Atomic Tripay REFUND handler that revokes matching active pass
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.revoke_refunded_tripay_subscription(
  p_merchant_ref text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_invoice record;
  v_was_already_refunded boolean := false;
  v_revoked_count integer := 0;
BEGIN
  SELECT id, user_id, status, reference
  INTO v_invoice
  FROM public.tripay_invoices
  WHERE merchant_ref = p_merchant_ref;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', true,
      'code', 'INVOICE_NOT_FOUND',
      'merchant_ref', p_merchant_ref,
      'revoked_subscriptions', 0
    );
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(COALESCE(v_invoice.user_id::text, p_merchant_ref), 0));

  SELECT id, user_id, status, reference
  INTO v_invoice
  FROM public.tripay_invoices
  WHERE merchant_ref = p_merchant_ref
  FOR UPDATE;

  IF v_invoice.status = 'REFUND' THEN
    v_was_already_refunded := true;
  ELSIF v_invoice.status <> 'PAID' THEN
    RETURN jsonb_build_object(
      'success', true,
      'code', 'NOT_PAID_NOOP',
      'status', v_invoice.status,
      'merchant_ref', p_merchant_ref,
      'revoked_subscriptions', 0
    );
  ELSE
    UPDATE public.tripay_invoices
    SET status = 'REFUND',
        updated_at = now()
    WHERE id = v_invoice.id
      AND status = 'PAID';
  END IF;

  IF v_invoice.user_id IS NOT NULL THEN
    UPDATE public.subscriptions
    SET status = 'cancelled',
        expires_at = LEAST(COALESCE(expires_at, now()), now())
    WHERE user_id = v_invoice.user_id
      AND status = 'active'
      AND (
        payment_ref = p_merchant_ref
        OR (v_invoice.reference IS NOT NULL AND payment_ref = v_invoice.reference)
      );
    GET DIAGNOSTICS v_revoked_count = ROW_COUNT;
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'code', CASE WHEN v_was_already_refunded THEN 'ALREADY_REFUNDED' ELSE 'REFUND_PROCESSED' END,
    'merchant_ref', p_merchant_ref,
    'revoked_subscriptions', v_revoked_count
  );
END;
$$;

REVOKE ALL ON FUNCTION public.revoke_refunded_tripay_subscription(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_refunded_tripay_subscription(text) TO service_role;

-- ------------------------------------------------------------------------------
-- 5. [CODE-H01] Restore Invariant 3 deep reasoning on face_analysis & raise chatbot max_tokens
-- ------------------------------------------------------------------------------
UPDATE public.model_configs mc
SET parameters = (COALESCE(mc.parameters, '{}'::jsonb) - 'thinking_budget') || '{"thinking_level": "high"}'::jsonb
FROM public.ai_features af
WHERE mc.feature_id = af.id
  AND af.slug = 'face_analysis'
  AND mc.provider = 'google'
  AND mc.is_active = true;

UPDATE public.model_configs mc
SET parameters = jsonb_set(COALESCE(mc.parameters, '{}'::jsonb), '{max_tokens}', '2048'::jsonb, true)
FROM public.ai_features af
WHERE mc.feature_id = af.id
  AND af.slug = 'chatbot'
  AND mc.provider = 'google'
  AND mc.is_active = true
  AND COALESCE((mc.parameters->>'max_tokens')::int, 0) < 2048;
