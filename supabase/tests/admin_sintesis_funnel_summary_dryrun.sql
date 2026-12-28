-- ==============================================================================
-- Dry-Run Test (PG 17.12 Local): Migration 111 (Admin Sintesis Funnel Summary)
-- Safety: Executed strictly inside BEGIN ... ROLLBACK (zero persistent mutation).
-- ==============================================================================
\set ON_ERROR_STOP on
BEGIN;

\i supabase/migrations/20240001000111_admin_sintesis_funnel_summary.sql

DO $$
DECLARE
  v_super     uuid := '00000000-0000-0000-0000-00000000e111';
  v_support   uuid := '00000000-0000-0000-0000-00000000e112';
  v_tech      uuid := '00000000-0000-0000-0000-00000000e113';
  v_regular   uuid := '00000000-0000-0000-0000-00000000e114';
  v_comply_u  uuid := '00000000-0000-0000-0000-00000000e115';
  v_brand_u   uuid := '00000000-0000-0000-0000-00000000e116';
  v_partner_u uuid := '00000000-0000-0000-0000-00000000e117';
  v_widget_id uuid := '00000000-0000-0000-0000-00000000e199';

  v_comply_tier uuid;
  v_brand_tier  uuid;
  v_wib_month   text := to_char((now() AT TIME ZONE 'Asia/Jakarta')::date, 'YYYY-MM');

  v_super_res   jsonb;
  v_support_res jsonb;
  v_tech_res    jsonb;
  v_rejected    boolean := false;
BEGIN
  -- Seed test users & roles
  INSERT INTO auth.users (id, email, aud, role, created_at, updated_at) VALUES
    (v_super, 'dryrun-super111@skincluv.test', 'authenticated', 'authenticated', now(), now()),
    (v_support, 'dryrun-support111@skincluv.test', 'authenticated', 'authenticated', now(), now()),
    (v_tech, 'dryrun-tech111@skincluv.test', 'authenticated', 'authenticated', now(), now()),
    (v_regular, 'dryrun-regular111@skincluv.test', 'authenticated', 'authenticated', now(), now()),
    (v_comply_u, 'dryrun-comply111@skincluv.test', 'authenticated', 'authenticated', now(), now()),
    (v_brand_u, 'dryrun-brand111@skincluv.test', 'authenticated', 'authenticated', now(), now()),
    (v_partner_u, 'dryrun-partner111@skincluv.test', 'authenticated', 'authenticated', now(), now())
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.profiles (id, full_name, username) VALUES
    (v_super, 'DryRun Super 111', 'dryrun_super111'),
    (v_support, 'DryRun Support 111', 'dryrun_support111'),
    (v_tech, 'DryRun Tech 111', 'dryrun_tech111'),
    (v_regular, 'DryRun Regular 111', 'dryrun_regular111'),
    (v_comply_u, 'Pelanggan Comply 111', 'dryrun_comply111'),
    (v_brand_u, 'Brand Owner 111', 'dryrun_brand111'),
    (v_partner_u, 'Founding Partner 111', 'dryrun_partner111')
  ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, username = EXCLUDED.username;

  INSERT INTO public.user_roles (user_id, role) VALUES
    (v_super, 'super_admin'),
    (v_support, 'support_agent'),
    (v_tech, 'tech_lead')
  ON CONFLICT DO NOTHING;

  SELECT id INTO v_comply_tier FROM public.subscription_tiers WHERE slug = 'comply_monthly';
  SELECT id INTO v_brand_tier  FROM public.subscription_tiers WHERE slug = 'brand_suite_monthly';

  -- Clean slate inside transaction for deterministic counts
  DELETE FROM public.public_tool_usage;
  DELETE FROM public.contact_messages;
  DELETE FROM public.tripay_invoices;
  DELETE FROM public.subscriptions;
  DELETE FROM public.brand_widget_products WHERE widget_id IN (SELECT id FROM public.brand_widgets WHERE is_system_demo = false);
  DELETE FROM public.brand_widgets WHERE is_system_demo = false;

  -- Seed PLG usage today + monthly safe rewrites
  INSERT INTO public.public_tool_usage (client_hash, tool_type, usage_count, created_at, updated_at) VALUES
    ('dryrun-anon-a', 'script_check', 3, now(), now()),
    ('dryrun-anon-b', 'script_check', 2, now(), now()),
    ('dryrun-anon-a', 'inci_check', 3, now(), now()),
    ('dryrun-anon-old', 'script_check', 3, now() - interval '2 days', now() - interval '2 days'),
    ('user:' || v_comply_u::text || ':' || v_wib_month, 'safe_rewrite', 7, now(), now()),
    ('user:' || v_comply_u::text || ':2020-01', 'safe_rewrite', 99, now() - interval '60 days', now() - interval '60 days');

  -- Seed PAID, ADMIN_COMPED, and UNPAID invoices
  INSERT INTO public.tripay_invoices (
    user_id, merchant_ref, reference, amount_idr, total_amount_idr, plan, status, settlement_type, paid_at, created_at
  ) VALUES
    (v_comply_u, 'DRY111-PAID-1', 'TREF111-1', 49000, 49000, 'comply_monthly', 'PAID', 'GATEWAY_WEBHOOK', now(), now()),
    (v_brand_u, 'DRY111-PAID-2', 'TREF111-2', 399000, 399000, 'brand_suite_monthly', 'PAID', 'ADMIN_MANUAL', now(), now()),
    (v_partner_u, 'COMPED-DRY111-3', 'COMPED-DRY111-3', 0, 0, 'brand_suite_monthly', 'PAID', 'ADMIN_COMPED', now(), now()),
    (v_regular, 'DRY111-UNPAID-1', 'TREF111-4', 49000, 49000, 'comply_monthly', 'UNPAID', 'GATEWAY_WEBHOOK', NULL, now());

  -- Seed active subscriptions (1 comply expiring in 3d, 1 brand_suite paid 25d, 1 brand_suite comped 60d)
  INSERT INTO public.subscriptions (user_id, tier_id, status, started_at, expires_at, quota_reset_at, payment_ref) VALUES
    (v_comply_u, v_comply_tier, 'active', now(), now() + interval '3 days', now() + interval '3 days', 'DRY111-PAID-1'),
    (v_brand_u, v_brand_tier, 'active', now(), now() + interval '25 days', now() + interval '25 days', 'DRY111-PAID-2'),
    (v_partner_u, v_brand_tier, 'active', now(), now() + interval '60 days', now() + interval '60 days', 'COMPED-DRY111-3');

  -- Seed 1 real published brand widget with 2 active SKUs + 1 inactive SKU
  INSERT INTO public.brand_widgets (id, owner_user_id, is_system_demo, brand_slug, brand_name, is_published)
  VALUES (v_widget_id, v_brand_u, false, 'dryrun-brand-111', 'DryRun Brand 111', true);

  INSERT INTO public.brand_widget_products (widget_id, product_name, category, inci_list, skin_types, buy_url, price_idr, is_active) VALUES
    (v_widget_id, 'DryRun Serum A', 'Serum', ARRAY['Niacinamide'], ARRAY['oily'], 'https://example.com/a', 99000, true),
    (v_widget_id, 'DryRun Toner B', 'Toner', ARRAY['Panthenol'], ARRAY['dry'], 'https://example.com/b', 89000, true),
    (v_widget_id, 'DryRun Draft C', 'Cream', ARRAY['Glycerin'], ARRAY['normal'], 'https://example.com/c', 79000, false);

  -- Seed 2 open CS messages + 1 resolved
  INSERT INTO public.contact_messages (name, email, category, message, status) VALUES
    ('Sari', 'sari@example.com', 'transaksi', 'Mohon bantu cek tagihan saya.', 'open'),
    ('Budi', 'budi@example.com', 'kuota', 'Tanya kuota tulis ulang aman.', 'open'),
    ('Dina', 'dina@example.com', 'lainnya', 'Sudah terbantu terima kasih.', 'resolved');

  -- Make comply_monthly promo expire in 4 days to verify expiring_promos_7d
  UPDATE public.subscription_tiers
  SET original_price_idr = 99000,
      promo_ends_at = now() + interval '4 days'
  WHERE slug = 'comply_monthly';

  -- [1/5] Non-admin regular authenticated user MUST be rejected (SQLSTATE 42501)
  PERFORM set_config('request.jwt.claim.sub', v_regular::text, true);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
  BEGIN
    PERFORM public.admin_get_sintesis_funnel_summary();
    RAISE EXCEPTION 'FAIL [1]: regular non-admin user was NOT rejected';
  EXCEPTION WHEN insufficient_privilege THEN
    v_rejected := true;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'FAIL [1]: expected insufficient_privilege for non-admin';
  END IF;
  RAISE NOTICE 'PASS [1/5]: non-admin authenticated user strictly rejected (42501).';

  -- [2/5] Verify privilege grants (anon & PUBLIC revoked, authenticated granted)
  IF has_function_privilege('anon', 'public.admin_get_sintesis_funnel_summary()', 'EXECUTE') THEN
    RAISE EXCEPTION 'FAIL [2]: anon unexpectedly has EXECUTE privilege';
  END IF;
  IF NOT has_function_privilege('authenticated', 'public.admin_get_sintesis_funnel_summary()', 'EXECUTE') THEN
    RAISE EXCEPTION 'FAIL [2]: authenticated missing EXECUTE privilege';
  END IF;
  RAISE NOTICE 'PASS [2/5]: EXECUTE grants verified (anon revoked, authenticated granted).';

  -- [3/5] Verify super_admin receives exact Sintesis aggregates & net revenue (excluding ADMIN_COMPED)
  PERFORM set_config('request.jwt.claim.sub', v_super::text, true);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
  v_super_res := public.admin_get_sintesis_funnel_summary();

  IF (v_super_res->'plg_today'->>'script_checks')::integer <> 5
     OR (v_super_res->'plg_today'->>'inci_checks')::integer <> 3
     OR (v_super_res->'plg_today'->>'anon_quota_hits_today')::integer <> 2
     OR (v_super_res->'plg_today'->>'safe_rewrites_month')::integer <> 7 THEN
    RAISE EXCEPTION 'FAIL [3]: plg_today mismatch: %', v_super_res->'plg_today';
  END IF;

  IF (v_super_res->'subscribers'->>'comply_active')::integer <> 1
     OR (v_super_res->'subscribers'->>'brand_suite_active')::integer <> 2
     OR (v_super_res->'subscribers'->>'founding_partner_active')::integer <> 1
     OR (v_super_res->'subscribers'->>'expiring_7d_count')::integer <> 1 THEN
    RAISE EXCEPTION 'FAIL [3]: subscribers mismatch: %', v_super_res->'subscribers';
  END IF;

  IF (v_super_res->'widgets'->>'published_count')::integer <> 1
     OR (v_super_res->'widgets'->>'total_skus')::integer <> 2 THEN
    RAISE EXCEPTION 'FAIL [3]: widgets mismatch: %', v_super_res->'widgets';
  END IF;

  IF (v_super_res->>'revenue_month_idr')::bigint <> 448000
     OR (v_super_res->>'paid_invoices_month_count')::integer <> 2 THEN
    RAISE EXCEPTION 'FAIL [3]: revenue_month_idr mismatch (expected 448000 / 2): %', v_super_res;
  END IF;

  IF (v_super_res->'action_queue'->>'open_cs_messages')::integer <> 2
     OR (v_super_res->'action_queue'->>'unpaid_invoices_7d_count')::integer <> 1
     OR jsonb_array_length(v_super_res->'action_queue'->'recent_unpaid_invoices') <> 1
     OR jsonb_array_length(v_super_res->'action_queue'->'expiring_promos_7d') <> 1 THEN
    RAISE EXCEPTION 'FAIL [3]: action_queue mismatch: %', v_super_res->'action_queue';
  END IF;
  RAISE NOTICE 'PASS [3/5]: super_admin received exact PLG, subscribers, widgets, queue & net revenue (Rp 448.000).';

  -- [4/5] Verify support_agent isolation (Invariant 16: NO revenue, NO unpaid invoices; HAS open_cs_messages)
  PERFORM set_config('request.jwt.claim.sub', v_support::text, true);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
  v_support_res := public.admin_get_sintesis_funnel_summary();

  IF (v_support_res->>'revenue_month_idr') IS NOT NULL
     OR (v_support_res->>'paid_invoices_month_count') IS NOT NULL
     OR (v_support_res->'action_queue'->>'unpaid_invoices_7d_count') IS NOT NULL
     OR jsonb_array_length(v_support_res->'action_queue'->'recent_unpaid_invoices') <> 0 THEN
    RAISE EXCEPTION 'FAIL [4]: support_agent leaked financial data: %', v_support_res;
  END IF;

  IF (v_support_res->'action_queue'->>'open_cs_messages')::integer <> 2
     OR (v_support_res->'plg_today'->>'script_checks')::integer <> 5 THEN
    RAISE EXCEPTION 'FAIL [4]: support_agent missing allowed non-financial metrics: %', v_support_res;
  END IF;
  RAISE NOTICE 'PASS [4/5]: support_agent strictly isolated from revenue & invoices (Invariant 16).';

  -- [5/5] Verify tech_lead isolation (NO revenue, NO unpaid invoices, NO open_cs_messages)
  PERFORM set_config('request.jwt.claim.sub', v_tech::text, true);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
  v_tech_res := public.admin_get_sintesis_funnel_summary();

  IF (v_tech_res->>'revenue_month_idr') IS NOT NULL
     OR (v_tech_res->'action_queue'->>'unpaid_invoices_7d_count') IS NOT NULL
     OR (v_tech_res->'action_queue'->>'open_cs_messages') IS NOT NULL
     OR (v_tech_res->'widgets'->>'published_count')::integer <> 1 THEN
    RAISE EXCEPTION 'FAIL [5]: tech_lead isolation mismatch: %', v_tech_res;
  END IF;
  RAISE NOTICE 'PASS [5/5]: tech_lead strictly isolated from business & CRM queues.';
END $$;

ROLLBACK;
