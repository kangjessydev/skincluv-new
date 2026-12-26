-- ==============================================================================
-- Migration: 20240001000107_admin_sintesis_fixes.sql
-- Description (Admin Cleanup Batch — ADR 005):
--   1. Updates public.cs_list_customers(...) to support dynamic tier filtering
--      and KPI breakdowns (comply_monthly, brand_suite_monthly, free, legacy).
--   2. Updates public.admin_manual_create_and_settle_pass(...) with safe optional
--      defaults: p_duration_days (14/30/60/90, default 30) and p_is_comped
--      (default false; records Rp 0 with settlement_type = 'ADMIN_COMPED' so
--      Founding Partner grants do not pollute revenue KPIs).
--      Drops the old 3-arg signature to prevent PostgREST overload ambiguity.
--   3. Excludes settlement_type = 'ADMIN_COMPED' from revenue_idr &
--      paid_invoices_count in public.get_admin_financial_summary(...).
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. cs_list_customers: dynamic tier filter & breakdown KPIs
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.cs_list_customers(
  p_search text DEFAULT NULL,
  p_tier   text DEFAULT 'ALL',
  p_role   text DEFAULT 'ALL',
  p_limit  integer DEFAULT 50,
  p_offset integer DEFAULT 0
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_limit       integer := LEAST(GREATEST(COALESCE(p_limit, 50), 1), 200);
  v_offset      integer := GREATEST(COALESCE(p_offset, 0), 0);
  v_tier        text := upper(trim(COALESCE(p_tier, 'ALL')));
  v_role        text := upper(trim(COALESCE(p_role, 'ALL')));
  v_search_raw  text := trim(COALESCE(p_search, ''));
  v_search_like text;
  v_total_count integer := 0;
  v_items       jsonb := '[]'::jsonb;
  v_kpis        jsonb;
  v_breakdown   jsonb := '[]'::jsonb;
BEGIN
  IF NOT public.has_users_crm_role() THEN
    RAISE EXCEPTION 'Akses ditolak: hanya staf CRM / Admin terotorisasi yang berhak mengakses direktori pelanggan';
  END IF;

  IF v_search_raw <> '' THEN
    v_search_like := '%' || replace(replace(replace(v_search_raw, '\', '\\'), '%', '\%'), '_', '\_') || '%';
  END IF;

  WITH base_users AS (
    SELECT
      p.id,
      p.full_name,
      p.username,
      p.created_at,
      ur.primary_role AS role,
      COALESCE(cb.balance, 0) AS balance,
      COALESCE(sub.tier_slug, 'free') AS tier_slug,
      COALESCE(sub.tier_name, 'Free') AS tier_name,
      (sub.id IS NOT NULL) AS is_sub_active,
      sub.expires_at
    FROM public.profiles p
    LEFT JOIN LATERAL (
      SELECT ur_inner.role AS primary_role
      FROM public.user_roles ur_inner
      WHERE ur_inner.user_id = p.id
      ORDER BY
        CASE ur_inner.role
          WHEN 'super_admin' THEN 1
          WHEN 'admin' THEN 2
          WHEN 'tech_lead' THEN 3
          WHEN 'business_lead' THEN 4
          WHEN 'clinical_reviewer' THEN 5
          WHEN 'support_agent' THEN 6
          ELSE 99
        END ASC
      LIMIT 1
    ) ur ON true
    LEFT JOIN public.coin_balances cb ON cb.user_id = p.id
    LEFT JOIN LATERAL (
      SELECT
        s.id,
        s.expires_at,
        t.slug AS tier_slug,
        t.name AS tier_name
      FROM public.subscriptions s
      JOIN public.subscription_tiers t ON t.id = s.tier_id
      WHERE s.user_id = p.id
        AND s.status = 'active'
        AND (s.expires_at IS NULL OR s.expires_at > now())
        AND t.slug <> 'free'
      ORDER BY s.created_at DESC
      LIMIT 1
    ) sub ON true
  ),
  filtered AS (
    SELECT *
    FROM base_users b
    WHERE (
      v_search_raw = ''
      OR b.id::text ILIKE v_search_like ESCAPE '\'
      OR COALESCE(b.full_name, '') ILIKE v_search_like ESCAPE '\'
      OR COALESCE(b.username, '') ILIKE v_search_like ESCAPE '\'
    )
    AND (
      v_tier = 'ALL'
      OR (v_tier = 'FREE' AND NOT b.is_sub_active)
      OR (v_tier IN ('COMPLY', 'COMPLY_MONTHLY') AND b.is_sub_active AND lower(b.tier_slug) = 'comply_monthly')
      OR (v_tier IN ('BRAND_SUITE', 'BRAND_SUITE_MONTHLY') AND b.is_sub_active AND lower(b.tier_slug) = 'brand_suite_monthly')
      OR (v_tier = 'PRO' AND b.is_sub_active AND lower(b.tier_slug) IN ('premium', 'pro'))
      OR (v_tier = 'GLOW' AND b.is_sub_active AND lower(b.tier_slug) = 'glow')
      OR (
        v_tier NOT IN ('ALL', 'FREE', 'COMPLY', 'COMPLY_MONTHLY', 'BRAND_SUITE', 'BRAND_SUITE_MONTHLY', 'PRO', 'GLOW')
        AND b.is_sub_active
        AND lower(b.tier_slug) = lower(v_tier)
      )
    )
    AND (
      v_role = 'ALL'
      OR (v_role = 'CUSTOMER' AND b.role IS NULL)
      OR (v_role = 'ADMIN' AND b.role IS NOT NULL)
      OR (v_role = 'STAFF' AND b.role IS NOT NULL)
      OR (v_role = 'SUPER' AND b.role IN ('super_admin', 'admin'))
      OR (v_role = 'TECH' AND b.role = 'tech_lead')
      OR (v_role = 'BUSINESS' AND b.role = 'business_lead')
      OR (v_role = 'SUPPORT' AND b.role = 'support_agent')
      OR (v_role = 'CLINICAL' AND b.role = 'clinical_reviewer')
      OR upper(COALESCE(b.role, '')) = v_role
    )
  )
  SELECT
    (SELECT count(*) FROM filtered),
    COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object(
          'id', paged.id,
          'full_name', paged.full_name,
          'username', paged.username,
          'created_at', paged.created_at,
          'role', paged.role,
          'balance', paged.balance,
          'tier_slug', paged.tier_slug,
          'tier_name', paged.tier_name,
          'is_sub_active', paged.is_sub_active,
          'expires_at', paged.expires_at
        )
        ORDER BY paged.created_at DESC
      )
      FROM (
        SELECT *
        FROM filtered
        ORDER BY created_at DESC
        LIMIT v_limit
        OFFSET v_offset
      ) paged
    ), '[]'::jsonb),
    COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object(
          'tier_slug', tb.tier_slug,
          'tier_name', tb.tier_name,
          'count', tb.cnt
        )
        ORDER BY tb.cnt DESC, tb.tier_slug ASC
      )
      FROM (
        SELECT tier_slug, tier_name, count(*)::integer AS cnt
        FROM base_users
        WHERE is_sub_active
        GROUP BY tier_slug, tier_name
      ) tb
    ), '[]'::jsonb),
    (
      SELECT jsonb_build_object(
        'total_users', count(*),
        'active_subscribers', count(*) FILTER (WHERE is_sub_active),
        'comply_subscribers', count(*) FILTER (WHERE is_sub_active AND lower(tier_slug) = 'comply_monthly'),
        'brand_suite_subscribers', count(*) FILTER (WHERE is_sub_active AND lower(tier_slug) = 'brand_suite_monthly'),
        'glow_subscribers', count(*) FILTER (WHERE is_sub_active AND lower(tier_slug) = 'glow'),
        'pro_subscribers', count(*) FILTER (WHERE is_sub_active AND lower(tier_slug) IN ('premium', 'pro')),
        'staff_count', count(*) FILTER (WHERE role IS NOT NULL),
        'total_credits_circulating', COALESCE(sum(balance), 0)
      )
      FROM base_users
    )
  INTO v_total_count, v_items, v_breakdown, v_kpis;

  RETURN jsonb_build_object(
    'items', v_items,
    'total_count', v_total_count,
    'limit', v_limit,
    'offset', v_offset,
    'kpis', v_kpis || jsonb_build_object('tier_breakdown', v_breakdown)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.cs_list_customers(text, text, text, integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cs_list_customers(text, text, text, integer, integer) TO authenticated, service_role;

-- ------------------------------------------------------------------------------
-- 2. admin_manual_create_and_settle_pass: duration (14/30/60/90) & comped flag
-- ------------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.admin_manual_create_and_settle_pass(uuid, text, text);

CREATE OR REPLACE FUNCTION public.admin_manual_create_and_settle_pass(
  p_user_id       uuid,
  p_plan          text,
  p_notes         text,
  p_duration_days integer DEFAULT 30,
  p_is_comped     boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_plan_clean      text := upper(trim(COALESCE(p_plan, '')));
  v_notes_clean     text := trim(COALESCE(p_notes, ''));
  v_duration        integer := COALESCE(p_duration_days, 30);
  v_is_comped       boolean := COALESCE(p_is_comped, false);
  v_settlement_type text;
  v_amount          integer;
  v_merchant_ref    text;
  v_tier            record;
  v_prev_sub        record;
  v_final_expiry    timestamptz;
  v_res             jsonb;
BEGIN
  IF NOT public.has_business_role() THEN
    RAISE EXCEPTION 'Unauthorized: Hanya Business Lead atau Super Admin yang berhak menerbitkan pass manual.';
  END IF;

  IF char_length(v_notes_clean) < 3 THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'NOTES_REQUIRED',
      'message', 'Catatan alasan penerbitan pass minimal 3 karakter wajib diisi.'
    );
  END IF;

  IF v_duration NOT IN (14, 30, 60, 90) THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'INVALID_DURATION',
      'message', 'Durasi paket manual harus 14, 30, 60, atau 90 hari.'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_user_id) THEN
    RETURN jsonb_build_object('success', false, 'message', 'Pengguna tidak ditemukan.');
  END IF;

  SELECT id, slug, name, price_idr
  INTO v_tier
  FROM public.subscription_tiers
  WHERE is_active = true
    AND slug <> 'free'
    AND (lower(slug) = lower(v_plan_clean) OR lower(name) = lower(v_plan_clean))
  LIMIT 1;

  IF v_tier IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'INVALID_TIER',
      'message', 'Paket berbayar aktif tidak ditemukan atau tidak valid untuk pass manual.'
    );
  END IF;

  SELECT s.id, s.tier_id, s.status, s.expires_at
  INTO v_prev_sub
  FROM public.subscriptions s
  WHERE s.user_id = p_user_id
  ORDER BY s.created_at DESC
  LIMIT 1;

  v_amount := CASE WHEN v_is_comped THEN 0 ELSE v_tier.price_idr END;
  v_settlement_type := CASE WHEN v_is_comped THEN 'ADMIN_COMPED' ELSE 'ADMIN_MANUAL' END;
  v_merchant_ref := (CASE WHEN v_is_comped THEN 'COMPED-' ELSE 'MANUAL-' END)
    || upper(v_tier.slug) || '-' || to_char(now(), 'YYMMDDHH24MISS')
    || '-' || substr(gen_random_uuid()::text, 1, 6);

  INSERT INTO public.tripay_invoices (
    user_id,
    merchant_ref,
    reference,
    amount_idr,
    total_amount_idr,
    plan,
    status,
    settlement_type,
    admin_notes,
    settled_by
  ) VALUES (
    p_user_id,
    v_merchant_ref,
    v_merchant_ref,
    v_amount,
    v_amount,
    v_tier.slug,
    'UNPAID',
    v_settlement_type,
    v_notes_clean,
    auth.uid()
  );

  v_res := public.process_tripay_payment(
    v_merchant_ref,
    v_merchant_ref,
    v_amount
  );

  IF NOT COALESCE((v_res->>'success')::boolean, false) THEN
    RETURN v_res;
  END IF;

  -- Override expiry explicitly when non-30d duration or comped access is requested
  IF v_duration <> 30 OR v_is_comped THEN
    IF v_prev_sub.id IS NOT NULL
       AND v_prev_sub.tier_id = v_tier.id
       AND v_prev_sub.status = 'active'
       AND v_prev_sub.expires_at IS NOT NULL
       AND v_prev_sub.expires_at > now() THEN
      v_final_expiry := LEAST(
        now() + interval '180 days',
        v_prev_sub.expires_at + make_interval(days => v_duration)
      );
    ELSE
      v_final_expiry := now() + make_interval(days => v_duration);
    END IF;

    UPDATE public.subscriptions
    SET expires_at = v_final_expiry,
        quota_reset_at = v_final_expiry
    WHERE user_id = p_user_id
      AND payment_ref = v_merchant_ref;

    v_res := v_res || jsonb_build_object(
      'new_expires_at', v_final_expiry,
      'total_days', v_duration
    );
  END IF;

  UPDATE public.tripay_invoices
  SET settlement_type = v_settlement_type,
      admin_notes = v_notes_clean,
      settled_by = auth.uid(),
      updated_at = now()
  WHERE merchant_ref = v_merchant_ref;

  PERFORM public.record_admin_audit_log(
    CASE WHEN v_is_comped THEN 'MANUAL_CREATE_COMPED_PASS' ELSE 'MANUAL_CREATE_AND_SETTLE_PASS' END,
    'tripay_invoices',
    v_merchant_ref,
    jsonb_build_object(
      'target_user_id', p_user_id,
      'tier_slug', v_tier.slug,
      'amount_idr', v_amount,
      'duration_days', v_duration,
      'is_comped', v_is_comped,
      'notes', v_notes_clean
    )
  );

  RETURN jsonb_build_object(
    'success', true,
    'message', CASE
      WHEN v_is_comped THEN 'Akses gratis partner berhasil diaktifkan (' || v_duration || ' hari).'
      ELSE 'Pass manual berhasil dibuat dan diaktifkan (' || v_duration || ' hari).'
    END,
    'merchant_ref', v_merchant_ref,
    'is_comped', v_is_comped,
    'duration_days', v_duration,
    'amount_idr', v_amount,
    'details', v_res
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_manual_create_and_settle_pass(uuid, text, text, integer, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_manual_create_and_settle_pass(uuid, text, text, integer, boolean) TO authenticated, service_role;

-- ------------------------------------------------------------------------------
-- 3. get_admin_financial_summary: exclude ADMIN_COMPED from paid KPI counts
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_admin_financial_summary(
  p_start      timestamptz DEFAULT NULL,
  p_end        timestamptz DEFAULT NULL,
  p_prev_start timestamptz DEFAULT NULL,
  p_prev_end   timestamptz DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_wac_rate_idr      numeric := 16000.00;
  v_wac_rate_source   text := 'fallback_default';
  v_curr_metrics      jsonb;
  v_prev_metrics      jsonb := NULL;
  v_feature_breakdown jsonb := '[]'::jsonb;
  v_provider_runway   jsonb := '[]'::jsonb;
  v_daily_series      jsonb := '[]'::jsonb;
  v_series_start      timestamptz;
  v_series_end        timestamptz;
BEGIN
  IF NOT public.has_business_role() THEN
    RAISE EXCEPTION 'Akses ditolak: hanya Business Lead atau Super Admin yang dapat mengakses agregasi finansial';
  END IF;

  SELECT
    CASE
      WHEN COALESCE(sum(credited_amount_usd), 0) > 0 AND COALESCE(sum(amount_paid_idr), 0) > 0
        THEN ROUND(sum(amount_paid_idr) / sum(credited_amount_usd), 2)
      ELSE 16000.00
    END,
    CASE
      WHEN COALESCE(sum(credited_amount_usd), 0) > 0 AND COALESCE(sum(amount_paid_idr), 0) > 0
        THEN 'deposits'
      ELSE 'fallback_default'
    END
  INTO v_wac_rate_idr, v_wac_rate_source
  FROM public.provider_deposits
  WHERE credited_amount_usd > 0;

  SELECT jsonb_build_object(
    'revenue_idr', COALESCE((
      SELECT sum(COALESCE(total_amount_idr, amount_idr, 0))
      FROM public.tripay_invoices
      WHERE status = 'PAID'
        AND COALESCE(settlement_type, '') <> 'ADMIN_COMPED'
        AND (p_start IS NULL OR COALESCE(paid_at, created_at) >= p_start)
        AND (p_end IS NULL OR COALESCE(paid_at, created_at) <= p_end)
    ), 0),
    'paid_invoices_count', COALESCE((
      SELECT count(*)
      FROM public.tripay_invoices
      WHERE status = 'PAID'
        AND COALESCE(settlement_type, '') <> 'ADMIN_COMPED'
        AND (p_start IS NULL OR COALESCE(paid_at, created_at) >= p_start)
        AND (p_end IS NULL OR COALESCE(paid_at, created_at) <= p_end)
    ), 0),
    'cost_usd', COALESCE(ai.cost_usd, 0),
    'total_calls', COALESCE(ai.total_calls, 0),
    'total_tokens', COALESCE(ai.total_tokens, 0),
    'input_tokens', COALESCE(ai.input_tokens, 0),
    'output_tokens', COALESCE(ai.output_tokens, 0),
    'deposit_paid_idr', COALESCE(dep.deposit_paid_idr, 0),
    'deposit_credited_usd', COALESCE(dep.deposit_credited_usd, 0),
    'deposit_credited_tokens', COALESCE(dep.deposit_credited_tokens, 0),
    'deposits_count', COALESCE(dep.deposits_count, 0)
  )
  INTO v_curr_metrics
  FROM (
    SELECT
      COALESCE(sum(COALESCE(cost_usd, 0)), 0) AS cost_usd,
      count(*) AS total_calls,
      COALESCE(sum(COALESCE(tokens_used, 0)), 0) AS total_tokens,
      COALESCE(sum(COALESCE(input_tokens, 0)), 0) AS input_tokens,
      COALESCE(sum(COALESCE(output_tokens, 0)), 0) AS output_tokens
    FROM public.ai_request_logs
    WHERE status = 'success'
      AND (p_start IS NULL OR created_at >= p_start)
      AND (p_end IS NULL OR created_at <= p_end)
  ) ai
  CROSS JOIN (
    SELECT
      COALESCE(sum(amount_paid_idr), 0) AS deposit_paid_idr,
      COALESCE(sum(COALESCE(credited_amount_usd, 0)), 0) AS deposit_credited_usd,
      COALESCE(sum(COALESCE(credited_tokens, 0)), 0) AS deposit_credited_tokens,
      count(*) AS deposits_count
    FROM public.provider_deposits
    WHERE (p_start IS NULL OR deposited_at >= p_start)
      AND (p_end IS NULL OR deposited_at <= p_end)
  ) dep;

  IF p_prev_start IS NOT NULL AND p_prev_end IS NOT NULL THEN
    SELECT jsonb_build_object(
      'revenue_idr', COALESCE((
        SELECT sum(COALESCE(total_amount_idr, amount_idr, 0))
        FROM public.tripay_invoices
        WHERE status = 'PAID'
          AND COALESCE(settlement_type, '') <> 'ADMIN_COMPED'
          AND COALESCE(paid_at, created_at) >= p_prev_start
          AND COALESCE(paid_at, created_at) <= p_prev_end
      ), 0),
      'paid_invoices_count', COALESCE((
        SELECT count(*)
        FROM public.tripay_invoices
        WHERE status = 'PAID'
          AND COALESCE(settlement_type, '') <> 'ADMIN_COMPED'
          AND COALESCE(paid_at, created_at) >= p_prev_start
          AND COALESCE(paid_at, created_at) <= p_prev_end
      ), 0),
      'cost_usd', COALESCE(ai.cost_usd, 0),
      'total_calls', COALESCE(ai.total_calls, 0),
      'total_tokens', COALESCE(ai.total_tokens, 0),
      'input_tokens', COALESCE(ai.input_tokens, 0),
      'output_tokens', COALESCE(ai.output_tokens, 0),
      'deposit_paid_idr', COALESCE(dep.deposit_paid_idr, 0),
      'deposit_credited_usd', COALESCE(dep.deposit_credited_usd, 0),
      'deposit_credited_tokens', COALESCE(dep.deposit_credited_tokens, 0),
      'deposits_count', COALESCE(dep.deposits_count, 0)
    )
    INTO v_prev_metrics
    FROM (
      SELECT
        COALESCE(sum(COALESCE(cost_usd, 0)), 0) AS cost_usd,
        count(*) AS total_calls,
        COALESCE(sum(COALESCE(tokens_used, 0)), 0) AS total_tokens,
        COALESCE(sum(COALESCE(input_tokens, 0)), 0) AS input_tokens,
        COALESCE(sum(COALESCE(output_tokens, 0)), 0) AS output_tokens
      FROM public.ai_request_logs
      WHERE status = 'success'
        AND created_at >= p_prev_start
        AND created_at <= p_prev_end
    ) ai
    CROSS JOIN (
      SELECT
        COALESCE(sum(amount_paid_idr), 0) AS deposit_paid_idr,
        COALESCE(sum(COALESCE(credited_amount_usd, 0)), 0) AS deposit_credited_usd,
        COALESCE(sum(COALESCE(credited_tokens, 0)), 0) AS deposit_credited_tokens,
        count(*) AS deposits_count
      FROM public.provider_deposits
      WHERE deposited_at >= p_prev_start
        AND deposited_at <= p_prev_end
    ) dep;
  END IF;

  SELECT COALESCE(jsonb_agg(sub ORDER BY sub.slug), '[]'::jsonb)
  INTO v_feature_breakdown
  FROM (
    SELECT
      f.id AS feature_id,
      f.slug,
      f.name,
      f.credit_cost,
      count(l.id) AS calls,
      COALESCE(sum(COALESCE(l.tokens_used, 0)), 0) AS total_tokens,
      COALESCE(min(l.tokens_used) FILTER (WHERE l.tokens_used > 0), 0) AS min_tokens,
      COALESCE(max(l.tokens_used), 0) AS max_tokens,
      COALESCE(sum(COALESCE(l.input_tokens, 0)), 0) AS input_tokens,
      COALESCE(sum(COALESCE(l.output_tokens, 0)), 0) AS output_tokens,
      COALESCE(sum(COALESCE(l.cost_usd, 0)), 0) AS cost_usd
    FROM public.ai_features f
    LEFT JOIN public.ai_request_logs l
      ON l.feature_id = f.id
     AND l.status = 'success'
     AND (p_start IS NULL OR l.created_at >= p_start)
     AND (p_end IS NULL OR l.created_at <= p_end)
    WHERE f.is_active = true
    GROUP BY f.id, f.slug, f.name, f.credit_cost
  ) sub;

  SELECT COALESCE(jsonb_agg(sub ORDER BY sub.provider_name), '[]'::jsonb)
  INTO v_provider_runway
  FROM (
    WITH dep_all AS (
      SELECT
        provider_id,
        sum(amount_paid_idr) AS total_paid_idr,
        sum(COALESCE(credited_amount_usd, 0)) AS total_credited_usd,
        sum(COALESCE(credited_tokens, 0)) AS total_credited_tokens,
        min(deposited_at) AS first_deposited_at,
        sum(amount_paid_idr) FILTER (WHERE credited_amount_usd > 0) AS usd_paid_idr,
        sum(credited_amount_usd) FILTER (WHERE credited_amount_usd > 0) AS usd_credited_only
      FROM public.provider_deposits
      GROUP BY provider_id
    ),
    usage_since_dep AS (
      SELECT
        l.provider_id,
        sum(COALESCE(l.cost_usd, 0)) AS total_cost_usd,
        sum(COALESCE(l.tokens_used, 0)) AS total_tokens_used
      FROM public.ai_request_logs l
      LEFT JOIN dep_all d ON d.provider_id = l.provider_id
      WHERE l.provider_id IS NOT NULL
        AND l.status = 'success'
        AND (d.first_deposited_at IS NULL OR l.created_at >= d.first_deposited_at)
      GROUP BY l.provider_id
    ),
    burn_stats AS (
      SELECT
        provider_id,
        count(*) AS calls_total,
        COALESCE(sum(COALESCE(cost_usd, 0)) FILTER (WHERE created_at >= now() - interval '7 days'), 0) AS burn_7d_usd,
        COALESCE(sum(COALESCE(tokens_used, 0)) FILTER (WHERE created_at >= now() - interval '7 days'), 0) AS burn_7d_tokens,
        count(*) FILTER (WHERE created_at >= now() - interval '7 days') AS burn_7d_calls,
        COALESCE(sum(COALESCE(cost_usd, 0)) FILTER (WHERE created_at >= now() - interval '30 days'), 0) AS burn_30d_usd,
        COALESCE(sum(COALESCE(tokens_used, 0)) FILTER (WHERE created_at >= now() - interval '30 days'), 0) AS burn_30d_tokens,
        count(*) FILTER (WHERE created_at >= now() - interval '30 days') AS burn_30d_calls
      FROM public.ai_request_logs
      WHERE provider_id IS NOT NULL
        AND status = 'success'
      GROUP BY provider_id
    )
    SELECT
      p.id AS provider_id,
      p.name AS provider_name,
      p.category,
      p.billing_type,
      p.currency,
      COALESCE(da.total_paid_idr, 0) AS total_paid_idr,
      COALESCE(da.total_credited_usd, 0) AS total_credited_usd,
      COALESCE(da.total_credited_tokens, 0) AS total_credited_tokens,
      COALESCE(usd.total_cost_usd, 0) AS total_cost_usd,
      COALESCE(usd.total_tokens_used, 0) AS total_tokens_used,
      CASE
        WHEN p.billing_type = 'prepaid_usd'
          THEN COALESCE(da.total_credited_usd, 0) - COALESCE(usd.total_cost_usd, 0)
        ELSE NULL
      END AS remaining_usd,
      CASE
        WHEN p.billing_type = 'prepaid_tokens'
          THEN COALESCE(da.total_credited_tokens, 0) - COALESCE(usd.total_tokens_used, 0)
        ELSE NULL
      END AS remaining_tokens,
      CASE
        WHEN COALESCE(da.usd_credited_only, 0) > 0 AND COALESCE(da.usd_paid_idr, 0) > 0
          THEN ROUND(da.usd_paid_idr / da.usd_credited_only, 2)
        ELSE NULL
      END AS average_effective_rate_idr,
      COALESCE(bs.calls_total, 0) AS calls_total,
      COALESCE(bs.burn_7d_usd, 0) AS burn_7d_usd,
      COALESCE(bs.burn_7d_tokens, 0) AS burn_7d_tokens,
      COALESCE(bs.burn_7d_calls, 0) AS burn_7d_calls,
      COALESCE(bs.burn_30d_usd, 0) AS burn_30d_usd,
      COALESCE(bs.burn_30d_tokens, 0) AS burn_30d_tokens,
      COALESCE(bs.burn_30d_calls, 0) AS burn_30d_calls
    FROM public.ai_providers p
    LEFT JOIN dep_all da ON da.provider_id = p.id
    LEFT JOIN usage_since_dep usd ON usd.provider_id = p.id
    LEFT JOIN burn_stats bs ON bs.provider_id = p.id
    WHERE p.is_active = true
  ) sub;

  v_series_end := COALESCE(p_end, now());
  v_series_start := GREATEST(COALESCE(p_start, v_series_end - interval '90 days'), v_series_end - interval '365 days');

  SELECT COALESCE(jsonb_agg(sub ORDER BY sub.date), '[]'::jsonb)
  INTO v_daily_series
  FROM (
    WITH days AS (
      SELECT generate_series(
        (v_series_start AT TIME ZONE 'Asia/Jakarta')::date,
        (v_series_end AT TIME ZONE 'Asia/Jakarta')::date,
        interval '1 day'
      )::date AS day_wib
    ),
    rev AS (
      SELECT
        (COALESCE(paid_at, created_at) AT TIME ZONE 'Asia/Jakarta')::date AS day_wib,
        sum(COALESCE(total_amount_idr, amount_idr, 0)) AS revenue_idr
      FROM public.tripay_invoices
      WHERE status = 'PAID'
        AND COALESCE(settlement_type, '') <> 'ADMIN_COMPED'
        AND COALESCE(paid_at, created_at) >= v_series_start
        AND COALESCE(paid_at, created_at) <= v_series_end
      GROUP BY 1
    ),
    ai_day AS (
      SELECT
        (created_at AT TIME ZONE 'Asia/Jakarta')::date AS day_wib,
        sum(COALESCE(cost_usd, 0)) AS cost_usd,
        count(*) AS calls
      FROM public.ai_request_logs
      WHERE status = 'success'
        AND created_at >= v_series_start
        AND created_at <= v_series_end
      GROUP BY 1
    ),
    dep_day AS (
      SELECT
        (deposited_at AT TIME ZONE 'Asia/Jakarta')::date AS day_wib,
        sum(amount_paid_idr) AS deposits_idr
      FROM public.provider_deposits
      WHERE deposited_at >= v_series_start
        AND deposited_at <= v_series_end
      GROUP BY 1
    )
    SELECT
      to_char(d.day_wib, 'YYYY-MM-DD') AS date,
      COALESCE(r.revenue_idr, 0) AS revenue_idr,
      COALESCE(a.cost_usd, 0) AS cost_usd,
      COALESCE(dp.deposits_idr, 0) AS deposits_idr,
      COALESCE(a.calls, 0) AS calls
    FROM days d
    LEFT JOIN rev r ON r.day_wib = d.day_wib
    LEFT JOIN ai_day a ON a.day_wib = d.day_wib
    LEFT JOIN dep_day dp ON dp.day_wib = d.day_wib
  ) sub;

  RETURN jsonb_build_object(
    'wac_rate_idr', v_wac_rate_idr,
    'wac_rate_source', v_wac_rate_source,
    'window', jsonb_build_object(
      'start', p_start,
      'end', p_end,
      'prev_start', p_prev_start,
      'prev_end', p_prev_end
    ),
    'current', v_curr_metrics,
    'previous', v_prev_metrics,
    'feature_breakdown', v_feature_breakdown,
    'provider_runway', v_provider_runway,
    'daily_series', v_daily_series
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_admin_financial_summary(timestamptz, timestamptz, timestamptz, timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_admin_financial_summary(timestamptz, timestamptz, timestamptz, timestamptz) TO authenticated, service_role;
