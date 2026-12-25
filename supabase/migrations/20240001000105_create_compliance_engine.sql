-- ==============================================================================
-- Migration: 20240001000105_create_compliance_engine.sql
-- Description (ADR 005 / Stage 1 — T1.1 & Anti-Scraping RLS):
--   1. Creates public.compliance_rules matching supabase/seed/compliance_rules_seed.sql
--      100% (category, pattern, match_type, severity, regulation_ref, reason_id,
--      safe_alternative_id, is_active, unique index (category, pattern)).
--   2. Locks public.compliance_rules against direct anon scraping (RLS enabled,
--      zero SELECT policy for anon/general authenticated, REVOKE ALL from PUBLIC/anon).
--   3. Creates public.public_tool_usage & atomic RPCs:
--      - public.check_and_increment_public_quota(p_client_hash, p_tool_type, p_daily_limit)
--      - public.rollback_public_quota(p_client_hash, p_tool_type)
--      Both locked strictly to service_role.
--   4. Creates deterministic Layer-0 RPC public.evaluate_compliance_text(p_input text)
--      enforcing max 5,000 chars, \m...\M word boundaries for exact/phrase,
--      whitespace collapsing (\s+) for phrase, ~* case-insensitive matching,
--      and outer-group regexp_match for full matched_snippet extraction.
--      Locked strictly to service_role (called via Edge Function check-script-compliance).
-- ==============================================================================

-- 1. Table: public.compliance_rules
CREATE TABLE IF NOT EXISTS public.compliance_rules (
  id                  uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  category            text        NOT NULL CHECK (category IN (
                                    'bpom_overclaim',
                                    'bpom_ingredient_limit',
                                    'tiktok_ahr',
                                    'halal_claim'
                                  )),
  pattern             text        NOT NULL CHECK (length(btrim(pattern)) > 0),
  match_type          text        NOT NULL CHECK (match_type IN ('exact', 'phrase', 'regex')),
  severity            text        NOT NULL CHECK (severity IN ('high', 'medium')),
  regulation_ref      text        NOT NULL,
  reason_id           text        NOT NULL,
  safe_alternative_id text        NOT NULL,
  is_active           boolean     NOT NULL DEFAULT true,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_compliance_rules_category_pattern
  ON public.compliance_rules (category, pattern);

CREATE INDEX IF NOT EXISTS idx_compliance_rules_active_category
  ON public.compliance_rules (is_active, category);

ALTER TABLE public.compliance_rules ENABLE ROW LEVEL SECURITY;

-- Anti-scraping: zero SELECT policy for anon or regular authenticated users.
-- Only service_role (bypass RLS) and admin console (public.is_admin()) can read/manage rules.
DROP POLICY IF EXISTS "compliance_rules_select_all" ON public.compliance_rules;
DROP POLICY IF EXISTS "compliance_rules_admin_all" ON public.compliance_rules;
CREATE POLICY "compliance_rules_admin_all"
  ON public.compliance_rules FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

REVOKE ALL ON TABLE public.compliance_rules FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.compliance_rules TO authenticated;
GRANT ALL ON TABLE public.compliance_rules TO service_role;

-- 2. Table: public.public_tool_usage
CREATE TABLE IF NOT EXISTS public.public_tool_usage (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  client_hash text        NOT NULL CHECK (length(btrim(client_hash)) > 0 AND length(client_hash) <= 160),
  tool_type   text        NOT NULL CHECK (tool_type IN ('script_check', 'inci_check', 'safe_rewrite')),
  usage_count integer     NOT NULL DEFAULT 0 CHECK (usage_count >= 0),
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_public_tool_usage_client_tool
  ON public.public_tool_usage (client_hash, tool_type);

CREATE INDEX IF NOT EXISTS idx_public_tool_usage_updated_at
  ON public.public_tool_usage (updated_at DESC);

ALTER TABLE public.public_tool_usage ENABLE ROW LEVEL SECURITY;

-- Strict service_role-only access (no policies granted to anon/authenticated)
DROP POLICY IF EXISTS "public_tool_usage_admin_select" ON public.public_tool_usage;
REVOKE ALL ON TABLE public.public_tool_usage FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.public_tool_usage TO service_role;

-- 3. Atomic Quota RPC (supports daily public IP hash & monthly user:<id>:YYYY-MM key)
CREATE OR REPLACE FUNCTION public.check_and_increment_public_quota(
  p_client_hash text,
  p_tool_type   text,
  p_daily_limit integer DEFAULT 3
)
RETURNS TABLE (
  allowed       boolean,
  current_count integer,
  remaining     integer,
  limit_value   integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_clean_hash text;
  v_clean_tool text;
  v_new_count  integer;
  v_existing   integer;
BEGIN
  v_clean_hash := btrim(COALESCE(p_client_hash, ''));
  v_clean_tool := btrim(COALESCE(p_tool_type, ''));

  IF v_clean_hash = '' OR length(v_clean_hash) > 160 THEN
    RAISE EXCEPTION 'Invalid client_hash' USING ERRCODE = '22023';
  END IF;

  IF v_clean_tool NOT IN ('script_check', 'inci_check', 'safe_rewrite') THEN
    RAISE EXCEPTION 'Invalid tool_type: %', v_clean_tool USING ERRCODE = '22023';
  END IF;

  IF p_daily_limit IS NULL OR p_daily_limit < 1 OR p_daily_limit > 1000 THEN
    RAISE EXCEPTION 'Invalid quota limit' USING ERRCODE = '22023';
  END IF;

  -- Atomic insert-or-increment serialized by row lock on unique (client_hash, tool_type)
  INSERT INTO public.public_tool_usage (client_hash, tool_type, usage_count, created_at, updated_at)
  VALUES (v_clean_hash, v_clean_tool, 1, now(), now())
  ON CONFLICT (client_hash, tool_type) DO UPDATE
  SET usage_count = public.public_tool_usage.usage_count + 1,
      updated_at  = now()
  WHERE public.public_tool_usage.usage_count < p_daily_limit
  RETURNING public.public_tool_usage.usage_count INTO v_new_count;

  IF FOUND THEN
    RETURN QUERY SELECT
      true,
      v_new_count,
      GREATEST(p_daily_limit - v_new_count, 0),
      p_daily_limit;
    RETURN;
  END IF;

  SELECT u.usage_count INTO v_existing
  FROM public.public_tool_usage AS u
  WHERE u.client_hash = v_clean_hash
    AND u.tool_type   = v_clean_tool;

  RETURN QUERY SELECT
    false,
    COALESCE(v_existing, p_daily_limit),
    0,
    p_daily_limit;
END;
$$;

REVOKE ALL ON FUNCTION public.check_and_increment_public_quota(text, text, integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_and_increment_public_quota(text, text, integer)
  TO service_role;

-- 4. Best-effort rollback helper when upstream AI rewrite fails after quota reservation
CREATE OR REPLACE FUNCTION public.rollback_public_quota(
  p_client_hash text,
  p_tool_type   text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_clean_hash text;
  v_clean_tool text;
BEGIN
  v_clean_hash := btrim(COALESCE(p_client_hash, ''));
  v_clean_tool := btrim(COALESCE(p_tool_type, ''));

  IF v_clean_hash = '' OR v_clean_tool NOT IN ('script_check', 'inci_check', 'safe_rewrite') THEN
    RETURN;
  END IF;

  UPDATE public.public_tool_usage
  SET usage_count = GREATEST(usage_count - 1, 0),
      updated_at  = now()
  WHERE client_hash = v_clean_hash
    AND tool_type   = v_clean_tool;
END;
$$;

REVOKE ALL ON FUNCTION public.rollback_public_quota(text, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rollback_public_quota(text, text)
  TO service_role;

-- 5. Deterministic Layer-0 Compliance Evaluator RPC
CREATE OR REPLACE FUNCTION public.evaluate_compliance_text(p_input text)
RETURNS TABLE (
  rule_id             uuid,
  matched_snippet     text,
  category            text,
  severity            text,
  regulation_ref      text,
  reason_id           text,
  safe_alternative_id text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_rule              record;
  v_escaped           text;
  v_effective_pattern text;
  v_match_arr         text[];
BEGIN
  IF p_input IS NULL OR btrim(p_input) = '' THEN
    RETURN;
  END IF;

  IF length(p_input) > 5000 THEN
    RAISE EXCEPTION 'Input text exceeds maximum length of 5000 characters'
      USING ERRCODE = '22023';
  END IF;

  FOR v_rule IN
    SELECT
      cr.id,
      cr.category,
      cr.pattern,
      cr.match_type,
      cr.severity,
      cr.regulation_ref,
      cr.reason_id,
      cr.safe_alternative_id
    FROM public.compliance_rules AS cr
    WHERE cr.is_active = true
    ORDER BY
      CASE cr.severity WHEN 'high' THEN 1 ELSE 2 END,
      cr.category,
      cr.id
  LOOP
    IF v_rule.match_type = 'exact' THEN
      v_escaped := regexp_replace(
        btrim(v_rule.pattern),
        '([.*+?^$()\[\]{}|\\])',
        '\\\1',
        'g'
      );
      v_effective_pattern := '\m' || v_escaped || '\M';
    ELSIF v_rule.match_type = 'phrase' THEN
      v_escaped := regexp_replace(
        btrim(v_rule.pattern),
        '([.*+?^$()\[\]{}|\\])',
        '\\\1',
        'g'
      );
      -- Collapse whitespace in phrase patterns into \s+ so double spaces/newlines still match
      v_effective_pattern := '\m' || regexp_replace(v_escaped, '\s+', '\\s+', 'g') || '\M';
    ELSE
      v_effective_pattern := v_rule.pattern;
    END IF;

    IF p_input ~* v_effective_pattern THEN
      -- Wrap in an outer capturing group so inner groups return the full matched snippet
      v_match_arr := regexp_match(p_input, '(' || v_effective_pattern || ')', 'i');
      rule_id             := v_rule.id;
      matched_snippet     := COALESCE(v_match_arr[1], '');
      category            := v_rule.category;
      severity            := v_rule.severity;
      regulation_ref      := v_rule.regulation_ref;
      reason_id           := v_rule.reason_id;
      safe_alternative_id := v_rule.safe_alternative_id;
      RETURN NEXT;
    END IF;
  END LOOP;
END;
$$;

REVOKE ALL ON FUNCTION public.evaluate_compliance_text(text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.evaluate_compliance_text(text)
  TO service_role;
