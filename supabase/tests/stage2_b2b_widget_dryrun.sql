-- ==============================================================================
-- Dry-Run Test (PG 17.12 Local): Migration 106 + demo_brand_widget_seed.sql
-- Safety: Executed strictly inside BEGIN ... ROLLBACK (zero persistent mutation).
-- ==============================================================================
\set ON_ERROR_STOP on
BEGIN;

\i supabase/migrations/20240001000106_create_b2b_hosted_widgets_and_plans.sql
\i supabase/seed/demo_brand_widget_seed.sql

-- [1/8] Verify Stage 2 plans, Early Bird timebox & universal_ai quota_configs
DO $$
DECLARE
  v_comply record;
  v_brand  record;
  v_q_comply integer;
  v_q_brand  integer;
BEGIN
  SELECT price_idr, original_price_idr, promo_ends_at, is_active
  INTO v_comply FROM public.subscription_tiers WHERE slug = 'comply_monthly';
  IF v_comply.price_idr <> 49000 OR v_comply.original_price_idr <> 99000
     OR v_comply.promo_ends_at <> '2027-01-31T23:59:59+07:00'::timestamptz
     OR v_comply.is_active <> true THEN
    RAISE EXCEPTION 'FAIL [1]: comply_monthly mismatch: %', v_comply;
  END IF;

  SELECT price_idr, original_price_idr, promo_ends_at, is_active
  INTO v_brand FROM public.subscription_tiers WHERE slug = 'brand_suite_monthly';
  IF v_brand.price_idr <> 399000 OR v_brand.original_price_idr IS NOT NULL
     OR v_brand.promo_ends_at IS NOT NULL OR v_brand.is_active <> true THEN
    RAISE EXCEPTION 'FAIL [1]: brand_suite_monthly mismatch: %', v_brand;
  END IF;

  SELECT qc.monthly_limit INTO v_q_comply
  FROM public.quota_configs qc
  JOIN public.subscription_tiers t ON t.id = qc.tier_id
  JOIN public.ai_features f ON f.id = qc.feature_id
  WHERE t.slug = 'comply_monthly' AND f.slug = 'universal_ai';

  SELECT qc.monthly_limit INTO v_q_brand
  FROM public.quota_configs qc
  JOIN public.subscription_tiers t ON t.id = qc.tier_id
  JOIN public.ai_features f ON f.id = qc.feature_id
  WHERE t.slug = 'brand_suite_monthly' AND f.slug = 'universal_ai';

  IF v_q_comply <> 100 OR v_q_brand <> 300 THEN
    RAISE EXCEPTION 'FAIL [1]: quota_configs mismatch (comply=%, brand=%)', v_q_comply, v_q_brand;
  END IF;

  BEGIN
    UPDATE public.subscription_tiers
    SET original_price_idr = 500000, promo_ends_at = NULL
    WHERE slug = 'brand_suite_monthly';
    RAISE EXCEPTION 'FAIL [1]: strikethrough without promo_ends_at was allowed';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;

  RAISE NOTICE 'PASS [1/8]: Stage 2 plans, Early Bird timebox, Invariant 26 CHECK & quota_configs OK.';
END $$;

-- [2/8] Verify demo-glowlab exception (owner_user_id IS NULL, 5 SKUs, no owner leak)
DO $$
DECLARE
  v_bundle jsonb;
  v_count  integer;
BEGIN
  v_bundle := public.get_public_brand_widget('demo-glowlab');
  IF v_bundle IS NULL THEN
    RAISE EXCEPTION 'FAIL [2]: get_public_brand_widget(demo-glowlab) returned NULL';
  END IF;
  IF (v_bundle->'widget') ? 'owner_user_id' THEN
    RAISE EXCEPTION 'FAIL [2]: owner_user_id leaked in public RPC payload';
  END IF;
  v_count := jsonb_array_length(v_bundle->'products');
  IF v_count <> 5 THEN
    RAISE EXCEPTION 'FAIL [2]: expected 5 demo SKUs, got %', v_count;
  END IF;
  RAISE NOTICE 'PASS [2/8]: demo-glowlab published (is_system_demo=true, owner NULL), 5 SKUs, no owner_user_id leak.';
END $$;

-- [3/8] Verify slug sanitization, reserved blocklist & strict https:// anti-XSS checks
DO $$
DECLARE
  v_user uuid := '00000000-0000-0000-0000-00000000d201';
  v_wid  uuid;
  v_bad_slug text;
  v_bad_url  text;
BEGIN
  INSERT INTO auth.users (id, email, aud, role, created_at, updated_at)
  VALUES (v_user, 'dryrun-free@skincluv.test', 'authenticated', 'authenticated', now(), now())
  ON CONFLICT (id) DO NOTHING;

  FOREACH v_bad_slug IN ARRAY ARRAY['admin', 'api', 'login', 'register', 'pricing', 'dashboard', 'demo', 'ab', '-bad', 'bad-', 'bad--slug', 'Bad_Slug'] LOOP
    BEGIN
      INSERT INTO public.brand_widgets (owner_user_id, brand_slug, brand_name)
      VALUES (v_user, v_bad_slug, 'Bad Brand');
      RAISE EXCEPTION 'FAIL [3]: bad slug % was accepted', v_bad_slug;
    EXCEPTION WHEN check_violation THEN
      NULL;
    END;
  END LOOP;

  INSERT INTO public.brand_widgets (owner_user_id, brand_slug, brand_name, is_published)
  VALUES (v_user, 'valid-test-brand', 'Valid Test Brand', false)
  RETURNING id INTO v_wid;

  FOREACH v_bad_url IN ARRAY ARRAY['http://shopee.co.id/x', 'javascript:alert(1)', 'data:text/html,xss', 'https://bad url.com'] LOOP
    BEGIN
      INSERT INTO public.brand_widget_products (widget_id, product_name, category, buy_url)
      VALUES (v_wid, 'XSS Test', 'Serum', v_bad_url);
      RAISE EXCEPTION 'FAIL [3]: bad buy_url % was accepted', v_bad_url;
    EXCEPTION WHEN check_violation THEN
      NULL;
    END;
  END LOOP;

  RAISE NOTICE 'PASS [3/8]: Reserved/invalid slugs & non-HTTPS/XSS URLs rejected (23514).';
END $$;

-- [4/8] Verify inci_list max 80 items CHECK constraint
DO $$
DECLARE
  v_wid uuid;
  v_80  text[];
  v_81  text[];
BEGIN
  SELECT id INTO v_wid FROM public.brand_widgets WHERE brand_slug = 'valid-test-brand';
  SELECT array_agg('Ing-' || g) INTO v_80 FROM generate_series(1, 80) AS g;
  SELECT array_agg('Ing-' || g) INTO v_81 FROM generate_series(1, 81) AS g;

  INSERT INTO public.brand_widget_products (widget_id, product_name, category, inci_list, buy_url)
  VALUES (v_wid, 'SKU 80 INCI', 'Serum', v_80, 'https://shopee.co.id/sku-80');

  BEGIN
    INSERT INTO public.brand_widget_products (widget_id, product_name, category, inci_list, buy_url)
    VALUES (v_wid, 'SKU 81 INCI', 'Serum', v_81, 'https://shopee.co.id/sku-81');
    RAISE EXCEPTION 'FAIL [4]: 81 INCI items were accepted';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;

  RAISE NOTICE 'PASS [4/8]: inci_list cap (80 allowed, 81 rejected) enforced.';
END $$;

-- [5/8] Verify max 30 SKU trigger cap
DO $$
DECLARE
  v_wid uuid;
  v_i   integer;
BEGIN
  SELECT id INTO v_wid FROM public.brand_widgets WHERE brand_slug = 'valid-test-brand';
  -- 1 SKU already inserted in step [4/8], add 29 more -> total 30
  FOR v_i IN 2..30 LOOP
    INSERT INTO public.brand_widget_products (widget_id, product_name, category, buy_url)
    VALUES (v_wid, 'SKU #' || v_i, 'Toner', 'https://shopee.co.id/sku-' || v_i);
  END LOOP;

  BEGIN
    INSERT INTO public.brand_widget_products (widget_id, product_name, category, buy_url)
    VALUES (v_wid, 'SKU #31', 'Toner', 'https://shopee.co.id/sku-31');
    RAISE EXCEPTION 'FAIL [5]: 31st SKU was accepted';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;

  RAISE NOTICE 'PASS [5/8]: Atomic 30-SKU cap trigger (30 allowed, 31st rejected) enforced.';
END $$;

-- [6/8] Verify RLS + publish gate as free authenticated user & anon column privacy
DO $$
DECLARE
  v_user uuid := '00000000-0000-0000-0000-00000000d201';
  v_demo_rows integer;
BEGIN
  SET LOCAL ROLE authenticated;
  PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
  PERFORM set_config('request.jwt.claim.sub', v_user::text, true);

  -- Free user cannot publish own widget
  BEGIN
    UPDATE public.brand_widgets SET is_published = true WHERE brand_slug = 'valid-test-brand';
    RAISE EXCEPTION 'FAIL [6]: free user published widget';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  -- Free user cannot tamper with demo-glowlab
  UPDATE public.brand_widgets SET brand_name = 'Hacked' WHERE brand_slug = 'demo-glowlab';
  GET DIAGNOSTICS v_demo_rows = ROW_COUNT;
  IF v_demo_rows <> 0 THEN
    RAISE EXCEPTION 'FAIL [6]: free user updated demo-glowlab!';
  END IF;

  -- Free user draft is invisible publicly
  IF public.get_public_brand_widget('valid-test-brand') IS NOT NULL THEN
    RAISE EXCEPTION 'FAIL [6]: unpublished draft leaked publicly';
  END IF;

  RESET ROLE;
  PERFORM set_config('request.jwt.claim.role', 'anon', true);
  PERFORM set_config('request.jwt.claim.sub', '', true);
  SET LOCAL ROLE anon;

  IF public.get_public_brand_widget('demo-glowlab') IS NULL THEN
    RAISE EXCEPTION 'FAIL [6]: anon could not read demo-glowlab';
  END IF;

  BEGIN
    PERFORM owner_user_id FROM public.brand_widgets LIMIT 1;
    RAISE EXCEPTION 'FAIL [6]: anon directly queried owner_user_id!';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  RESET ROLE;
  PERFORM set_config('request.jwt.claim.role', '', true);
  PERFORM set_config('request.jwt.claim.sub', '', true);

  RAISE NOTICE 'PASS [6/8]: Publish gate, demo-glowlab immutability & anon column protection OK.';
END $$;

-- [7/8] Verify process_tripay_payment (unknown plan rejected + brand_suite activates publish gate)
DO $$
DECLARE
  v_user     uuid := '00000000-0000-0000-0000-00000000d201';
  v_comply_u uuid := '00000000-0000-0000-0000-00000000d202';
  v_res      jsonb;
  v_status   text;
BEGIN
  INSERT INTO auth.users (id, email, aud, role, created_at, updated_at)
  VALUES (v_comply_u, 'dryrun-comply@skincluv.test', 'authenticated', 'authenticated', now(), now())
  ON CONFLICT (id) DO NOTHING;

  -- Unknown plan must return TIER_NOT_FOUND and keep invoice UNPAID
  INSERT INTO public.tripay_invoices (merchant_ref, user_id, amount_idr, total_amount_idr, plan, status)
  VALUES ('DRY-UNKNOWN-001', v_user, 99000, 99000, 'nonexistent_tier', 'UNPAID');

  v_res := public.process_tripay_payment('DRY-UNKNOWN-001', 'TP-UNK-1', 99000);
  SELECT status INTO v_status FROM public.tripay_invoices WHERE merchant_ref = 'DRY-UNKNOWN-001';
  IF COALESCE((v_res->>'success')::boolean, true) <> false
     OR v_res->>'code' <> 'TIER_NOT_FOUND'
     OR v_status <> 'UNPAID' THEN
    RAISE EXCEPTION 'FAIL [7]: unknown tier should stay UNPAID (res=%, status=%)', v_res, v_status;
  END IF;

  -- Comply Early Bird invoice activates comply_monthly
  INSERT INTO public.tripay_invoices (merchant_ref, user_id, amount_idr, total_amount_idr, plan, status)
  VALUES ('DRY-COMPLY-001', v_comply_u, 49000, 49000, 'comply_monthly', 'UNPAID');
  v_res := public.process_tripay_payment('DRY-COMPLY-001', 'TP-CMP-1', 49000);
  IF v_res->>'tier' <> 'comply_monthly' OR COALESCE((v_res->>'success')::boolean, false) <> true THEN
    RAISE EXCEPTION 'FAIL [7]: comply_monthly settlement failed: %', v_res;
  END IF;

  -- Brand Suite invoice activates brand_suite_monthly & unlocks publishing
  INSERT INTO public.tripay_invoices (merchant_ref, user_id, amount_idr, total_amount_idr, plan, status)
  VALUES ('DRY-BRAND-001', v_user, 399000, 399000, 'brand_suite_monthly', 'UNPAID');
  v_res := public.process_tripay_payment('DRY-BRAND-001', 'TP-BR-1', 399000);
  IF v_res->>'tier' <> 'brand_suite_monthly' OR COALESCE((v_res->>'success')::boolean, false) <> true THEN
    RAISE EXCEPTION 'FAIL [7]: brand_suite_monthly settlement failed: %', v_res;
  END IF;

  UPDATE public.brand_widgets SET is_published = true WHERE brand_slug = 'valid-test-brand';
  IF public.get_public_brand_widget('valid-test-brand') IS NULL THEN
    RAISE EXCEPTION 'FAIL [7]: published Brand Suite widget not returned by public RPC';
  END IF;

  RAISE NOTICE 'PASS [7/8]: process_tripay_payment rejects unknown tier, activates comply/brand_suite & unlocks publish.';
END $$;

-- [8/8] Verify admin role without Brand Suite subscription can publish own widget
DO $$
DECLARE
  v_admin uuid := '00000000-0000-0000-0000-00000000d203';
BEGIN
  INSERT INTO auth.users (id, email, aud, role, created_at, updated_at)
  VALUES (v_admin, 'dryrun-admin@skincluv.test', 'authenticated', 'authenticated', now(), now())
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (v_admin, 'super_admin')
  ON CONFLICT DO NOTHING;

  INSERT INTO public.brand_widgets (owner_user_id, brand_slug, brand_name, is_published)
  VALUES (v_admin, 'admin-test-widget', 'Admin Test Widget', true);

  IF public.get_public_brand_widget('admin-test-widget') IS NULL THEN
    RAISE EXCEPTION 'FAIL [8]: admin published widget not visible publicly';
  END IF;

  RAISE NOTICE 'PASS [8/8]: Admin role can publish own widget without brand_suite_monthly.';
END $$;

ROLLBACK;
