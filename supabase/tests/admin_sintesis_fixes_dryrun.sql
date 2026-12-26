-- ==============================================================================
-- Dry-Run Test (PG 17.12 Local): Migration 107 (Admin Sintesis Fixes)
-- Safety: Executed strictly inside BEGIN ... ROLLBACK (zero persistent mutation).
-- ==============================================================================
\set ON_ERROR_STOP on
BEGIN;

\i supabase/migrations/20240001000107_admin_sintesis_fixes.sql

DO $$
DECLARE
  v_admin    uuid := '00000000-0000-0000-0000-00000000d301';
  v_comply_u uuid := '00000000-0000-0000-0000-00000000d302';
  v_brand_u  uuid := '00000000-0000-0000-0000-00000000d303';
  v_free_u   uuid := '00000000-0000-0000-0000-00000000d304';
  v_res      jsonb;
  v_fin_pre  jsonb;
  v_fin_post jsonb;
  v_list     jsonb;
  v_inv      record;
  v_sub      record;
  v_rev_pre  numeric;
  v_rev_post numeric;
  v_cnt_pre  integer;
  v_cnt_post integer;
BEGIN
  INSERT INTO auth.users (id, email, aud, role, created_at, updated_at) VALUES
    (v_admin, 'dryrun-adm107@skincluv.test', 'authenticated', 'authenticated', now(), now()),
    (v_comply_u, 'dryrun-comply107@skincluv.test', 'authenticated', 'authenticated', now(), now()),
    (v_brand_u, 'dryrun-brand107@skincluv.test', 'authenticated', 'authenticated', now(), now()),
    (v_free_u, 'dryrun-free107@skincluv.test', 'authenticated', 'authenticated', now(), now())
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.profiles (id, full_name, username) VALUES
    (v_admin, 'DryRun Admin 107', 'dryrun_adm107'),
    (v_comply_u, 'DryRun Comply 107', 'dryrun_comply107'),
    (v_brand_u, 'DryRun Brand 107', 'dryrun_brand107'),
    (v_free_u, 'DryRun Free 107', 'dryrun_free107')
  ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, username = EXCLUDED.username;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (v_admin, 'super_admin')
  ON CONFLICT DO NOTHING;

  PERFORM set_config('request.jwt.claim.sub', v_admin::text, true);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', true);

  -- [1/5] Verify old 3-arg signature removed & invalid duration rejected
  IF EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname = 'admin_manual_create_and_settle_pass'
      AND p.pronargs = 3
  ) THEN
    RAISE EXCEPTION 'FAIL [1]: old 3-arg admin_manual_create_and_settle_pass still exists';
  END IF;

  v_res := public.admin_manual_create_and_settle_pass(v_comply_u, 'comply_monthly', 'Test bad duration', 45, false);
  IF COALESCE((v_res->>'success')::boolean, true) OR v_res->>'code' <> 'INVALID_DURATION' THEN
    RAISE EXCEPTION 'FAIL [1]: expected INVALID_DURATION, got %', v_res;
  END IF;
  RAISE NOTICE 'PASS [1/5]: overload clean & invalid duration rejected.';

  -- [2/5] Verify 60-day paid pass & 90-day comped Founding Partner pass
  v_fin_pre := public.get_admin_financial_summary(now() - interval '1 day', now() + interval '1 day', NULL, NULL);
  v_rev_pre := (v_fin_pre->'current'->>'revenue_idr')::numeric;
  v_cnt_pre := (v_fin_pre->'current'->>'paid_invoices_count')::integer;

  v_res := public.admin_manual_create_and_settle_pass(v_brand_u, 'brand_suite_monthly', 'Transfer BCA 60 hari', 60, false);
  IF NOT COALESCE((v_res->>'success')::boolean, false) THEN
    RAISE EXCEPTION 'FAIL [2]: paid 60d pass failed: %', v_res;
  END IF;
  SELECT expires_at INTO v_sub FROM public.subscriptions WHERE user_id = v_brand_u ORDER BY created_at DESC LIMIT 1;
  IF EXTRACT(EPOCH FROM (v_sub.expires_at - now())) / 86400.0 < 59.5 THEN
    RAISE EXCEPTION 'FAIL [2]: expected ~60d expiry, got %', v_sub.expires_at;
  END IF;

  v_fin_pre := public.get_admin_financial_summary(now() - interval '1 day', now() + interval '1 day', NULL, NULL);
  v_rev_pre := (v_fin_pre->'current'->>'revenue_idr')::numeric;
  v_cnt_pre := (v_fin_pre->'current'->>'paid_invoices_count')::integer;

  v_res := public.admin_manual_create_and_settle_pass(v_comply_u, 'comply_monthly', 'Founding Partner Gratis 90d', 90, true);
  IF NOT COALESCE((v_res->>'success')::boolean, false) THEN
    RAISE EXCEPTION 'FAIL [2]: comped 90d pass failed: %', v_res;
  END IF;
  SELECT amount_idr, total_amount_idr, settlement_type, status INTO v_inv
  FROM public.tripay_invoices WHERE merchant_ref = v_res->>'merchant_ref';
  IF v_inv.amount_idr <> 0 OR v_inv.total_amount_idr <> 0 OR v_inv.settlement_type <> 'ADMIN_COMPED' OR v_inv.status <> 'PAID' THEN
    RAISE EXCEPTION 'FAIL [2]: comped invoice mismatch: %', v_inv;
  END IF;
  SELECT expires_at INTO v_sub FROM public.subscriptions WHERE user_id = v_comply_u ORDER BY created_at DESC LIMIT 1;
  IF EXTRACT(EPOCH FROM (v_sub.expires_at - now())) / 86400.0 < 89.5 THEN
    RAISE EXCEPTION 'FAIL [2]: expected ~90d comped expiry, got %', v_sub.expires_at;
  END IF;
  RAISE NOTICE 'PASS [2/5]: paid 60d & comped 90d Rp 0 passes created with exact expiry.';

  -- [3/5] Verify comped pass does NOT inflate revenue_idr or paid_invoices_count
  v_fin_post := public.get_admin_financial_summary(now() - interval '1 day', now() + interval '1 day', NULL, NULL);
  v_rev_post := (v_fin_post->'current'->>'revenue_idr')::numeric;
  v_cnt_post := (v_fin_post->'current'->>'paid_invoices_count')::integer;
  IF v_rev_post <> v_rev_pre OR v_cnt_post <> v_cnt_pre THEN
    RAISE EXCEPTION 'FAIL [3]: comped pass polluted financial KPI (rev % -> %, cnt % -> %)', v_rev_pre, v_rev_post, v_cnt_pre, v_cnt_post;
  END IF;
  RAISE NOTICE 'PASS [3/5]: ADMIN_COMPED excluded from revenue_idr & paid_invoices_count.';

  -- [4/5] Verify cs_list_customers dynamic filters & KPI counts
  v_list := public.cs_list_customers('dryrun_comply107', 'COMPLY_MONTHLY', 'ALL', 20, 0);
  IF (v_list->>'total_count')::integer <> 1 OR (v_list->'items'->0->>'tier_slug') <> 'comply_monthly' THEN
    RAISE EXCEPTION 'FAIL [4]: COMPLY_MONTHLY filter failed: %', v_list;
  END IF;

  v_list := public.cs_list_customers('dryrun_brand107', 'BRAND_SUITE_MONTHLY', 'ALL', 20, 0);
  IF (v_list->>'total_count')::integer <> 1 OR (v_list->'items'->0->>'tier_slug') <> 'brand_suite_monthly' THEN
    RAISE EXCEPTION 'FAIL [4]: BRAND_SUITE_MONTHLY filter failed: %', v_list;
  END IF;

  v_list := public.cs_list_customers('dryrun_comply107', 'FREE', 'ALL', 20, 0);
  IF (v_list->>'total_count')::integer <> 0 THEN
    RAISE EXCEPTION 'FAIL [4]: comply user leaked into FREE filter: %', v_list;
  END IF;

  v_list := public.cs_list_customers('dryrun_free107', 'FREE', 'ALL', 20, 0);
  IF (v_list->>'total_count')::integer <> 1 THEN
    RAISE EXCEPTION 'FAIL [4]: free user missing from FREE filter: %', v_list;
  END IF;

  IF (v_list->'kpis'->>'comply_subscribers')::integer < 1
     OR (v_list->'kpis'->>'brand_suite_subscribers')::integer < 1
     OR jsonb_array_length(v_list->'kpis'->'tier_breakdown') < 2 THEN
    RAISE EXCEPTION 'FAIL [4]: KPI breakdown missing new tiers: %', v_list->'kpis';
  END IF;
  RAISE NOTICE 'PASS [4/5]: cs_list_customers filters & tier_breakdown verified.';

  -- [5/5] Verify extending existing comped sub adds duration on top (90 + 14 = ~104d)
  v_res := public.admin_manual_create_and_settle_pass(v_comply_u, 'comply_monthly', 'Perpanjang 14d partner', 14, true);
  SELECT expires_at INTO v_sub FROM public.subscriptions WHERE user_id = v_comply_u ORDER BY created_at DESC LIMIT 1;
  IF EXTRACT(EPOCH FROM (v_sub.expires_at - now())) / 86400.0 < 103.5 THEN
    RAISE EXCEPTION 'FAIL [5]: expected ~104d extended expiry, got %', v_sub.expires_at;
  END IF;
  RAISE NOTICE 'PASS [5/5]: existing same-tier active pass extended accurately.';
END $$;

ROLLBACK;
