-- ============================================================
-- Migration 108: Explicit SELECT Grants for Public Catalog Tables
-- Fixes HTTP 401 (PostgreSQL 42501 permission denied) on unauthenticated
-- reads of public.subscription_tiers (/paket & keepalive) and
-- public.quota_configs (FAQ pricing context).
-- RLS policies from Migration 078 already allow SELECT TO public.
-- ============================================================

GRANT SELECT ON TABLE public.subscription_tiers TO anon, authenticated;

GRANT SELECT (id, tier_id, feature_id, monthly_limit, updated_at)
  ON TABLE public.quota_configs TO anon;
GRANT SELECT ON TABLE public.quota_configs TO authenticated;
