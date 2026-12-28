-- ==============================================================================
-- Migration: 20240001000112_admin_compliance_simulator_rpc.sql
-- Description (Admin Rebuild Batch 2 — Compliance Mini Simulator):
--   1. Aligns `compliance_rules` RLS policy to `public.has_ai_hub_role()`
--      (`super_admin`, `admin`, `tech_lead`, `clinical_reviewer`) matching
--      `/admin/compliance` RBAC while keeping anti-scraping lockdown for anon &
--      regular authenticated users.
--   2. Enables `public.evaluate_compliance_text(p_input text)` to be called
--      directly from the Admin Mini Simulator (Rp 0 AI) by `has_ai_hub_role()`
--      staff while preserving 100% `service_role` compatibility and rejecting
--      non-AI-hub authenticated users (`42501`) and `anon` (`REVOKE`).
-- ==============================================================================

DROP POLICY IF EXISTS "compliance_rules_admin_all" ON public.compliance_rules;
CREATE POLICY "compliance_rules_admin_all"
  ON public.compliance_rules FOR ALL
  TO authenticated
  USING (public.has_ai_hub_role())
  WITH CHECK (public.has_ai_hub_role());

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
  v_jwt_role              text := COALESCE(NULLIF(current_setting('request.jwt.claim.role', true), ''), '');
  v_is_privileged_backend boolean := (
    v_jwt_role = 'service_role'
    OR COALESCE(current_setting('role', true), '') = 'service_role'
    OR COALESCE(auth.role(), '') = 'service_role'
    OR (v_jwt_role = '' AND auth.uid() IS NULL AND session_user IN ('postgres', 'supabase_admin'))
  );
  v_rule                  record;
  v_escaped               text;
  v_effective_pattern     text;
  v_match_arr             text[];
BEGIN
  IF NOT (v_is_privileged_backend OR public.has_ai_hub_role()) THEN
    RAISE EXCEPTION 'Akses ditolak: hanya service_role atau staf Kepatuhan/AI yang berhak memanggil evaluator aturan.'
      USING ERRCODE = '42501';
  END IF;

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
      v_effective_pattern := '\m' || regexp_replace(v_escaped, '\s+', '\\s+', 'g') || '\M';
    ELSE
      v_effective_pattern := v_rule.pattern;
    END IF;

    IF p_input ~* v_effective_pattern THEN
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

REVOKE ALL ON FUNCTION public.evaluate_compliance_text(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.evaluate_compliance_text(text) TO authenticated, service_role;
