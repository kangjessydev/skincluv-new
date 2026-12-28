-- ==============================================================================
-- Migration: 20240001000111_admin_sintesis_funnel_summary.sql
-- Description (Admin Rebuild Batch 1 — Skincluv Sintesis Command Center):
--   Creates thin read-only RPC `public.admin_get_sintesis_funnel_summary()`
--   returning real WIB (Asia/Jakarta) aggregates across:
--     1. `plg_today`: script_checks, inci_checks, safe_rewrites_month,
--        anon_quota_hits_today (from `public_tool_usage` & `ai_request_logs`)
--     2. `subscribers`: comply_active, brand_suite_active,
--        founding_partner_active, expiring_7d_count (`subscriptions` + `tripay_invoices`)
--     3. `widgets`: published_count, total_skus (`brand_widgets` non-demo +
--        active `brand_widget_products`)
--     4. `action_queue`: open_cs_messages, unpaid_invoices_7d_count,
--        recent_unpaid_invoices (max 5), expiring_promos_7d (`subscription_tiers`)
--     5. `revenue_month_idr` & `paid_invoices_month_count` (WIB month PAID net,
--        excluding `ADMIN_COMPED`)
--
-- RBAC & Invariant 16 Isolation:
--   - Rejects non-staff / regular users (`NOT (public.is_admin() OR public.has_any_staff_role())`).
--   - Financial & invoice fields (`revenue_month_idr`, `paid_invoices_month_count`,
--     `unpaid_invoices_7d_count`, `recent_unpaid_invoices`) are populated ONLY for
--     `public.has_business_role()`; non-business roles (e.g. `support_agent`,
--     `tech_lead`, `clinical_reviewer`) strictly receive NULL / [].
--   - `open_cs_messages` is populated ONLY for `public.has_users_crm_role()`.
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.admin_get_sintesis_funnel_summary()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_now                     timestamptz := now();
  v_wib_today               date        := (v_now AT TIME ZONE 'Asia/Jakarta')::date;
  v_wib_day_start           timestamptz := (v_wib_today::timestamp AT TIME ZONE 'Asia/Jakarta');
  v_wib_month_start         timestamptz := (date_trunc('month', v_wib_today)::timestamp AT TIME ZONE 'Asia/Jakarta');
  v_wib_month_key           text        := to_char(v_wib_today, 'YYYY-MM');

  v_can_business            boolean     := public.has_business_role();
  v_can_crm                 boolean     := public.has_users_crm_role();

  -- 1. PLG Today & Monthly Safe Rewrites
  v_script_checks           integer     := 0;
  v_inci_checks             integer     := 0;
  v_anon_quota_hits_today   integer     := 0;
  v_ptu_rewrites_month      integer     := 0;
  v_log_rewrites_month      integer     := 0;
  v_safe_rewrites_month     integer     := 0;

  -- 2. Active Subscribers
  v_comply_active           integer     := 0;
  v_brand_suite_active      integer     := 0;
  v_founding_partner_active integer     := 0;
  v_expiring_7d_count       integer     := 0;

  -- 3. Hosted Brand Widgets (excluding system demo)
  v_published_widgets       integer     := 0;
  v_total_skus              integer     := 0;

  -- 4. Action Queue & Revenue (RBAC-gated)
  v_open_cs_messages        integer     := NULL;
  v_unpaid_invoices_7d      integer     := NULL;
  v_recent_unpaid_invoices  jsonb       := '[]'::jsonb;
  v_expiring_promos_7d      jsonb       := '[]'::jsonb;
  v_revenue_month_idr       bigint      := NULL;
  v_paid_invoices_month     integer     := NULL;
BEGIN
  -- Strict staff RBAC gate: rejects anon & non-staff regular users.
  -- Allows `is_admin()` (super_admin, admin, tech_lead, business_lead) plus
  -- support_agent & clinical_reviewer via `has_any_staff_role()` while strictly
  -- gating financial/CRM payloads below (Invariant 16).
  IF NOT (public.is_admin() OR public.has_any_staff_role()) THEN
    RAISE EXCEPTION 'Akses ditolak: hanya staf admin terotorisasi yang berhak membaca ringkasan Sintesis.'
      USING ERRCODE = '42501';
  END IF;

  -- 1. PLG Funnel Today (WIB) + Safe Rewrites This WIB Month
  SELECT
    COALESCE(sum(usage_count) FILTER (
      WHERE tool_type = 'script_check'
        AND updated_at >= v_wib_day_start
    ), 0)::integer,
    COALESCE(sum(usage_count) FILTER (
      WHERE tool_type = 'inci_check'
        AND updated_at >= v_wib_day_start
    ), 0)::integer,
    COALESCE(count(*) FILTER (
      WHERE tool_type IN ('script_check', 'inci_check')
        AND usage_count >= 3
        AND updated_at >= v_wib_day_start
    ), 0)::integer,
    COALESCE(sum(usage_count) FILTER (
      WHERE tool_type = 'safe_rewrite'
        AND (
          (client_hash LIKE 'user:%:____-__' AND right(client_hash, 7) = v_wib_month_key)
          OR (client_hash NOT LIKE 'user:%:____-__' AND updated_at >= v_wib_month_start)
        )
    ), 0)::integer
  INTO
    v_script_checks,
    v_inci_checks,
    v_anon_quota_hits_today,
    v_ptu_rewrites_month
  FROM public.public_tool_usage;

  SELECT COALESCE(count(*), 0)::integer
  INTO v_log_rewrites_month
  FROM public.ai_request_logs
  WHERE status = 'success'
    AND created_at >= v_wib_month_start
    AND COALESCE(raw_output->>'mode', '') = 'safe_rewrite';

  v_safe_rewrites_month := GREATEST(v_ptu_rewrites_month, v_log_rewrites_month);

  -- 2. Active Paid Subscribers & Founding Partners (deduplicated per user)
  WITH active_subs AS (
    SELECT DISTINCT ON (s.user_id)
      s.user_id,
      s.expires_at,
      lower(t.slug) AS tier_slug,
      EXISTS (
        SELECT 1
        FROM public.tripay_invoices ti
        WHERE ti.merchant_ref = s.payment_ref
          AND ti.status = 'PAID'
          AND COALESCE(ti.settlement_type, '') = 'ADMIN_COMPED'
      ) AS is_founding_partner
    FROM public.subscriptions s
    JOIN public.subscription_tiers t ON t.id = s.tier_id
    WHERE s.status = 'active'
      AND (s.expires_at IS NULL OR s.expires_at > v_now)
      AND lower(t.slug) <> 'free'
    ORDER BY s.user_id, s.created_at DESC
  )
  SELECT
    COALESCE(count(*) FILTER (WHERE tier_slug = 'comply_monthly'), 0)::integer,
    COALESCE(count(*) FILTER (WHERE tier_slug = 'brand_suite_monthly'), 0)::integer,
    COALESCE(count(*) FILTER (WHERE is_founding_partner), 0)::integer,
    COALESCE(count(*) FILTER (
      WHERE expires_at IS NOT NULL
        AND expires_at > v_now
        AND expires_at <= v_now + interval '7 days'
    ), 0)::integer
  INTO
    v_comply_active,
    v_brand_suite_active,
    v_founding_partner_active,
    v_expiring_7d_count
  FROM active_subs;

  -- 3. Hosted Brand Widgets (real tenants only, excludes is_system_demo = true)
  SELECT COALESCE(count(*), 0)::integer
  INTO v_published_widgets
  FROM public.brand_widgets
  WHERE is_system_demo = false
    AND is_published = true;

  SELECT COALESCE(count(*), 0)::integer
  INTO v_total_skus
  FROM public.brand_widget_products p
  JOIN public.brand_widgets w ON w.id = p.widget_id
  WHERE w.is_system_demo = false
    AND p.is_active = true;

  -- 4a. CS Inbox Open Count (CRM roles only)
  IF v_can_crm THEN
    SELECT COALESCE(count(*), 0)::integer
    INTO v_open_cs_messages
    FROM public.contact_messages
    WHERE status = 'open';
  END IF;

  -- 4b. Expiring / Past-Due Promos within 7 days (public tier metadata)
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', t.id,
        'slug', t.slug,
        'name', t.name,
        'price_idr', t.price_idr,
        'original_price_idr', t.original_price_idr,
        'promo_badge', t.promo_badge,
        'promo_ends_at', t.promo_ends_at,
        'is_expired', (t.promo_ends_at <= v_now)
      )
      ORDER BY t.promo_ends_at ASC
    ),
    '[]'::jsonb
  )
  INTO v_expiring_promos_7d
  FROM public.subscription_tiers t
  WHERE t.is_active = true
    AND t.original_price_idr IS NOT NULL
    AND t.promo_ends_at IS NOT NULL
    AND t.promo_ends_at <= v_now + interval '7 days';

  -- 4c & 5. Business-Only Revenue & UNPAID Invoice Queue (strict Invariant 16)
  IF v_can_business THEN
    SELECT
      COALESCE(sum(COALESCE(total_amount_idr, amount_idr, 0)), 0)::bigint,
      COALESCE(count(*), 0)::integer
    INTO
      v_revenue_month_idr,
      v_paid_invoices_month
    FROM public.tripay_invoices
    WHERE status = 'PAID'
      AND COALESCE(settlement_type, '') <> 'ADMIN_COMPED'
      AND COALESCE(paid_at, created_at) >= v_wib_month_start;

    SELECT COALESCE(count(*), 0)::integer
    INTO v_unpaid_invoices_7d
    FROM public.tripay_invoices
    WHERE status = 'UNPAID'
      AND created_at >= v_now - interval '7 days';

    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'id', inv.id,
          'merchant_ref', inv.merchant_ref,
          'plan', inv.plan,
          'amount_idr', inv.amount_idr,
          'customer_name', inv.customer_name,
          'created_at', inv.created_at,
          'expired_at', inv.expired_at
        )
        ORDER BY inv.created_at DESC
      ),
      '[]'::jsonb
    )
    INTO v_recent_unpaid_invoices
    FROM (
      SELECT
        ti.id,
        ti.merchant_ref,
        ti.plan,
        COALESCE(ti.total_amount_idr, ti.amount_idr, 0)::integer AS amount_idr,
        COALESCE(NULLIF(btrim(p.full_name), ''), NULLIF(btrim(p.username), ''), 'Pelanggan') AS customer_name,
        ti.created_at,
        ti.expired_at
      FROM public.tripay_invoices ti
      LEFT JOIN public.profiles p ON p.id = ti.user_id
      WHERE ti.status = 'UNPAID'
        AND ti.created_at >= v_now - interval '7 days'
      ORDER BY ti.created_at DESC
      LIMIT 5
    ) inv;
  END IF;

  RETURN jsonb_build_object(
    'generated_at', v_now,
    'wib_date', to_char(v_wib_today, 'YYYY-MM-DD'),
    'wib_month', v_wib_month_key,
    'plg_today', jsonb_build_object(
      'script_checks', v_script_checks,
      'inci_checks', v_inci_checks,
      'safe_rewrites_month', v_safe_rewrites_month,
      'anon_quota_hits_today', v_anon_quota_hits_today
    ),
    'subscribers', jsonb_build_object(
      'comply_active', v_comply_active,
      'brand_suite_active', v_brand_suite_active,
      'founding_partner_active', v_founding_partner_active,
      'expiring_7d_count', v_expiring_7d_count
    ),
    'widgets', jsonb_build_object(
      'published_count', v_published_widgets,
      'total_skus', v_total_skus
    ),
    'action_queue', jsonb_build_object(
      'open_cs_messages', v_open_cs_messages,
      'unpaid_invoices_7d_count', v_unpaid_invoices_7d,
      'recent_unpaid_invoices', v_recent_unpaid_invoices,
      'expiring_promos_7d', v_expiring_promos_7d
    ),
    'revenue_month_idr', v_revenue_month_idr,
    'paid_invoices_month_count', v_paid_invoices_month
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_sintesis_funnel_summary() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_get_sintesis_funnel_summary() TO authenticated, service_role;
