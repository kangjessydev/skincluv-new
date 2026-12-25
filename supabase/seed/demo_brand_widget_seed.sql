-- ==============================================================================
-- Seed: supabase/seed/demo_brand_widget_seed.sql
-- Purpose: Idempotent system demo Hosted Widget `/w/demo-glowlab` with 5 sample
--          BPOM-formatted skincare SKUs (ADR 005 Stage 2 — T2.2).
-- Note: Uses `is_system_demo = true` with `owner_user_id = NULL` so anyone can
--       preview `/w/demo-glowlab` without a paid brand subscription; writable
--       only via service_role / privileged SQL / admin.
-- ==============================================================================

INSERT INTO public.brand_widgets (
  owner_user_id,
  is_system_demo,
  brand_slug,
  brand_name,
  logo_url,
  wa_cs_url,
  accent_token,
  is_published
)
VALUES (
  NULL,
  true,
  'demo-glowlab',
  'GlowLab Nusantara (Demo)',
  NULL,
  'https://wa.me/6281200000000',
  'brand',
  true
)
ON CONFLICT (brand_slug) DO UPDATE
SET
  is_system_demo = true,
  brand_name = EXCLUDED.brand_name,
  wa_cs_url = EXCLUDED.wa_cs_url,
  accent_token = EXCLUDED.accent_token,
  is_published = true,
  updated_at = now();

-- Replace demo SKUs cleanly so re-running seed never duplicates rows or hits 30-SKU cap
DELETE FROM public.brand_widget_products
WHERE widget_id = (SELECT id FROM public.brand_widgets WHERE brand_slug = 'demo-glowlab');

INSERT INTO public.brand_widget_products (
  widget_id,
  product_name,
  bpom_nie,
  category,
  inci_list,
  skin_types,
  buy_url,
  price_idr,
  is_active,
  sort_order
)
SELECT
  w.id,
  s.product_name,
  s.bpom_nie,
  s.category,
  s.inci_list,
  s.skin_types,
  s.buy_url,
  s.price_idr,
  true,
  s.sort_order
FROM public.brand_widgets w
CROSS JOIN (
  VALUES
    (
      'CalmAmino Gel Cleanser 100ml',
      'NA18251200001',
      'Cleanser',
      ARRAY['Aqua', 'Glycerin', 'Sodium Cocoyl Glycinate', 'Panthenol', 'Allantoin', 'Centella Asiatica Extract'],
      ARRAY['normal', 'oily', 'dry', 'combination', 'sensitive'],
      'https://shopee.co.id/glowlab-nusantara-demo',
      69000,
      1
    ),
    (
      'Cica Barrier Hydrating Toner 120ml',
      'NA18251200002',
      'Toner',
      ARRAY['Aqua', 'Butylene Glycol', 'Centella Asiatica Extract', 'Madecassoside', 'Panthenol', 'Sodium Hyaluronate', 'Niacinamide'],
      ARRAY['normal', 'oily', 'dry', 'combination', 'sensitive'],
      'https://shopee.co.id/glowlab-nusantara-demo',
      89000,
      2
    ),
    (
      'Pure Retinol 0.3% Night Serum 20ml',
      'NA18250100003',
      'Serum',
      ARRAY['Aqua', 'Caprylic/Capric Triglyceride', 'Retinol', 'Squalane', 'Ceramide NP', 'Tocopherol'],
      ARRAY['normal', 'oily', 'combination'],
      'https://shopee.co.id/glowlab-nusantara-demo',
      149000,
      3
    ),
    (
      '5% Mandelic + BHA Clarifying Serum 20ml',
      'NA18250100004',
      'Serum',
      ARRAY['Aqua', 'Mandelic Acid', 'Salicylic Acid', 'Propanediol', 'Niacinamide', 'Allantoin'],
      ARRAY['oily', 'combination'],
      'https://shopee.co.id/glowlab-nusantara-demo',
      129000,
      4
    ),
    (
      'Ceramide Daily Sunscreen SPF 50 PA++++',
      'NA18251700005',
      'Sunscreen',
      ARRAY['Aqua', 'Ethylhexyl Methoxycinnamate', 'Diethylamino Hydroxybenzoyl Hexyl Benzoate', 'Ceramide NP', 'Panthenol', 'Glycerin', 'Niacinamide'],
      ARRAY['normal', 'oily', 'dry', 'combination', 'sensitive'],
      'https://shopee.co.id/glowlab-nusantara-demo',
      115000,
      5
    )
) AS s(product_name, bpom_nie, category, inci_list, skin_types, buy_url, price_idr, sort_order)
WHERE w.brand_slug = 'demo-glowlab';
