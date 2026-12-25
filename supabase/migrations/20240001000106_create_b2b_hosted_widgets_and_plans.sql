-- ==============================================================================
-- Migration: 20240001000106_create_b2b_hosted_widgets_and_plans.sql
-- Description (ADR 005 / Stage 2 — T2.1 & T2.4):
--   1. Adds time-boxed promo column `promo_ends_at` to `public.subscription_tiers`
--      with Invariant 26 CHECK (no permanent strikethrough pricing).
--   2. Activates Stage 2 self-serve plans:
--        - `comply_monthly`: Early Bird Rp 49.000 (original Rp 99.000, ends 2027-01-31T23:59:59+07:00)
--        - `brand_suite_monthly`: Rp 399.000 (no strikethrough, includes Hosted Widget + 30 SKU)
--      Refreshes `free` tier copy (zero Misi Glow / Scan Wajah promises) and seeds
--      `quota_configs` for `universal_ai` (100 / 300).
--   3. Creates `public.can_publish_brand_widget(uuid)`, `public.brand_widgets`, and
--      `public.brand_widget_products` with strict RLS & server-side triggers:
--        (a) `brand_slug` regex `^[a-z0-9-]{3,40}$`, no edge/double hyphens, reserved blocklist
--        (b) Strict `https://` URL validation (rejects http:, javascript:, data:)
--        (c) Max 30 SKU per widget enforced atomically via advisory-locked trigger
--        (d) Max 80 items in `inci_list` per SKU (CHECK constraint)
--        (e) Publish gate: `is_published = true` requires `brand_suite_monthly` or admin role
--        (f) Explicit `is_system_demo = true` exception (allows `owner_user_id IS NULL` for
--            `/w/demo-glowlab`; writable only by `service_role` or admin)
--   4. Creates narrow public RPC `public.get_public_brand_widget(text)` (omits `owner_user_id`).
--   5. Tightens `public.process_tripay_payment(...)` to remove silent fallback to legacy `premium`
--      and resolve target tier atomically before transitioning invoice to PAID.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. subscription_tiers: Time-boxed Promo (Invariant 26) & Stage 2 Plans
-- ------------------------------------------------------------------------------
ALTER TABLE public.subscription_tiers
  ADD COLUMN IF NOT EXISTS promo_ends_at timestamptz;

-- Ensure no legacy row violates the time-boxed promo CHECK constraint
UPDATE public.subscription_tiers
SET original_price_idr = NULL
WHERE original_price_idr IS NOT NULL
  AND (promo_ends_at IS NULL OR original_price_idr <= price_idr);

ALTER TABLE public.subscription_tiers
  DROP CONSTRAINT IF EXISTS chk_subscription_tiers_promo_timeboxed;
ALTER TABLE public.subscription_tiers
  ADD CONSTRAINT chk_subscription_tiers_promo_timeboxed
  CHECK (
    original_price_idr IS NULL
    OR (promo_ends_at IS NOT NULL AND original_price_idr > price_idr)
  );

-- Refresh free tier bullets (ADR 005 — no Misi Glow / Scan Wajah promises)
UPDATE public.subscription_tiers
SET
  original_price_idr = NULL,
  promo_ends_at = NULL,
  promo_badge = 'Gratis Tanpa Login',
  is_popular = false,
  features = '{"ai_access": false, "safe_rewrite_monthly_limit": 3, "hosted_widget": false, "max_widget_skus": 0}'::jsonb,
  features_list = ARRAY[
    'Cek Naskah Anti-AHR & BPOM: 3x / hari (Rp 0 AI)',
    'Cek Bentrok Bahan INCI & PerBPOM 25/2025: 3x / hari',
    'Tulis Ulang Aman (AI): 3x / bulan untuk akun terdaftar',
    'Demo Hosted Widget publik tersedia di /w/demo-glowlab'
  ]
WHERE slug = 'free';

-- Upsert Tier 1: Skincluv Comply (Early Bird Beta ends 2027-01-31T23:59:59+07:00)
INSERT INTO public.subscription_tiers (
  slug,
  name,
  price_idr,
  original_price_idr,
  promo_ends_at,
  promo_badge,
  is_popular,
  is_active,
  features,
  features_list
)
VALUES (
  'comply_monthly',
  'Skincluv Comply',
  49000,
  99000,
  '2027-01-31T23:59:59+07:00'::timestamptz,
  'Early Bird Beta',
  false,
  true,
  '{"ai_access": true, "safe_rewrite_monthly_limit": 100, "hosted_widget": false, "max_widget_skus": 0, "normal_price_idr": 99000}'::jsonb,
  ARRAY[
    '100x / bulan Tulis Ulang Aman (AI) untuk naskah live & deskripsi',
    'Pemeriksaan aturan Lapis 0 Anti-AHR, PerBPOM 18/2024 & 25/2025',
    'Cek bentrok bahan INCI & cache formula produk prioritas',
    '100 Kuota Universal AI / 30 hari (prabayar tanpa auto-debit)',
    'Harga normal Rp 99.000/30 hari berlaku setelah 31 Jan 2027'
  ]
)
ON CONFLICT (slug) DO UPDATE
SET
  name = EXCLUDED.name,
  price_idr = EXCLUDED.price_idr,
  original_price_idr = EXCLUDED.original_price_idr,
  promo_ends_at = EXCLUDED.promo_ends_at,
  promo_badge = EXCLUDED.promo_badge,
  is_popular = EXCLUDED.is_popular,
  is_active = EXCLUDED.is_active,
  features = EXCLUDED.features,
  features_list = EXCLUDED.features_list;

-- Upsert Tier 2: Skincluv Brand Suite (Hosted Widget /w/:brandSlug + 30 SKU)
INSERT INTO public.subscription_tiers (
  slug,
  name,
  price_idr,
  original_price_idr,
  promo_ends_at,
  promo_badge,
  is_popular,
  is_active,
  features,
  features_list
)
VALUES (
  'brand_suite_monthly',
  'Skincluv Brand Suite',
  399000,
  NULL,
  NULL,
  'Untuk Brand UMKM',
  true,
  true,
  '{"ai_access": true, "safe_rewrite_monthly_limit": 300, "hosted_widget": true, "max_widget_skus": 30}'::jsonb,
  ARRAY[
    '1 Hosted Link-in-Bio Widget publik (/w/nama-brand)',
    'Katalog hingga 30 SKU lengkap dengan QR Code PNG/SVG siap cetak',
    'Pencocokan deterministik tipe kulit, bumil/busui & sensitif (Rp 0 AI)',
    '300x / bulan Tulis Ulang Aman (AI) untuk tim konten & CS',
    '300 Kuota Universal AI / 30 hari (prabayar tanpa auto-debit)',
    'Panduan penempatan link aman marketplace (Invarian 28)'
  ]
)
ON CONFLICT (slug) DO UPDATE
SET
  name = EXCLUDED.name,
  price_idr = EXCLUDED.price_idr,
  original_price_idr = EXCLUDED.original_price_idr,
  promo_ends_at = EXCLUDED.promo_ends_at,
  promo_badge = EXCLUDED.promo_badge,
  is_popular = EXCLUDED.is_popular,
  is_active = EXCLUDED.is_active,
  features = EXCLUDED.features,
  features_list = EXCLUDED.features_list;

-- Seed universal_ai quota_configs for new plans (Invariant 1 preserved)
INSERT INTO public.quota_configs (tier_id, feature_id, monthly_limit)
SELECT
  t.id,
  f.id,
  CASE t.slug
    WHEN 'comply_monthly' THEN 100
    WHEN 'brand_suite_monthly' THEN 300
  END
FROM public.subscription_tiers t
JOIN public.ai_features f ON f.slug = 'universal_ai'
WHERE t.slug IN ('comply_monthly', 'brand_suite_monthly')
ON CONFLICT (tier_id, feature_id) DO UPDATE
SET monthly_limit = EXCLUDED.monthly_limit,
    updated_at = now();

-- ------------------------------------------------------------------------------
-- 2. Entitlement Helper: can_publish_brand_widget(p_user_id uuid)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.can_publish_brand_widget(p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT CASE
    WHEN p_user_id IS NULL THEN false
    ELSE (
      EXISTS (
        SELECT 1
        FROM public.user_roles ur
        WHERE ur.user_id = p_user_id
          AND ur.role IN ('admin', 'super_admin', 'tech_lead', 'business_lead')
      )
      OR EXISTS (
        SELECT 1
        FROM public.subscriptions s
        JOIN public.subscription_tiers t ON t.id = s.tier_id
        WHERE s.user_id = p_user_id
          AND s.status = 'active'
          AND (s.expires_at IS NULL OR s.expires_at > now())
          AND t.slug = 'brand_suite_monthly'
          AND t.is_active = true
      )
    )
  END;
$$;

REVOKE ALL ON FUNCTION public.can_publish_brand_widget(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_publish_brand_widget(uuid) TO anon, authenticated, service_role;

-- ------------------------------------------------------------------------------
-- 3. Table: public.brand_widgets
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.brand_widgets (
  id             uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id  uuid        REFERENCES auth.users(id) ON DELETE CASCADE,
  is_system_demo boolean     NOT NULL DEFAULT false,
  brand_slug     text        NOT NULL UNIQUE,
  brand_name     text        NOT NULL CHECK (length(btrim(brand_name)) BETWEEN 2 AND 80),
  logo_url       text        CHECK (
                               logo_url IS NULL
                               OR (length(logo_url) <= 500 AND logo_url ~ '^https://[^[:space:]]+$')
                             ),
  wa_cs_url      text        CHECK (
                               wa_cs_url IS NULL
                               OR (length(wa_cs_url) <= 500 AND wa_cs_url ~ '^https://[^[:space:]]+$')
                             ),
  accent_token   text        NOT NULL DEFAULT 'brand' CHECK (
                               accent_token IN ('brand', 'gold', 'info', 'purple', 'success')
                             ),
  is_published   boolean     NOT NULL DEFAULT false,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT chk_brand_widgets_owner_or_demo
    CHECK (is_system_demo = true OR owner_user_id IS NOT NULL),

  CONSTRAINT chk_brand_widgets_slug_format
    CHECK (
      brand_slug ~ '^[a-z0-9-]{3,40}$'
      AND brand_slug !~ '(^-|-$|--)'
      AND brand_slug NOT IN (
        'admin', 'api', 'login', 'register', 'pricing', 'paket', 'dashboard',
        'demo', 'auth', 'checkout', 'chatbot', 'profile', 'privacy', 'terms',
        'faq', 'contact', 'w', 'app', 'static', 'assets', 'support', 'billing',
        'refund-policy', 'medical-disclaimer', 'scan-history', 'ingredient-scan',
        'face-scan', 'missions', 'payment-success', 'privacy-center',
        'reset-password', 'forgot-password', '404'
      )
    )
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_brand_widgets_owner_single
  ON public.brand_widgets (owner_user_id)
  WHERE owner_user_id IS NOT NULL AND is_system_demo = false;

CREATE INDEX IF NOT EXISTS idx_brand_widgets_published_slug
  ON public.brand_widgets (brand_slug)
  WHERE is_published = true;

DROP TRIGGER IF EXISTS trg_brand_widgets_updated_at ON public.brand_widgets;
CREATE TRIGGER trg_brand_widgets_updated_at
  BEFORE UPDATE ON public.brand_widgets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Publish Gate + is_system_demo Protection Trigger
CREATE OR REPLACE FUNCTION public.trg_guard_brand_widget_publish()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_jwt_role              text;
  v_is_privileged_backend boolean;
BEGIN
  v_jwt_role := COALESCE(NULLIF(current_setting('request.jwt.claim.role', true), ''), '');
  v_is_privileged_backend := (v_jwt_role = 'service_role')
    OR (v_jwt_role = '' AND auth.uid() IS NULL AND session_user IN ('postgres', 'supabase_admin'));

  -- Normalize slug defensively before CHECK constraints evaluate
  NEW.brand_slug := lower(btrim(COALESCE(NEW.brand_slug, '')));

  -- Explicit exception for system demo widgets (e.g. demo-glowlab):
  -- writable ONLY by service_role / direct privileged SQL / admin.
  IF NEW.is_system_demo = true OR (TG_OP = 'UPDATE' AND OLD.is_system_demo = true) THEN
    IF NOT (v_is_privileged_backend OR public.is_admin()) THEN
      RAISE EXCEPTION 'Widget demo sistem hanya dapat dikelola oleh administrator atau service_role.'
        USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.owner_user_id IS NULL THEN
    RAISE EXCEPTION 'Widget brand wajib memiliki owner_user_id kecuali is_system_demo = true.'
      USING ERRCODE = '23514';
  END IF;

  IF NEW.is_published = true AND NOT public.can_publish_brand_widget(NEW.owner_user_id) THEN
    RAISE EXCEPTION 'Paket aktif Skincluv Brand Suite atau role admin diperlukan untuk mempublikasikan widget brand.'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_brand_widget_publish ON public.brand_widgets;
CREATE TRIGGER trg_guard_brand_widget_publish
  BEFORE INSERT OR UPDATE ON public.brand_widgets
  FOR EACH ROW EXECUTE FUNCTION public.trg_guard_brand_widget_publish();

-- RLS: public.brand_widgets
ALTER TABLE public.brand_widgets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "brand_widgets_public_select" ON public.brand_widgets;
CREATE POLICY "brand_widgets_public_select"
  ON public.brand_widgets FOR SELECT
  TO anon, authenticated
  USING (
    is_published = true
    AND (is_system_demo = true OR public.can_publish_brand_widget(owner_user_id))
  );

DROP POLICY IF EXISTS "brand_widgets_owner_select" ON public.brand_widgets;
CREATE POLICY "brand_widgets_owner_select"
  ON public.brand_widgets FOR SELECT
  TO authenticated
  USING (owner_user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "brand_widgets_owner_insert" ON public.brand_widgets;
CREATE POLICY "brand_widgets_owner_insert"
  ON public.brand_widgets FOR INSERT
  TO authenticated
  WITH CHECK (
    (
      is_system_demo = false
      AND owner_user_id = auth.uid()
      AND (is_published = false OR public.can_publish_brand_widget(auth.uid()))
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "brand_widgets_owner_update" ON public.brand_widgets;
CREATE POLICY "brand_widgets_owner_update"
  ON public.brand_widgets FOR UPDATE
  TO authenticated
  USING (
    (is_system_demo = false AND owner_user_id = auth.uid())
    OR public.is_admin()
  )
  WITH CHECK (
    (
      is_system_demo = false
      AND owner_user_id = auth.uid()
      AND (is_published = false OR public.can_publish_brand_widget(auth.uid()))
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "brand_widgets_owner_delete" ON public.brand_widgets;
CREATE POLICY "brand_widgets_owner_delete"
  ON public.brand_widgets FOR DELETE
  TO authenticated
  USING (
    (is_system_demo = false AND owner_user_id = auth.uid())
    OR public.is_admin()
  );

REVOKE ALL ON TABLE public.brand_widgets FROM PUBLIC, anon, authenticated;
-- Column-level grant keeps owner_user_id hidden from anon direct REST reads
GRANT SELECT (
  id, is_system_demo, brand_slug, brand_name, logo_url, wa_cs_url,
  accent_token, is_published, created_at, updated_at
) ON TABLE public.brand_widgets TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.brand_widgets TO authenticated;
GRANT ALL ON TABLE public.brand_widgets TO service_role;

-- ------------------------------------------------------------------------------
-- 4. Table: public.brand_widget_products (max 30 SKU, max 80 INCI items)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.brand_widget_products (
  id           uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  widget_id    uuid        NOT NULL REFERENCES public.brand_widgets(id) ON DELETE CASCADE,
  product_name text        NOT NULL CHECK (length(btrim(product_name)) BETWEEN 2 AND 120),
  bpom_nie     text        CHECK (
                             bpom_nie IS NULL
                             OR (length(btrim(bpom_nie)) BETWEEN 4 AND 40)
                           ),
  category     text        NOT NULL CHECK (length(btrim(category)) BETWEEN 2 AND 60),
  inci_list    text[]      NOT NULL DEFAULT '{}' CHECK (cardinality(inci_list) <= 80),
  skin_types   text[]      NOT NULL DEFAULT '{}' CHECK (cardinality(skin_types) <= 10),
  buy_url      text        NOT NULL CHECK (
                             length(buy_url) <= 500
                             AND buy_url ~ '^https://[^[:space:]]+$'
                           ),
  price_idr    integer     NOT NULL DEFAULT 0 CHECK (price_idr >= 0),
  is_active    boolean     NOT NULL DEFAULT true,
  sort_order   integer     NOT NULL DEFAULT 0,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_brand_widget_products_widget_active
  ON public.brand_widget_products (widget_id, sort_order, created_at)
  WHERE is_active = true;

DROP TRIGGER IF EXISTS trg_brand_widget_products_updated_at ON public.brand_widget_products;
CREATE TRIGGER trg_brand_widget_products_updated_at
  BEFORE UPDATE ON public.brand_widget_products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Atomic 30-SKU cap per widget (advisory lock prevents concurrent insert race)
CREATE OR REPLACE FUNCTION public.trg_enforce_brand_widget_sku_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_existing_count integer;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended('brand_widget_sku:' || NEW.widget_id::text, 0));

  SELECT count(*)::integer INTO v_existing_count
  FROM public.brand_widget_products
  WHERE widget_id = NEW.widget_id
    AND (TG_OP = 'INSERT' OR id <> NEW.id);

  IF v_existing_count >= 30 THEN
    RAISE EXCEPTION 'Maksimal 30 SKU per widget brand telah tercapai.'
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_brand_widget_sku_limit ON public.brand_widget_products;
CREATE TRIGGER trg_enforce_brand_widget_sku_limit
  BEFORE INSERT OR UPDATE OF widget_id ON public.brand_widget_products
  FOR EACH ROW EXECUTE FUNCTION public.trg_enforce_brand_widget_sku_limit();

-- RLS: public.brand_widget_products
ALTER TABLE public.brand_widget_products ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "brand_widget_products_public_select" ON public.brand_widget_products;
CREATE POLICY "brand_widget_products_public_select"
  ON public.brand_widget_products FOR SELECT
  TO anon, authenticated
  USING (
    is_active = true
    AND EXISTS (
      SELECT 1
      FROM public.brand_widgets w
      WHERE w.id = widget_id
        AND w.is_published = true
        AND (w.is_system_demo = true OR public.can_publish_brand_widget(w.owner_user_id))
    )
  );

DROP POLICY IF EXISTS "brand_widget_products_owner_select" ON public.brand_widget_products;
CREATE POLICY "brand_widget_products_owner_select"
  ON public.brand_widget_products FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.brand_widgets w
      WHERE w.id = widget_id
        AND (w.owner_user_id = auth.uid() OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "brand_widget_products_owner_insert" ON public.brand_widget_products;
CREATE POLICY "brand_widget_products_owner_insert"
  ON public.brand_widget_products FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.brand_widgets w
      WHERE w.id = widget_id
        AND ((w.is_system_demo = false AND w.owner_user_id = auth.uid()) OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "brand_widget_products_owner_update" ON public.brand_widget_products;
CREATE POLICY "brand_widget_products_owner_update"
  ON public.brand_widget_products FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.brand_widgets w
      WHERE w.id = widget_id
        AND ((w.is_system_demo = false AND w.owner_user_id = auth.uid()) OR public.is_admin())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.brand_widgets w
      WHERE w.id = widget_id
        AND ((w.is_system_demo = false AND w.owner_user_id = auth.uid()) OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "brand_widget_products_owner_delete" ON public.brand_widget_products;
CREATE POLICY "brand_widget_products_owner_delete"
  ON public.brand_widget_products FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.brand_widgets w
      WHERE w.id = widget_id
        AND ((w.is_system_demo = false AND w.owner_user_id = auth.uid()) OR public.is_admin())
    )
  );

REVOKE ALL ON TABLE public.brand_widget_products FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.brand_widget_products TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.brand_widget_products TO authenticated;
GRANT ALL ON TABLE public.brand_widget_products TO service_role;

-- ------------------------------------------------------------------------------
-- 5. Narrow Public RPC: get_public_brand_widget(p_brand_slug text)
--    Explicitly excludes owner_user_id and allows is_system_demo = true.
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_public_brand_widget(p_brand_slug text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_slug     text;
  v_widget   record;
  v_products jsonb;
BEGIN
  v_slug := lower(btrim(COALESCE(p_brand_slug, '')));
  IF v_slug = '' OR v_slug !~ '^[a-z0-9-]{3,40}$' THEN
    RETURN NULL;
  END IF;

  SELECT
    w.id,
    w.brand_slug,
    w.brand_name,
    w.logo_url,
    w.wa_cs_url,
    w.accent_token,
    w.is_system_demo,
    w.is_published,
    w.updated_at
  INTO v_widget
  FROM public.brand_widgets w
  WHERE w.brand_slug = v_slug
    AND w.is_published = true
    AND (w.is_system_demo = true OR public.can_publish_brand_widget(w.owner_user_id))
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', p.id,
        'product_name', p.product_name,
        'bpom_nie', p.bpom_nie,
        'category', p.category,
        'inci_list', p.inci_list,
        'skin_types', p.skin_types,
        'buy_url', p.buy_url,
        'price_idr', p.price_idr,
        'sort_order', p.sort_order
      )
      ORDER BY p.sort_order ASC, p.created_at ASC
    ),
    '[]'::jsonb
  )
  INTO v_products
  FROM public.brand_widget_products p
  WHERE p.widget_id = v_widget.id
    AND p.is_active = true;

  RETURN jsonb_build_object(
    'widget', jsonb_build_object(
      'id', v_widget.id,
      'brand_slug', v_widget.brand_slug,
      'brand_name', v_widget.brand_name,
      'logo_url', v_widget.logo_url,
      'wa_cs_url', v_widget.wa_cs_url,
      'accent_token', v_widget.accent_token,
      'is_system_demo', v_widget.is_system_demo,
      'updated_at', v_widget.updated_at
    ),
    'products', v_products
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_public_brand_widget(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_brand_widget(text) TO anon, authenticated, service_role;

-- ------------------------------------------------------------------------------
-- 6. Tighten process_tripay_payment: resolve tier before PAID, drop silent 'premium' fallback
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.process_tripay_payment(
  p_merchant_ref     text,
  p_tripay_reference text,
  p_amount_received  integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_invoice            record;
  v_user_id            uuid;
  v_expected_amount    integer;
  v_normalized_plan    text;
  v_target_tier        record;
  v_existing_sub       record;
  v_current_tier_price integer := 0;
  v_subscription_id    uuid;
  v_current_rate       numeric;
  v_new_rate           numeric;
  v_remaining_days     numeric;
  v_remaining_value    numeric;
  v_total_days         numeric;
  v_new_expiry         timestamptz;
BEGIN
  SELECT id, user_id, amount_idr, total_amount_idr, plan, status, reference
  INTO v_invoice
  FROM public.tripay_invoices
  WHERE merchant_ref = p_merchant_ref;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'INVOICE_NOT_FOUND',
      'message', 'Invoice tidak ditemukan'
    );
  END IF;

  v_user_id := v_invoice.user_id;

  PERFORM pg_advisory_xact_lock(hashtextextended(COALESCE(v_user_id::text, p_merchant_ref), 0));

  SELECT id, user_id, amount_idr, total_amount_idr, plan, status, reference
  INTO v_invoice
  FROM public.tripay_invoices
  WHERE merchant_ref = p_merchant_ref
  FOR UPDATE;

  IF v_invoice.status = 'PAID' THEN
    RETURN jsonb_build_object(
      'success', true,
      'code', 'ALREADY_PAID',
      'message', 'Invoice sudah pernah diproses sebelumnya',
      'merchant_ref', p_merchant_ref
    );
  END IF;

  IF v_invoice.status <> 'UNPAID' THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'INVALID_INVOICE_STATUS',
      'message', 'Invoice tidak dalam status UNPAID (status saat ini: ' || COALESCE(v_invoice.status, 'UNKNOWN') || ')'
    );
  END IF;

  v_expected_amount := COALESCE(v_invoice.total_amount_idr, v_invoice.amount_idr);
  IF p_amount_received < v_expected_amount THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'AMOUNT_MISMATCH',
      'message', 'Nominal yang diterima (' || p_amount_received || ') kurang dari tagihan (' || v_expected_amount || ')'
    );
  END IF;

  -- Resolve target subscription tier strictly BEFORE transitioning invoice to PAID
  -- (no silent fallback to legacy 'premium').
  v_normalized_plan := lower(btrim(COALESCE(v_invoice.plan, '')));
  IF v_normalized_plan = 'comply' THEN
    v_normalized_plan := 'comply_monthly';
  ELSIF v_normalized_plan IN ('brand_suite', 'brandsuite', 'brand-suite') THEN
    v_normalized_plan := 'brand_suite_monthly';
  ELSIF v_normalized_plan = 'pro' THEN
    v_normalized_plan := 'premium';
  END IF;

  SELECT id, slug, name, price_idr
  INTO v_target_tier
  FROM public.subscription_tiers
  WHERE lower(slug) = v_normalized_plan
     OR lower(name) = lower(btrim(COALESCE(v_invoice.plan, '')))
  LIMIT 1;

  -- Only reject missing tier if user still exists (Dual-Track Deletion Invariant 20)
  IF v_user_id IS NOT NULL AND v_target_tier IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'TIER_NOT_FOUND',
      'message', 'Subscription tier target tidak ditemukan untuk paket: ' || COALESCE(v_invoice.plan, '-')
    );
  END IF;

  UPDATE public.tripay_invoices
  SET status = 'PAID',
      reference = COALESCE(p_tripay_reference, reference),
      paid_at = now(),
      updated_at = now()
  WHERE id = v_invoice.id
    AND status = 'UNPAID';

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'CONCURRENT_STATE_CHANGE',
      'message', 'Status invoice berubah saat diproses'
    );
  END IF;

  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object(
      'success', true,
      'code', 'PAID_USER_DELETED',
      'merchant_ref', p_merchant_ref,
      'message', 'Invoice ditandai PAID; akun pengguna telah dihapus sehingga langganan tidak dibuat'
    );
  END IF;

  SELECT s.id, s.tier_id, s.expires_at, s.started_at
  INTO v_existing_sub
  FROM public.subscriptions s
  WHERE s.user_id = v_user_id
  ORDER BY s.created_at DESC
  LIMIT 1
  FOR UPDATE;

  IF v_existing_sub.tier_id IS NOT NULL THEN
    SELECT COALESCE(price_idr, 0) INTO v_current_tier_price
    FROM public.subscription_tiers
    WHERE id = v_existing_sub.tier_id;
  END IF;

  v_new_rate := COALESCE(v_target_tier.price_idr, 0)::numeric / 30.0;
  v_current_rate := COALESCE(v_current_tier_price, 0)::numeric / 30.0;

  IF v_existing_sub.id IS NOT NULL AND v_existing_sub.expires_at IS NOT NULL AND v_existing_sub.expires_at > now() THEN
    v_remaining_days := EXTRACT(EPOCH FROM (v_existing_sub.expires_at - now())) / 86400.0;
  ELSE
    v_remaining_days := 0.0;
  END IF;

  v_remaining_value := v_remaining_days * v_current_rate;

  IF v_new_rate > 0 THEN
    v_total_days := (v_remaining_value + (30.0 * v_new_rate)) / v_new_rate;
  ELSE
    v_total_days := 30.0 + v_remaining_days;
  END IF;

  IF v_total_days > 180.0 THEN
    v_total_days := 180.0;
  END IF;

  v_new_expiry := now() + (v_total_days || ' days')::interval;

  IF v_existing_sub.id IS NOT NULL THEN
    UPDATE public.subscriptions
    SET tier_id = v_target_tier.id,
        status = 'active',
        started_at = LEAST(now(), COALESCE(started_at, now())),
        expires_at = v_new_expiry,
        quota_reset_at = v_new_expiry,
        payment_ref = p_merchant_ref
    WHERE id = v_existing_sub.id;

    v_subscription_id := v_existing_sub.id;
  ELSE
    INSERT INTO public.subscriptions (
      user_id, tier_id, status, started_at, expires_at, quota_reset_at, payment_ref
    )
    VALUES (
      v_user_id, v_target_tier.id, 'active', now(), v_new_expiry, v_new_expiry, p_merchant_ref
    )
    RETURNING id INTO v_subscription_id;
  END IF;

  DELETE FROM public.quota_usage
  WHERE subscription_id = v_subscription_id;

  RETURN jsonb_build_object(
    'success', true,
    'code', 'PAYMENT_PROCESSED',
    'merchant_ref', p_merchant_ref,
    'tier', v_target_tier.slug,
    'total_days', ROUND(v_total_days, 1),
    'new_expires_at', v_new_expiry,
    'message', 'Pembayaran berhasil diproses dan kuota paket aktif segar'
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.process_tripay_payment(text, text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.process_tripay_payment(text, text, integer) TO service_role;
