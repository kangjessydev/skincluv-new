-- ==============================================================================
-- Migration: 20240001000109_public_widget_bundled_clinical_rules.sql
-- Description (Post-QA Production Fix — P0):
--   Extends public.get_public_brand_widget(p_brand_slug text) (STABLE SECURITY
--   DEFINER) so it returns the minimal public subset of deterministic clinical
--   rules (`interactions`, `condition_rules`, `ingredients`) inside the single
--   widget JSON payload alongside `widget` and `products`.
--   - Eliminates 3 separate HTTP 401 (42501 permission denied) requests for
--     `anon` visitors on `/w/:brandSlug`.
--   - Keeps `ingredient_interactions`, `clinical_condition_rules`, and
--     `skincare_ingredients` locked against direct `anon` table scraping via
--     PostgREST.
--   - Field names match `src/utils/brandWidgetEngine.ts` & `src/lib/brandWidgetApi.ts`
--     1:1 (AGENTS.md §5.1).
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.get_public_brand_widget(p_brand_slug text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_slug            text;
  v_widget          record;
  v_products        jsonb;
  v_interactions    jsonb;
  v_condition_rules jsonb;
  v_ingredients     jsonb;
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

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'ingredient_a', sub.ingredient_a,
        'ingredient_b', sub.ingredient_b,
        'severity', sub.severity,
        'risk_title', sub.risk_title,
        'clinical_action', sub.clinical_action,
        'bpom_warning', sub.bpom_warning
      )
    ),
    '[]'::jsonb
  )
  INTO v_interactions
  FROM (
    SELECT
      ii.ingredient_a,
      ii.ingredient_b,
      ii.severity,
      ii.risk_title,
      ii.clinical_action,
      ii.bpom_warning
    FROM public.ingredient_interactions ii
    WHERE ii.is_verified = true
    ORDER BY ii.severity ASC, ii.ingredient_a ASC, ii.ingredient_b ASC
    LIMIT 200
  ) sub;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'condition_flag', sub.condition_flag,
        'ingredient_category', sub.ingredient_category,
        'severity', sub.severity,
        'risk_title', sub.risk_title,
        'clinical_rationale', sub.clinical_rationale,
        'safe_alternative', sub.safe_alternative
      )
    ),
    '[]'::jsonb
  )
  INTO v_condition_rules
  FROM (
    SELECT
      ccr.condition_flag,
      ccr.ingredient_category,
      ccr.severity,
      ccr.risk_title,
      ccr.clinical_rationale,
      ccr.safe_alternative
    FROM public.clinical_condition_rules ccr
    WHERE ccr.is_active = true
    ORDER BY ccr.condition_flag ASC, ccr.ingredient_category ASC
    LIMIT 150
  ) sub;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'canonical_name', sub.canonical_name,
        'aliases', sub.aliases,
        'category', sub.category,
        'pregnancy_safe', sub.pregnancy_safe,
        'photosensitizing', sub.photosensitizing,
        'usage_time', sub.usage_time
      )
    ),
    '[]'::jsonb
  )
  INTO v_ingredients
  FROM (
    SELECT
      si.canonical_name,
      si.aliases,
      si.category,
      si.pregnancy_safe,
      si.photosensitizing,
      si.usage_time
    FROM public.skincare_ingredients si
    WHERE si.pregnancy_safe = false
       OR si.photosensitizing = true
       OR si.usage_time = 'pm'
    ORDER BY si.canonical_name ASC
    LIMIT 200
  ) sub;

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
    'products', v_products,
    'interactions', v_interactions,
    'condition_rules', v_condition_rules,
    'ingredients', v_ingredients
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_public_brand_widget(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_brand_widget(text) TO anon, authenticated, service_role;
