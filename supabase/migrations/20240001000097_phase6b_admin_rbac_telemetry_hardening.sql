-- ==============================================================================
-- Migration 097: Phase 6 Batch 6B — Admin RBAC, Check Constraints, Audit
-- Triggers, and Server-Side Telemetry / Financial / CS RPC Hardening
-- Resolves server-side root causes of Phase 6 Audit:
--   [ADM-03], [ADM-04], [ADM-05], [ADM-06], [ADM-07], [ADM-08], [ADM-09],
--   [ADM-13], [ADM-14], [ADM-15], [ADM-16], [ADM-19], [ADM-20]
-- Idempotent & backward-compatible with existing frontend queries until Batch 6C-6F.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Granular RBAC Helper Functions (1:1 Alignment with src/components/admin/AdminRoute.tsx)
-- ------------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role IN ('super_admin', 'admin')
  );
$$;

CREATE OR REPLACE FUNCTION public.has_business_role()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role IN ('super_admin', 'admin', 'business_lead')
  );
$$;

CREATE OR REPLACE FUNCTION public.has_users_crm_role()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role IN ('super_admin', 'admin', 'business_lead', 'support_agent')
  );
$$;

CREATE OR REPLACE FUNCTION public.has_tech_config_role()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role IN ('super_admin', 'admin', 'tech_lead')
  );
$$;

CREATE OR REPLACE FUNCTION public.has_ai_hub_role()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role IN ('super_admin', 'admin', 'tech_lead', 'clinical_reviewer')
  );
$$;

CREATE OR REPLACE FUNCTION public.has_any_staff_role()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role IN (
        'super_admin',
        'admin',
        'tech_lead',
        'business_lead',
        'support_agent',
        'clinical_reviewer'
      )
  );
$$;

REVOKE ALL ON FUNCTION public.is_super_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.has_business_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_business_role() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.has_users_crm_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_users_crm_role() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.has_tech_config_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_tech_config_role() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.has_ai_hub_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_ai_hub_role() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.has_any_staff_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_any_staff_role() TO authenticated, service_role;

-- ------------------------------------------------------------------------------
-- 2. Database CHECK Constraints & Handbook Copy Alignment ([ADM-04], [ADM-07], [ADM-19])
-- ------------------------------------------------------------------------------

-- 2a. subscription_tiers: prevent negative prices, zero/negative paid tiers, or deactivating free tier
ALTER TABLE public.subscription_tiers
  DROP CONSTRAINT IF EXISTS chk_subscription_tiers_non_negative_price;
ALTER TABLE public.subscription_tiers
  ADD CONSTRAINT chk_subscription_tiers_non_negative_price
  CHECK (
    price_idr >= 0
    AND (original_price_idr IS NULL OR original_price_idr >= 0)
  );

ALTER TABLE public.subscription_tiers
  DROP CONSTRAINT IF EXISTS chk_subscription_tiers_paid_positive_price;
ALTER TABLE public.subscription_tiers
  ADD CONSTRAINT chk_subscription_tiers_paid_positive_price
  CHECK (slug = 'free' OR price_idr > 0);

ALTER TABLE public.subscription_tiers
  DROP CONSTRAINT IF EXISTS chk_subscription_tiers_free_active;
ALTER TABLE public.subscription_tiers
  ADD CONSTRAINT chk_subscription_tiers_free_active
  CHECK (slug <> 'free' OR is_active = true);

-- 2b. ai_features: close credit_cost = 0 free bypass on paid features while preserving Invariants 1 & 2
ALTER TABLE public.ai_features
  DROP CONSTRAINT IF EXISTS chk_ai_features_paid_positive_cost;
ALTER TABLE public.ai_features
  ADD CONSTRAINT chk_ai_features_paid_positive_cost
  CHECK (slug IN ('face_validation', 'universal_ai') OR credit_cost >= 1);

-- 2c. model_configs: prevent activating unsupported provider (e.g., openai) while keeping historical rows
ALTER TABLE public.model_configs
  DROP CONSTRAINT IF EXISTS chk_model_configs_active_supported_provider;
ALTER TABLE public.model_configs
  ADD CONSTRAINT chk_model_configs_active_supported_provider
  CHECK (is_active = false OR provider IN ('google', 'anthropic', 'groq'));

-- 2d. skincluv_handbook: remove hardcoded credit counts from face_scan workflow (Invariant 15)
UPDATE public.skincluv_handbook
SET
  workflow = 'Ambil foto wajah terang -> Gatekeeper validasi otomatis (tanpa pemotongan AI Credits) -> Pemetaan AI Skin Assessment -> Tampil skor & evaluasi area.',
  last_reviewed = now()
WHERE slug = 'face_scan';

-- ------------------------------------------------------------------------------
-- 3. Automatic Admin Mutation Audit Trigger ([ADM-04], [ADM-20])
-- Logs every staff INSERT / UPDATE / DELETE on 14 admin-managed tables.
-- ------------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.trg_audit_admin_table_mutation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_new                 jsonb;
  v_old                 jsonb;
  v_row                 jsonb;
  v_target_id           text;
  v_details             jsonb;
  v_changes             jsonb := '{}'::jsonb;
  v_summary             jsonb := '{}'::jsonb;
  v_key                 text;
  v_excluded_large_keys text[] := ARRAY[
    'system_prompt',
    'user_prompt',
    'ideal_response',
    'ingredients_breakdown',
    'raw_ai_response'
  ];
  v_summary_keys        text[] := ARRAY[
    'slug',
    'name',
    'canonical_name',
    'product_name',
    'provider_id',
    'provider',
    'model_name',
    'tier_id',
    'feature_id',
    'price_idr',
    'credit_cost',
    'monthly_limit',
    'amount_paid_idr',
    'coin_reward',
    'ingredient_a',
    'ingredient_b',
    'condition_flag',
    'ingredient_category',
    'is_active',
    'is_published'
  ];
BEGIN
  -- Skip migrations, service_role, and background jobs without an authenticated staff caller
  IF auth.uid() IS NULL OR NOT public.has_any_staff_role() THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  IF TG_OP = 'UPDATE' THEN
    v_new := to_jsonb(NEW);
    v_old := to_jsonb(OLD);
    IF v_new IS NOT DISTINCT FROM v_old THEN
      RETURN NEW;
    END IF;
    v_row := v_new;

    FOR v_key IN SELECT jsonb_object_keys(v_new)
    LOOP
      IF v_key = 'updated_at' THEN
        CONTINUE;
      END IF;
      IF (v_new -> v_key) IS DISTINCT FROM (v_old -> v_key) THEN
        IF v_key = ANY(v_excluded_large_keys) THEN
          v_changes := v_changes || jsonb_build_object(v_key || '_changed', true);
        ELSE
          v_changes := v_changes || jsonb_build_object(
            v_key,
            jsonb_build_object('from', v_old -> v_key, 'to', v_new -> v_key)
          );
        END IF;
      END IF;
    END LOOP;

    v_details := jsonb_build_object('op', TG_OP, 'changes', v_changes);
  ELSE
    IF TG_OP = 'INSERT' THEN
      v_row := to_jsonb(NEW);
    ELSE
      v_row := to_jsonb(OLD);
    END IF;

    FOREACH v_key IN ARRAY v_summary_keys
    LOOP
      IF v_row ? v_key THEN
        v_summary := v_summary || jsonb_build_object(v_key, v_row -> v_key);
      END IF;
    END LOOP;

    v_details := jsonb_build_object('op', TG_OP, 'summary', v_summary);
  END IF;

  v_target_id := COALESCE(v_row->>'id', v_row->>'slug', 'unknown');

  PERFORM public.record_admin_audit_log(
    TG_OP || '_' || upper(TG_TABLE_NAME),
    TG_TABLE_NAME,
    v_target_id,
    v_details
  );

  RETURN COALESCE(NEW, OLD);
END;
$$;

REVOKE ALL ON FUNCTION public.trg_audit_admin_table_mutation() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.trg_audit_admin_table_mutation() TO service_role;

DO $$
DECLARE
  v_table text;
  v_tables text[] := ARRAY[
    'subscription_tiers',
    'quota_configs',
    'ai_features',
    'provider_deposits',
    'ai_providers',
    'model_configs',
    'prompt_versions',
    'skincluv_handbook',
    'skincare_ingredients',
    'skincare_product_formulas',
    'ingredient_interactions',
    'clinical_condition_rules',
    'products',
    'missions'
  ];
BEGIN
  FOREACH v_table IN ARRAY v_tables
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_audit_%I ON public.%I;', v_table, v_table);
    EXECUTE format(
      'CREATE TRIGGER trg_audit_%I AFTER INSERT OR UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.trg_audit_admin_table_mutation();',
      v_table,
      v_table
    );
  END LOOP;
END $$;

-- ------------------------------------------------------------------------------
-- 4. RLS Policy Alignment ([ADM-09], [ADM-13], Zero Transition Regressions)
-- ------------------------------------------------------------------------------

-- 4a. products: restore visibility of inactive catalog items for tech_lead / admins
GRANT SELECT, INSERT, UPDATE ON public.products TO authenticated;

DROP POLICY IF EXISTS "products_admin_select_all" ON public.products;
CREATE POLICY "products_admin_select_all"
  ON public.products
  FOR SELECT TO authenticated
  USING (public.has_tech_config_role());

DROP POLICY IF EXISTS "products_admin_write" ON public.products;
CREATE POLICY "products_admin_write"
  ON public.products
  FOR INSERT TO authenticated
  WITH CHECK (public.has_tech_config_role());

DROP POLICY IF EXISTS "products_admin_update" ON public.products;
CREATE POLICY "products_admin_update"
  ON public.products
  FOR UPDATE TO authenticated
  USING (public.has_tech_config_role())
  WITH CHECK (public.has_tech_config_role());

-- 4b. Knowledge Hub: unblock clinical_reviewer across handbook, ingredients, formulas, interactions, condition rules
DROP POLICY IF EXISTS "Admins can manage handbook" ON public.skincluv_handbook;
CREATE POLICY "Admins can manage handbook"
  ON public.skincluv_handbook
  FOR ALL TO authenticated
  USING (public.has_ai_hub_role())
  WITH CHECK (public.has_ai_hub_role());

DROP POLICY IF EXISTS "skincare_ingredients_admin_all" ON public.skincare_ingredients;
CREATE POLICY "skincare_ingredients_admin_all"
  ON public.skincare_ingredients
  FOR ALL TO authenticated
  USING (public.has_ai_hub_role())
  WITH CHECK (public.has_ai_hub_role());

DROP POLICY IF EXISTS "product_formulas_admin_all" ON public.skincare_product_formulas;
CREATE POLICY "product_formulas_admin_all"
  ON public.skincare_product_formulas
  FOR ALL TO authenticated
  USING (public.has_ai_hub_role())
  WITH CHECK (public.has_ai_hub_role());

DROP POLICY IF EXISTS "ingredient_interactions_admin_all" ON public.ingredient_interactions;
CREATE POLICY "ingredient_interactions_admin_all"
  ON public.ingredient_interactions
  FOR ALL TO authenticated
  USING (public.has_ai_hub_role())
  WITH CHECK (public.has_ai_hub_role());

DROP POLICY IF EXISTS "clinical_condition_rules_admin_all" ON public.clinical_condition_rules;
CREATE POLICY "clinical_condition_rules_admin_all"
  ON public.clinical_condition_rules
  FOR ALL TO authenticated
  USING (public.has_ai_hub_role())
  WITH CHECK (public.has_ai_hub_role());

-- 4c. Config & Training Tables (roleGroup="config" / "ai_hub")
DROP POLICY IF EXISTS "model_configs_admin_select" ON public.model_configs;
CREATE POLICY "model_configs_admin_select"
  ON public.model_configs
  FOR SELECT TO authenticated
  USING (public.has_ai_hub_role());

DROP POLICY IF EXISTS "model_configs_admin_write" ON public.model_configs;
CREATE POLICY "model_configs_admin_write"
  ON public.model_configs
  FOR INSERT TO authenticated
  WITH CHECK (public.has_tech_config_role());

DROP POLICY IF EXISTS "model_configs_admin_update" ON public.model_configs;
CREATE POLICY "model_configs_admin_update"
  ON public.model_configs
  FOR UPDATE TO authenticated
  USING (public.has_tech_config_role())
  WITH CHECK (public.has_tech_config_role());

DROP POLICY IF EXISTS "prompt_versions_admin_select" ON public.prompt_versions;
CREATE POLICY "prompt_versions_admin_select"
  ON public.prompt_versions
  FOR SELECT TO authenticated
  USING (public.has_ai_hub_role());

DROP POLICY IF EXISTS "prompt_versions_admin_write" ON public.prompt_versions;
CREATE POLICY "prompt_versions_admin_write"
  ON public.prompt_versions
  FOR INSERT TO authenticated
  WITH CHECK (public.has_tech_config_role());

DROP POLICY IF EXISTS "prompt_versions_admin_update" ON public.prompt_versions;
CREATE POLICY "prompt_versions_admin_update"
  ON public.prompt_versions
  FOR UPDATE TO authenticated
  USING (public.has_tech_config_role())
  WITH CHECK (public.has_tech_config_role());

DROP POLICY IF EXISTS "missions_admin_select_all" ON public.missions;
CREATE POLICY "missions_admin_select_all"
  ON public.missions
  FOR SELECT TO authenticated
  USING (public.has_tech_config_role());

DROP POLICY IF EXISTS "missions_admin_write" ON public.missions;
CREATE POLICY "missions_admin_write"
  ON public.missions
  FOR INSERT TO authenticated
  WITH CHECK (public.has_tech_config_role());

DROP POLICY IF EXISTS "missions_admin_update" ON public.missions;
CREATE POLICY "missions_admin_update"
  ON public.missions
  FOR UPDATE TO authenticated
  USING (public.has_tech_config_role())
  WITH CHECK (public.has_tech_config_role());

DROP POLICY IF EXISTS "ai_training_admin_all" ON public.ai_training_datasets;
CREATE POLICY "ai_training_admin_all"
  ON public.ai_training_datasets
  FOR ALL TO authenticated
  USING (public.has_tech_config_role())
  WITH CHECK (public.has_tech_config_role());

-- 4d. Business Tables (roleGroup="business": super_admin, admin, business_lead)
DROP POLICY IF EXISTS "tripay_invoices_admin_select" ON public.tripay_invoices;
CREATE POLICY "tripay_invoices_admin_select"
  ON public.tripay_invoices
  FOR SELECT TO authenticated
  USING (public.has_business_role());

DROP POLICY IF EXISTS "tiers_admin_write" ON public.subscription_tiers;
CREATE POLICY "tiers_admin_write"
  ON public.subscription_tiers
  FOR INSERT TO authenticated
  WITH CHECK (public.has_business_role());

DROP POLICY IF EXISTS "tiers_admin_update" ON public.subscription_tiers;
CREATE POLICY "tiers_admin_update"
  ON public.subscription_tiers
  FOR UPDATE TO authenticated
  USING (public.has_business_role())
  WITH CHECK (public.has_business_role());

DROP POLICY IF EXISTS "quota_configs_admin_write" ON public.quota_configs;
CREATE POLICY "quota_configs_admin_write"
  ON public.quota_configs
  FOR INSERT TO authenticated
  WITH CHECK (public.has_business_role());

DROP POLICY IF EXISTS "quota_configs_admin_update" ON public.quota_configs;
CREATE POLICY "quota_configs_admin_update"
  ON public.quota_configs
  FOR UPDATE TO authenticated
  USING (public.has_business_role())
  WITH CHECK (public.has_business_role());

DROP POLICY IF EXISTS "ai_features_admin_write" ON public.ai_features;
CREATE POLICY "ai_features_admin_write"
  ON public.ai_features
  FOR UPDATE TO authenticated
  USING (public.has_business_role())
  WITH CHECK (public.has_business_role());

DROP POLICY IF EXISTS "admin_all_provider_deposits" ON public.provider_deposits;
CREATE POLICY "admin_all_provider_deposits"
  ON public.provider_deposits
  FOR ALL TO authenticated
  USING (public.has_business_role())
  WITH CHECK (public.has_business_role());

DROP POLICY IF EXISTS "admin_manage_ai_providers" ON public.ai_providers;
CREATE POLICY "admin_manage_ai_providers"
  ON public.ai_providers
  FOR ALL TO authenticated
  USING (public.has_business_role())
  WITH CHECK (public.has_business_role());

DROP POLICY IF EXISTS "admin_read_ai_providers" ON public.ai_providers;
CREATE POLICY "admin_read_ai_providers"
  ON public.ai_providers
  FOR SELECT TO authenticated
  USING (public.has_business_role() OR public.has_tech_config_role());

DROP POLICY IF EXISTS "market_corr_admin_all" ON public.market_skin_product_correlations;
CREATE POLICY "market_corr_admin_all"
  ON public.market_skin_product_correlations
  FOR ALL TO authenticated
  USING (public.has_business_role())
  WITH CHECK (public.has_business_role());

-- 4e. Governance & Telemetry
DROP POLICY IF EXISTS "admin_audit_logs_select" ON public.admin_audit_logs;
CREATE POLICY "admin_audit_logs_select"
  ON public.admin_audit_logs
  FOR SELECT TO authenticated
  USING (public.is_super_admin());

DROP POLICY IF EXISTS "Admins can view all feedback" ON public.ai_feedback;
CREATE POLICY "Admins can view all feedback"
  ON public.ai_feedback
  FOR SELECT TO authenticated
  USING (public.has_ai_hub_role() OR public.has_business_role());

-- Note: has_business_role() remains permitted during transition until Batch 6D-1 switches
-- AdminFinancialsPage & provider_balances consumers onto SECURITY DEFINER get_admin_financial_summary.
DROP POLICY IF EXISTS "ai_logs_admin_select_all" ON public.ai_request_logs;
CREATE POLICY "ai_logs_admin_select_all"
  ON public.ai_request_logs
  FOR SELECT TO authenticated
  USING (public.has_ai_hub_role() OR public.has_business_role());

-- ------------------------------------------------------------------------------
-- 5. Hardening Existing Admin & Market RPCs ([ADM-13], [ADM-14], [ADM-15], [ADM-19])
-- ------------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.admin_manual_settle_invoice(
  p_merchant_ref text,
  p_notes        text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_invoice         record;
  v_expected_amount integer;
  v_notes_clean     text := trim(COALESCE(p_notes, ''));
  v_rpc_res         jsonb;
BEGIN
  IF NOT public.has_business_role() THEN
    RAISE EXCEPTION 'Unauthorized: Hanya Business Lead atau Super Admin yang berhak melakukan manual settlement.';
  END IF;

  IF char_length(v_notes_clean) < 3 THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'NOTES_REQUIRED',
      'message', 'Catatan alasan manual settlement minimal 3 karakter wajib diisi.'
    );
  END IF;

  SELECT id, user_id, amount_idr, total_amount_idr, plan, status, reference
  INTO v_invoice
  FROM public.tripay_invoices
  WHERE merchant_ref = p_merchant_ref
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'NOT_FOUND',
      'message', 'Invoice tidak ditemukan.'
    );
  END IF;

  IF v_invoice.status = 'PAID' THEN
    RETURN jsonb_build_object(
      'success', true,
      'code', 'ALREADY_PAID',
      'message', 'Invoice ini sudah berstatus PAID sebelumnya.'
    );
  END IF;

  IF v_invoice.status <> 'UNPAID' THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'INVALID_INVOICE_STATUS',
      'message', 'Hanya tagihan berstatus UNPAID yang dapat diselesaikan manual (status saat ini: ' || COALESCE(v_invoice.status, 'UNKNOWN') || ').'
    );
  END IF;

  v_expected_amount := COALESCE(v_invoice.total_amount_idr, v_invoice.amount_idr);

  v_rpc_res := public.process_tripay_payment(
    p_merchant_ref,
    COALESCE(v_invoice.reference, 'MANUAL_ADMIN_' || p_merchant_ref),
    v_expected_amount
  );

  IF NOT COALESCE((v_rpc_res->>'success')::boolean, false) THEN
    RETURN v_rpc_res;
  END IF;

  UPDATE public.tripay_invoices
  SET settlement_type = 'ADMIN_MANUAL',
      admin_notes = v_notes_clean,
      settled_by = auth.uid(),
      updated_at = now()
  WHERE id = v_invoice.id;

  PERFORM public.record_admin_audit_log(
    'MANUAL_SETTLE_INVOICE',
    'tripay_invoices',
    p_merchant_ref,
    jsonb_build_object(
      'target_user_id', v_invoice.user_id,
      'plan', v_invoice.plan,
      'amount_idr', v_expected_amount,
      'notes', v_notes_clean
    )
  );

  RETURN jsonb_build_object(
    'success', true,
    'code', 'SETTLED_MANUALLY',
    'message', 'Invoice berhasil diselesaikan secara manual oleh admin.',
    'merchant_ref', p_merchant_ref,
    'details', v_rpc_res
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_manual_settle_invoice(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_manual_settle_invoice(text, text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.admin_manual_create_and_settle_pass(
  p_user_id uuid,
  p_plan    text,
  p_notes   text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_plan_clean   text := upper(trim(COALESCE(p_plan, '')));
  v_notes_clean  text := trim(COALESCE(p_notes, ''));
  v_amount       integer;
  v_merchant_ref text;
  v_tier         record;
  v_res          jsonb;
BEGIN
  IF NOT public.has_business_role() THEN
    RAISE EXCEPTION 'Unauthorized: Hanya Business Lead atau Super Admin yang berhak menerbitkan pass manual.';
  END IF;

  IF char_length(v_notes_clean) < 3 THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'NOTES_REQUIRED',
      'message', 'Catatan alasan penerbitan pass minimal 3 karakter wajib diisi.'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_user_id) THEN
    RETURN jsonb_build_object('success', false, 'message', 'Pengguna tidak ditemukan.');
  END IF;

  SELECT id, slug, name, price_idr
  INTO v_tier
  FROM public.subscription_tiers
  WHERE is_active = true
    AND slug <> 'free'
    AND (lower(slug) = lower(v_plan_clean) OR lower(name) = lower(v_plan_clean))
  LIMIT 1;

  IF v_tier IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'INVALID_TIER',
      'message', 'Paket berbayar aktif tidak ditemukan atau tidak valid untuk pass manual.'
    );
  END IF;

  v_amount := v_tier.price_idr;
  v_merchant_ref := 'MANUAL-' || upper(v_tier.slug) || '-' || to_char(now(), 'YYMMDDHH24MISS') || '-' || substr(gen_random_uuid()::text, 1, 6);

  INSERT INTO public.tripay_invoices (
    user_id,
    merchant_ref,
    reference,
    amount_idr,
    total_amount_idr,
    plan,
    status,
    settlement_type,
    admin_notes,
    settled_by
  ) VALUES (
    p_user_id,
    v_merchant_ref,
    v_merchant_ref,
    v_amount,
    v_amount,
    v_tier.slug,
    'UNPAID',
    'ADMIN_MANUAL',
    v_notes_clean,
    auth.uid()
  );

  v_res := public.process_tripay_payment(
    v_merchant_ref,
    v_merchant_ref,
    v_amount
  );

  IF NOT COALESCE((v_res->>'success')::boolean, false) THEN
    RETURN v_res;
  END IF;

  UPDATE public.tripay_invoices
  SET settlement_type = 'ADMIN_MANUAL',
      admin_notes = v_notes_clean,
      settled_by = auth.uid(),
      updated_at = now()
  WHERE merchant_ref = v_merchant_ref;

  PERFORM public.record_admin_audit_log(
    'MANUAL_CREATE_AND_SETTLE_PASS',
    'tripay_invoices',
    v_merchant_ref,
    jsonb_build_object(
      'target_user_id', p_user_id,
      'tier_slug', v_tier.slug,
      'amount_idr', v_amount,
      'notes', v_notes_clean
    )
  );

  RETURN jsonb_build_object(
    'success', true,
    'message', 'Pass manual berhasil dibuat dan diaktifkan.',
    'merchant_ref', v_merchant_ref,
    'details', v_res
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_manual_create_and_settle_pass(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_manual_create_and_settle_pass(uuid, text, text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.admin_adjust_user_coins(
  p_target_user_id uuid,
  p_amount         integer,
  p_reason         text DEFAULT 'Admin Adjustment'
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_new_balance     integer;
  v_old_balance     integer;
  v_effective_delta integer;
  v_reason_clean    text;
BEGIN
  IF NOT public.has_users_crm_role() THEN
    RAISE EXCEPTION 'Akses ditolak: hanya staf CRM / Admin terotorisasi yang dapat menyesuaikan AI Credits';
  END IF;

  IF p_amount IS NULL OR p_amount = 0 THEN
    RAISE EXCEPTION 'Nominal penyesuaian AI Credits tidak boleh nol atau kosong';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_target_user_id) THEN
    RAISE EXCEPTION 'User tidak ditemukan';
  END IF;

  v_reason_clean := COALESCE(NULLIF(trim(p_reason), ''), 'Admin Adjustment');

  SELECT balance INTO v_old_balance
  FROM public.coin_balances
  WHERE user_id = p_target_user_id
  FOR UPDATE;

  IF v_old_balance IS NULL THEN
    v_old_balance := 0;
  END IF;

  IF v_old_balance = 0 AND p_amount < 0 THEN
    RAISE EXCEPTION 'Saldo pengguna sudah 0 AI Credits dan tidak dapat dikurangi lagi';
  END IF;

  INSERT INTO public.coin_balances (user_id, balance, updated_at)
  VALUES (p_target_user_id, GREATEST(0, p_amount), now())
  ON CONFLICT (user_id)
  DO UPDATE SET
    balance = GREATEST(0, public.coin_balances.balance + p_amount),
    updated_at = now()
  RETURNING balance INTO v_new_balance;

  v_effective_delta := v_new_balance - v_old_balance;

  INSERT INTO public.coin_transactions (
    user_id,
    amount,
    type,
    notes,
    created_at
  ) VALUES (
    p_target_user_id,
    v_effective_delta,
    'admin_adjustment',
    v_reason_clean,
    now()
  );

  PERFORM public.record_admin_audit_log(
    'ADJUST_CREDITS',
    'coin_balances',
    p_target_user_id::text,
    jsonb_build_object(
      'requested_amount', p_amount,
      'effective_amount', v_effective_delta,
      'reason', v_reason_clean,
      'previous_balance', v_old_balance,
      'new_balance', v_new_balance
    )
  );

  RETURN v_new_balance;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_adjust_user_coins(uuid, integer, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_adjust_user_coins(uuid, integer, text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.cs_get_customer_summary(
  p_target_user_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id           uuid;
  v_full_name         text;
  v_username          text;
  v_created_at        timestamptz;
  v_sub_id            uuid := NULL;
  v_sub_status        text := 'none';
  v_sub_tier_name     text := 'Free';
  v_sub_tier_slug     text := 'free';
  v_sub_started_at    timestamptz := NULL;
  v_sub_expires_at    timestamptz := NULL;
  v_coin_balance      integer := 0;
  v_invoices          jsonb := '[]'::jsonb;
  v_coin_transactions jsonb := '[]'::jsonb;
  v_quota_summary     jsonb := '[]'::jsonb;
BEGIN
  IF NOT public.has_users_crm_role() THEN
    RAISE EXCEPTION 'Akses ditolak: Anda tidak memiliki wewenang Customer Support / CRM';
  END IF;

  -- Non-biometric, non-clinical basic profile (UU PDP Invariant 16)
  SELECT id, full_name, username, created_at
  INTO v_user_id, v_full_name, v_username, v_created_at
  FROM public.profiles
  WHERE id = p_target_user_id;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Pengguna tidak ditemukan';
  END IF;

  -- Active non-expired subscription directly from subscriptions + subscription_tiers
  SELECT s.id, s.status, s.started_at, s.expires_at, t.name, t.slug
  INTO v_sub_id, v_sub_status, v_sub_started_at, v_sub_expires_at, v_sub_tier_name, v_sub_tier_slug
  FROM public.subscriptions s
  JOIN public.subscription_tiers t ON s.tier_id = t.id
  WHERE s.user_id = p_target_user_id
    AND s.status = 'active'
    AND (s.expires_at IS NULL OR s.expires_at > now())
  ORDER BY s.created_at DESC
  LIMIT 1;

  -- Preserve 'none' / 'Free' for never-subscribed users; fallback only on prior paid tiers
  IF v_sub_id IS NULL THEN
    SELECT
      CASE WHEN s.status = 'cancelled' THEN 'cancelled' ELSE 'expired' END,
      s.started_at,
      s.expires_at,
      t.name,
      t.slug
    INTO v_sub_status, v_sub_started_at, v_sub_expires_at, v_sub_tier_name, v_sub_tier_slug
    FROM public.subscriptions s
    JOIN public.subscription_tiers t ON s.tier_id = t.id
    WHERE s.user_id = p_target_user_id
      AND t.slug <> 'free'
    ORDER BY s.created_at DESC
    LIMIT 1;

    IF v_sub_status IS NULL THEN
      v_sub_status := 'none';
      v_sub_tier_name := 'Free';
      v_sub_tier_slug := 'free';
    END IF;
  END IF;

  SELECT COALESCE(balance, 0)
  INTO v_coin_balance
  FROM public.coin_balances
  WHERE user_id = p_target_user_id;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'tripay_reference', COALESCE(reference, merchant_ref),
        'reference', reference,
        'merchant_ref', merchant_ref,
        'plan', plan,
        'amount_idr', COALESCE(total_amount_idr, amount_idr),
        'status', status,
        'settlement_type', settlement_type,
        'created_at', created_at,
        'paid_at', paid_at
      ) ORDER BY created_at DESC
    ),
    '[]'::jsonb
  )
  INTO v_invoices
  FROM (
    SELECT reference, merchant_ref, plan, amount_idr, total_amount_idr, status, settlement_type, created_at, paid_at
    FROM public.tripay_invoices
    WHERE user_id = p_target_user_id
    ORDER BY created_at DESC
    LIMIT 10
  ) inv;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'amount', amount,
        'type', type,
        'notes', notes,
        'created_at', created_at
      ) ORDER BY created_at DESC
    ),
    '[]'::jsonb
  )
  INTO v_coin_transactions
  FROM (
    SELECT amount, type, notes, created_at
    FROM public.coin_transactions
    WHERE user_id = p_target_user_id
    ORDER BY created_at DESC
    LIMIT 10
  ) ctx;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'feature_slug', f.slug,
        'feature_name', f.name,
        'used_count', qu.used_count,
        'period_end', qu.period_end
      ) ORDER BY f.slug
    ),
    '[]'::jsonb
  )
  INTO v_quota_summary
  FROM public.quota_usage qu
  JOIN public.ai_features f ON qu.feature_id = f.id
  WHERE qu.user_id = p_target_user_id
    AND (
      (v_sub_id IS NOT NULL AND qu.subscription_id = v_sub_id)
      OR (v_sub_id IS NULL AND qu.period_end > now())
    );

  RETURN jsonb_build_object(
    'user_id', v_user_id,
    'full_name', v_full_name,
    'username', v_username,
    'registered_at', v_created_at,
    'subscription', jsonb_build_object(
      'status', COALESCE(v_sub_status, 'none'),
      'tier_name', COALESCE(v_sub_tier_name, 'Free'),
      'tier_slug', COALESCE(v_sub_tier_slug, 'free'),
      'started_at', v_sub_started_at,
      'expires_at', v_sub_expires_at
    ),
    'coin_balance', COALESCE(v_coin_balance, 0),
    'recent_invoices', v_invoices,
    'recent_coin_transactions', v_coin_transactions,
    'quota_summary', v_quota_summary
  );
END;
$$;

REVOKE ALL ON FUNCTION public.cs_get_customer_summary(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cs_get_customer_summary(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_market_intelligence_stats()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public, pg_temp
AS $$
DECLARE
  v_skin_types     jsonb;
  v_skin_concerns  jsonb;
  v_top_products   jsonb;
  v_ai_telemetry   jsonb;
  v_total_profiles integer := 0;
  v_pos_feedback   integer := 0;
  v_neg_feedback   integer := 0;
BEGIN
  IF NOT public.has_business_role() THEN
    RAISE EXCEPTION 'Akses ditolak: hanya Business Lead atau Super Admin yang dapat mengakses intelijen pasar';
  END IF;

  SELECT count(*) INTO v_total_profiles
  FROM public.skin_profiles
  WHERE is_active = true;

  SELECT COALESCE(jsonb_agg(sub), '[]'::jsonb) INTO v_skin_types
  FROM (
    SELECT
      skin_type,
      count(*) AS count,
      CASE
        WHEN v_total_profiles > 0 THEN ROUND((count(*)::numeric / v_total_profiles) * 100, 1)
        ELSE 0
      END AS percentage
    FROM public.skin_profiles
    WHERE is_active = true
      AND skin_type IS NOT NULL
      AND trim(skin_type) <> ''
    GROUP BY skin_type
    ORDER BY count DESC
  ) sub;

  SELECT COALESCE(jsonb_agg(sub), '[]'::jsonb) INTO v_skin_concerns
  FROM (
    SELECT
      concern,
      count(*) AS count,
      CASE
        WHEN v_total_profiles > 0 THEN ROUND((count(*)::numeric / v_total_profiles) * 100, 1)
        ELSE 0
      END AS percentage
    FROM (
      SELECT unnest(skin_concerns) AS concern
      FROM public.skin_profiles
      WHERE is_active = true
        AND skin_concerns IS NOT NULL
    ) raw_concerns
    WHERE concern IS NOT NULL AND trim(concern) <> ''
    GROUP BY concern
    ORDER BY count DESC
    LIMIT 10
  ) sub;

  SELECT COALESCE(jsonb_agg(sub), '[]'::jsonb) INTO v_top_products
  FROM (
    SELECT
      product_name,
      COALESCE(brand, 'Tanpa Brand') AS brand,
      category,
      scan_hit_count,
      overall_safety_score
    FROM public.skincare_product_formulas
    ORDER BY scan_hit_count DESC
    LIMIT 10
  ) sub;

  SELECT
    count(*) FILTER (WHERE af.feedback = 1),
    count(*) FILTER (WHERE af.feedback = -1)
  INTO v_pos_feedback, v_neg_feedback
  FROM public.ai_feedback af
  JOIN public.ai_request_logs l ON l.id = af.log_id
  WHERE COALESCE(l.input_summary, '') NOT LIKE '[BG:%'
    AND COALESCE(l.input_summary, '') NOT LIKE '[ADMIN:%';

  SELECT jsonb_build_object(
    'total_requests', count(*),
    'success_count', count(*) FILTER (WHERE status = 'success'),
    'error_count', count(*) FILTER (WHERE status = 'error'),
    'rejected_no_face_count', count(*) FILTER (WHERE status = 'rejected_no_face'),
    'avg_latency_ms', ROUND(COALESCE(avg(latency_ms) FILTER (WHERE status = 'success' AND latency_ms > 0), 0)),
    'positive_feedback', v_pos_feedback,
    'negative_feedback', v_neg_feedback
  ) INTO v_ai_telemetry
  FROM public.ai_request_logs
  WHERE COALESCE(input_summary, '') NOT LIKE '[BG:%'
    AND COALESCE(input_summary, '') NOT LIKE '[ADMIN:%';

  RETURN jsonb_build_object(
    'total_profiles', v_total_profiles,
    'skin_types', v_skin_types,
    'skin_concerns', v_skin_concerns,
    'top_products', v_top_products,
    'ai_telemetry', v_ai_telemetry
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_market_intelligence_stats() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_market_intelligence_stats() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_market_correlations(
  p_concern text DEFAULT NULL
)
RETURNS TABLE (
  id                     uuid,
  skin_concern           text,
  skin_type              text,
  product_name           text,
  brand                  text,
  category               text,
  associated_ingredients text[],
  source_feature         text,
  occurrence_count       integer,
  last_occurred_at       timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.has_business_role() THEN
    RAISE EXCEPTION 'Akses ditolak: hanya Business Lead atau Super Admin yang dapat mengakses korelasi pasar';
  END IF;

  RETURN QUERY
  SELECT
    c.id,
    c.skin_concern,
    c.skin_type,
    c.product_name,
    c.brand,
    c.category,
    c.associated_ingredients,
    c.source_feature,
    c.occurrence_count,
    c.last_occurred_at
  FROM public.market_skin_product_correlations c
  WHERE (p_concern IS NULL OR p_concern = 'all' OR LOWER(c.skin_concern) = LOWER(p_concern))
  ORDER BY c.occurrence_count DESC, c.last_occurred_at DESC
  LIMIT 50;
END;
$$;

REVOKE ALL ON FUNCTION public.get_market_correlations(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_market_correlations(text) TO authenticated, service_role;

-- ------------------------------------------------------------------------------
-- 6. Four New Server-Side Admin RPCs ([ADM-03], [ADM-05], [ADM-06], [ADM-08])
-- ------------------------------------------------------------------------------

-- 6a. [ADM-05] CS-Safe Paginated Customer Directory (Unblocks support_agent, UU PDP Invariant 16)
CREATE OR REPLACE FUNCTION public.cs_list_customers(
  p_search text DEFAULT NULL,
  p_tier   text DEFAULT 'ALL',
  p_role   text DEFAULT 'ALL',
  p_limit  integer DEFAULT 50,
  p_offset integer DEFAULT 0
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_limit       integer := LEAST(GREATEST(COALESCE(p_limit, 50), 1), 200);
  v_offset      integer := GREATEST(COALESCE(p_offset, 0), 0);
  v_tier        text := upper(trim(COALESCE(p_tier, 'ALL')));
  v_role        text := upper(trim(COALESCE(p_role, 'ALL')));
  v_search_raw  text := trim(COALESCE(p_search, ''));
  v_search_like text;
  v_total_count integer := 0;
  v_items       jsonb := '[]'::jsonb;
  v_kpis        jsonb;
BEGIN
  IF NOT public.has_users_crm_role() THEN
    RAISE EXCEPTION 'Akses ditolak: hanya staf CRM / Admin terotorisasi yang berhak mengakses direktori pelanggan';
  END IF;

  IF v_search_raw <> '' THEN
    v_search_like := '%' || replace(replace(replace(v_search_raw, '\', '\\'), '%', '\%'), '_', '\_') || '%';
  END IF;

  WITH base_users AS (
    SELECT
      p.id,
      p.full_name,
      p.username,
      p.created_at,
      ur.primary_role AS role,
      COALESCE(cb.balance, 0) AS balance,
      COALESCE(sub.tier_slug, 'free') AS tier_slug,
      COALESCE(sub.tier_name, 'Free') AS tier_name,
      (sub.id IS NOT NULL) AS is_sub_active,
      sub.expires_at
    FROM public.profiles p
    LEFT JOIN LATERAL (
      SELECT ur_inner.role AS primary_role
      FROM public.user_roles ur_inner
      WHERE ur_inner.user_id = p.id
      ORDER BY
        CASE ur_inner.role
          WHEN 'super_admin' THEN 1
          WHEN 'admin' THEN 2
          WHEN 'tech_lead' THEN 3
          WHEN 'business_lead' THEN 4
          WHEN 'clinical_reviewer' THEN 5
          WHEN 'support_agent' THEN 6
          ELSE 99
        END ASC
      LIMIT 1
    ) ur ON true
    LEFT JOIN public.coin_balances cb ON cb.user_id = p.id
    LEFT JOIN LATERAL (
      SELECT
        s.id,
        s.expires_at,
        t.slug AS tier_slug,
        t.name AS tier_name
      FROM public.subscriptions s
      JOIN public.subscription_tiers t ON t.id = s.tier_id
      WHERE s.user_id = p.id
        AND s.status = 'active'
        AND (s.expires_at IS NULL OR s.expires_at > now())
        AND t.slug <> 'free'
      ORDER BY s.created_at DESC
      LIMIT 1
    ) sub ON true
  ),
  filtered AS (
    SELECT *
    FROM base_users b
    WHERE (
      v_search_raw = ''
      OR b.id::text ILIKE v_search_like ESCAPE '\'
      OR COALESCE(b.full_name, '') ILIKE v_search_like ESCAPE '\'
      OR COALESCE(b.username, '') ILIKE v_search_like ESCAPE '\'
    )
    AND (
      v_tier = 'ALL'
      OR (v_tier = 'PRO' AND lower(b.tier_slug) IN ('premium', 'pro'))
      OR (v_tier = 'GLOW' AND lower(b.tier_slug) = 'glow')
      OR (v_tier = 'FREE' AND lower(b.tier_slug) NOT IN ('premium', 'pro', 'glow'))
    )
    AND (
      v_role = 'ALL'
      OR (v_role = 'CUSTOMER' AND b.role IS NULL)
      OR (v_role = 'ADMIN' AND b.role IS NOT NULL)
      OR (v_role = 'STAFF' AND b.role IS NOT NULL)
      OR (v_role = 'SUPER' AND b.role IN ('super_admin', 'admin'))
      OR (v_role = 'TECH' AND b.role = 'tech_lead')
      OR (v_role = 'BUSINESS' AND b.role = 'business_lead')
      OR (v_role = 'SUPPORT' AND b.role = 'support_agent')
      OR (v_role = 'CLINICAL' AND b.role = 'clinical_reviewer')
      OR upper(COALESCE(b.role, '')) = v_role
    )
  )
  SELECT
    (SELECT count(*) FROM filtered),
    COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object(
          'id', paged.id,
          'full_name', paged.full_name,
          'username', paged.username,
          'created_at', paged.created_at,
          'role', paged.role,
          'balance', paged.balance,
          'tier_slug', paged.tier_slug,
          'tier_name', paged.tier_name,
          'is_sub_active', paged.is_sub_active,
          'expires_at', paged.expires_at
        )
        ORDER BY paged.created_at DESC
      )
      FROM (
        SELECT *
        FROM filtered
        ORDER BY created_at DESC
        LIMIT v_limit
        OFFSET v_offset
      ) paged
    ), '[]'::jsonb),
    (
      SELECT jsonb_build_object(
        'total_users', count(*),
        'active_subscribers', count(*) FILTER (WHERE is_sub_active),
        'glow_subscribers', count(*) FILTER (WHERE is_sub_active AND lower(tier_slug) = 'glow'),
        'pro_subscribers', count(*) FILTER (WHERE is_sub_active AND lower(tier_slug) IN ('premium', 'pro')),
        'staff_count', count(*) FILTER (WHERE role IS NOT NULL),
        'total_credits_circulating', COALESCE(sum(balance), 0)
      )
      FROM base_users
    )
  INTO v_total_count, v_items, v_kpis;

  RETURN jsonb_build_object(
    'items', v_items,
    'total_count', v_total_count,
    'limit', v_limit,
    'offset', v_offset,
    'kpis', v_kpis
  );
END;
$$;

REVOKE ALL ON FUNCTION public.cs_list_customers(text, text, text, integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cs_list_customers(text, text, text, integer, integer) TO authenticated, service_role;

-- 6b. [ADM-06] & [ADM-16] Sanitized AI Telemetry Logs RPC (Zero input/output prompt leakage, joins ai_feedback)
CREATE OR REPLACE FUNCTION public.admin_get_ai_request_logs(
  p_limit              integer DEFAULT 100,
  p_offset             integer DEFAULT 0,
  p_status             text DEFAULT 'all',
  p_feature_slug       text DEFAULT 'all',
  p_search             text DEFAULT NULL,
  p_include_background boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_limit        integer := LEAST(GREATEST(COALESCE(p_limit, 100), 1), 200);
  v_offset       integer := GREATEST(COALESCE(p_offset, 0), 0);
  v_status       text := lower(trim(COALESCE(p_status, 'all')));
  v_feature_slug text := lower(trim(COALESCE(p_feature_slug, 'all')));
  v_search_raw   text := trim(COALESCE(p_search, ''));
  v_search_like  text;
  v_total_count  integer := 0;
  v_items        jsonb := '[]'::jsonb;
  v_summary      jsonb;
BEGIN
  IF NOT public.has_ai_hub_role() THEN
    RAISE EXCEPTION 'Akses ditolak: hanya AI Hub Staff (Tech Lead / Clinical Reviewer / Super Admin) yang berhak melihat telemetri AI';
  END IF;

  IF v_search_raw <> '' THEN
    v_search_like := '%' || replace(replace(replace(v_search_raw, '\', '\\'), '%', '\%'), '_', '\_') || '%';
  END IF;

  WITH base_logs AS (
    SELECT
      l.id,
      l.feature_id,
      f.slug AS feature_slug,
      f.name AS feature_name,
      l.prompt_version_id,
      pv.version AS prompt_version,
      l.model_config_id,
      mc.provider AS model_provider,
      mc.model_name AS model_name,
      l.provider_id,
      l.tokens_used,
      l.input_tokens,
      l.output_tokens,
      l.latency_ms,
      l.cost_usd,
      l.status,
      l.created_at,
      (COALESCE(l.input_summary, '') LIKE '[BG:%') AS is_background_job,
      CASE
        WHEN COALESCE(l.input_summary, '') LIKE '[BG:%' THEN 'background'
        WHEN COALESCE(l.input_summary, '') LIKE '[ADMIN:%' THEN 'admin_probe'
        ELSE 'user_request'
      END AS job_tag,
      fb.feedback,
      jsonb_strip_nulls(
        jsonb_build_object(
          'error_code', l.raw_output->>'error_code',
          'credit_status', l.raw_output->>'credit_status',
          'http_status', l.raw_output->'provider_details'->>'httpStatus',
          'provider_code', l.raw_output->'provider_details'->>'providerCode',
          'model_used', COALESCE(l.raw_output->'provider_details'->>'modelUsed', mc.model_name),
          'provider_message', CASE
            WHEN l.status = 'error' THEN left(
              COALESCE(
                l.raw_output->'provider_details'->>'providerMessage',
                l.raw_output->'provider_details'->>'message',
                ''
              ),
              300
            )
            ELSE NULL
          END,
          'background_enrichments', l.raw_output->'background_enrichments'
        )
      ) AS diagnostics
    FROM public.ai_request_logs l
    LEFT JOIN public.ai_features f ON f.id = l.feature_id
    LEFT JOIN public.model_configs mc ON mc.id = l.model_config_id
    LEFT JOIN public.prompt_versions pv ON pv.id = l.prompt_version_id
    LEFT JOIN LATERAL (
      SELECT af.feedback
      FROM public.ai_feedback af
      WHERE af.log_id = l.id
      ORDER BY af.created_at DESC
      LIMIT 1
    ) fb ON true
    WHERE (p_include_background OR COALESCE(l.input_summary, '') NOT LIKE '[BG:%')
  ),
  filtered AS (
    SELECT *
    FROM base_logs b
    WHERE (v_status = 'all' OR lower(b.status) = v_status)
      AND (v_feature_slug = 'all' OR lower(COALESCE(b.feature_slug, '')) = v_feature_slug)
      AND (
        v_search_raw = ''
        OR b.id::text ILIKE v_search_like ESCAPE '\'
        OR COALESCE(b.feature_slug, '') ILIKE v_search_like ESCAPE '\'
        OR COALESCE(b.feature_name, '') ILIKE v_search_like ESCAPE '\'
        OR COALESCE(b.model_name, '') ILIKE v_search_like ESCAPE '\'
        OR COALESCE(b.provider_id, b.model_provider, '') ILIKE v_search_like ESCAPE '\'
        OR COALESCE(b.diagnostics->>'error_code', '') ILIKE v_search_like ESCAPE '\'
      )
  )
  SELECT
    (SELECT count(*) FROM filtered),
    COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object(
          'id', paged.id,
          'feature_id', paged.feature_id,
          'feature_slug', paged.feature_slug,
          'feature_name', paged.feature_name,
          'prompt_version_id', paged.prompt_version_id,
          'prompt_version', paged.prompt_version,
          'model_config_id', paged.model_config_id,
          'model_provider', paged.model_provider,
          'model_name', paged.model_name,
          'provider_id', paged.provider_id,
          'tokens_used', paged.tokens_used,
          'input_tokens', paged.input_tokens,
          'output_tokens', paged.output_tokens,
          'latency_ms', paged.latency_ms,
          'cost_usd', paged.cost_usd,
          'status', paged.status,
          'feedback', paged.feedback,
          'is_background_job', paged.is_background_job,
          'job_tag', paged.job_tag,
          'diagnostics', paged.diagnostics,
          'created_at', paged.created_at
        )
        ORDER BY paged.created_at DESC
      )
      FROM (
        SELECT *
        FROM filtered
        ORDER BY created_at DESC
        LIMIT v_limit
        OFFSET v_offset
      ) paged
    ), '[]'::jsonb),
    (
      SELECT jsonb_build_object(
        'total_matching', count(*),
        'success_count', count(*) FILTER (WHERE status = 'success'),
        'error_count', count(*) FILTER (WHERE status = 'error'),
        'avg_latency_ms', ROUND(COALESCE(avg(latency_ms) FILTER (WHERE status = 'success' AND latency_ms > 0), 0)),
        'total_tokens', COALESCE(sum(COALESCE(tokens_used, 0)), 0),
        'total_input_tokens', COALESCE(sum(COALESCE(input_tokens, 0)), 0),
        'total_output_tokens', COALESCE(sum(COALESCE(output_tokens, 0)), 0),
        'total_cost_usd', COALESCE(sum(COALESCE(cost_usd, 0)), 0)
      )
      FROM filtered
    )
  INTO v_total_count, v_items, v_summary;

  RETURN jsonb_build_object(
    'items', v_items,
    'total_count', v_total_count,
    'limit', v_limit,
    'offset', v_offset,
    'summary', v_summary
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_ai_request_logs(integer, integer, text, text, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_get_ai_request_logs(integer, integer, text, text, text, boolean) TO authenticated, service_role;

-- 6c. [ADM-03] & [ADM-10] Full Server-Side Financial & Treasury Aggregation RPC
CREATE OR REPLACE FUNCTION public.get_admin_financial_summary(
  p_start      timestamptz DEFAULT NULL,
  p_end        timestamptz DEFAULT NULL,
  p_prev_start timestamptz DEFAULT NULL,
  p_prev_end   timestamptz DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_wac_rate_idr      numeric := 16000.00;
  v_wac_rate_source   text := 'fallback_default';
  v_curr_metrics      jsonb;
  v_prev_metrics      jsonb := NULL;
  v_feature_breakdown jsonb := '[]'::jsonb;
  v_provider_runway   jsonb := '[]'::jsonb;
  v_daily_series      jsonb := '[]'::jsonb;
  v_series_start      timestamptz;
  v_series_end        timestamptz;
BEGIN
  IF NOT public.has_business_role() THEN
    RAISE EXCEPTION 'Akses ditolak: hanya Business Lead atau Super Admin yang dapat mengakses agregasi finansial';
  END IF;

  -- Global WAC rate strictly from USD-credited deposits (token deposits excluded per Invariant 17 / [ADM-10])
  SELECT
    CASE
      WHEN COALESCE(sum(credited_amount_usd), 0) > 0 AND COALESCE(sum(amount_paid_idr), 0) > 0
        THEN ROUND(sum(amount_paid_idr) / sum(credited_amount_usd), 2)
      ELSE 16000.00
    END,
    CASE
      WHEN COALESCE(sum(credited_amount_usd), 0) > 0 AND COALESCE(sum(amount_paid_idr), 0) > 0
        THEN 'deposits'
      ELSE 'fallback_default'
    END
  INTO v_wac_rate_idr, v_wac_rate_source
  FROM public.provider_deposits
  WHERE credited_amount_usd > 0;

  -- Current period cash revenue, accrual AI consumption & treasury deposits
  SELECT jsonb_build_object(
    'revenue_idr', COALESCE((
      SELECT sum(COALESCE(total_amount_idr, amount_idr, 0))
      FROM public.tripay_invoices
      WHERE status = 'PAID'
        AND (p_start IS NULL OR COALESCE(paid_at, created_at) >= p_start)
        AND (p_end IS NULL OR COALESCE(paid_at, created_at) <= p_end)
    ), 0),
    'paid_invoices_count', COALESCE((
      SELECT count(*)
      FROM public.tripay_invoices
      WHERE status = 'PAID'
        AND (p_start IS NULL OR COALESCE(paid_at, created_at) >= p_start)
        AND (p_end IS NULL OR COALESCE(paid_at, created_at) <= p_end)
    ), 0),
    'cost_usd', COALESCE(ai.cost_usd, 0),
    'total_calls', COALESCE(ai.total_calls, 0),
    'total_tokens', COALESCE(ai.total_tokens, 0),
    'input_tokens', COALESCE(ai.input_tokens, 0),
    'output_tokens', COALESCE(ai.output_tokens, 0),
    'deposit_paid_idr', COALESCE(dep.deposit_paid_idr, 0),
    'deposit_credited_usd', COALESCE(dep.deposit_credited_usd, 0),
    'deposit_credited_tokens', COALESCE(dep.deposit_credited_tokens, 0),
    'deposits_count', COALESCE(dep.deposits_count, 0)
  )
  INTO v_curr_metrics
  FROM (
    SELECT
      COALESCE(sum(COALESCE(cost_usd, 0)), 0) AS cost_usd,
      count(*) AS total_calls,
      COALESCE(sum(COALESCE(tokens_used, 0)), 0) AS total_tokens,
      COALESCE(sum(COALESCE(input_tokens, 0)), 0) AS input_tokens,
      COALESCE(sum(COALESCE(output_tokens, 0)), 0) AS output_tokens
    FROM public.ai_request_logs
    WHERE status = 'success'
      AND (p_start IS NULL OR created_at >= p_start)
      AND (p_end IS NULL OR created_at <= p_end)
  ) ai
  CROSS JOIN (
    SELECT
      COALESCE(sum(amount_paid_idr), 0) AS deposit_paid_idr,
      COALESCE(sum(COALESCE(credited_amount_usd, 0)), 0) AS deposit_credited_usd,
      COALESCE(sum(COALESCE(credited_tokens, 0)), 0) AS deposit_credited_tokens,
      count(*) AS deposits_count
    FROM public.provider_deposits
    WHERE (p_start IS NULL OR deposited_at >= p_start)
      AND (p_end IS NULL OR deposited_at <= p_end)
  ) dep;

  -- Comparison period metrics (NULL when unbounded)
  IF p_prev_start IS NOT NULL AND p_prev_end IS NOT NULL THEN
    SELECT jsonb_build_object(
      'revenue_idr', COALESCE((
        SELECT sum(COALESCE(total_amount_idr, amount_idr, 0))
        FROM public.tripay_invoices
        WHERE status = 'PAID'
          AND COALESCE(paid_at, created_at) >= p_prev_start
          AND COALESCE(paid_at, created_at) <= p_prev_end
      ), 0),
      'paid_invoices_count', COALESCE((
        SELECT count(*)
        FROM public.tripay_invoices
        WHERE status = 'PAID'
          AND COALESCE(paid_at, created_at) >= p_prev_start
          AND COALESCE(paid_at, created_at) <= p_prev_end
      ), 0),
      'cost_usd', COALESCE(ai.cost_usd, 0),
      'total_calls', COALESCE(ai.total_calls, 0),
      'total_tokens', COALESCE(ai.total_tokens, 0),
      'input_tokens', COALESCE(ai.input_tokens, 0),
      'output_tokens', COALESCE(ai.output_tokens, 0),
      'deposit_paid_idr', COALESCE(dep.deposit_paid_idr, 0),
      'deposit_credited_usd', COALESCE(dep.deposit_credited_usd, 0),
      'deposit_credited_tokens', COALESCE(dep.deposit_credited_tokens, 0),
      'deposits_count', COALESCE(dep.deposits_count, 0)
    )
    INTO v_prev_metrics
    FROM (
      SELECT
        COALESCE(sum(COALESCE(cost_usd, 0)), 0) AS cost_usd,
        count(*) AS total_calls,
        COALESCE(sum(COALESCE(tokens_used, 0)), 0) AS total_tokens,
        COALESCE(sum(COALESCE(input_tokens, 0)), 0) AS input_tokens,
        COALESCE(sum(COALESCE(output_tokens, 0)), 0) AS output_tokens
      FROM public.ai_request_logs
      WHERE status = 'success'
        AND created_at >= p_prev_start
        AND created_at <= p_prev_end
    ) ai
    CROSS JOIN (
      SELECT
        COALESCE(sum(amount_paid_idr), 0) AS deposit_paid_idr,
        COALESCE(sum(COALESCE(credited_amount_usd, 0)), 0) AS deposit_credited_usd,
        COALESCE(sum(COALESCE(credited_tokens, 0)), 0) AS deposit_credited_tokens,
        count(*) AS deposits_count
      FROM public.provider_deposits
      WHERE deposited_at >= p_prev_start
        AND deposited_at <= p_prev_end
    ) dep;
  END IF;

  -- Per-feature cost & token breakdown in current window
  SELECT COALESCE(jsonb_agg(sub ORDER BY sub.slug), '[]'::jsonb)
  INTO v_feature_breakdown
  FROM (
    SELECT
      f.id AS feature_id,
      f.slug,
      f.name,
      f.credit_cost,
      count(l.id) AS calls,
      COALESCE(sum(COALESCE(l.tokens_used, 0)), 0) AS total_tokens,
      COALESCE(min(l.tokens_used) FILTER (WHERE l.tokens_used > 0), 0) AS min_tokens,
      COALESCE(max(l.tokens_used), 0) AS max_tokens,
      COALESCE(sum(COALESCE(l.input_tokens, 0)), 0) AS input_tokens,
      COALESCE(sum(COALESCE(l.output_tokens, 0)), 0) AS output_tokens,
      COALESCE(sum(COALESCE(l.cost_usd, 0)), 0) AS cost_usd
    FROM public.ai_features f
    LEFT JOIN public.ai_request_logs l
      ON l.feature_id = f.id
     AND l.status = 'success'
     AND (p_start IS NULL OR l.created_at >= p_start)
     AND (p_end IS NULL OR l.created_at <= p_end)
    WHERE f.is_active = true
    GROUP BY f.id, f.slug, f.name, f.credit_cost
  ) sub;

  -- Multi-provider balance & 7d / 30d burn rates (strict USD vs Token separation)
  SELECT COALESCE(jsonb_agg(sub ORDER BY sub.provider_name), '[]'::jsonb)
  INTO v_provider_runway
  FROM (
    WITH dep_all AS (
      SELECT
        provider_id,
        sum(amount_paid_idr) AS total_paid_idr,
        sum(COALESCE(credited_amount_usd, 0)) AS total_credited_usd,
        sum(COALESCE(credited_tokens, 0)) AS total_credited_tokens,
        min(deposited_at) AS first_deposited_at,
        sum(amount_paid_idr) FILTER (WHERE credited_amount_usd > 0) AS usd_paid_idr,
        sum(credited_amount_usd) FILTER (WHERE credited_amount_usd > 0) AS usd_credited_only
      FROM public.provider_deposits
      GROUP BY provider_id
    ),
    usage_since_dep AS (
      SELECT
        l.provider_id,
        sum(COALESCE(l.cost_usd, 0)) AS total_cost_usd,
        sum(COALESCE(l.tokens_used, 0)) AS total_tokens_used
      FROM public.ai_request_logs l
      LEFT JOIN dep_all d ON d.provider_id = l.provider_id
      WHERE l.provider_id IS NOT NULL
        AND l.status = 'success'
        AND (d.first_deposited_at IS NULL OR l.created_at >= d.first_deposited_at)
      GROUP BY l.provider_id
    ),
    burn_stats AS (
      SELECT
        provider_id,
        count(*) AS calls_total,
        COALESCE(sum(COALESCE(cost_usd, 0)) FILTER (WHERE created_at >= now() - interval '7 days'), 0) AS burn_7d_usd,
        COALESCE(sum(COALESCE(tokens_used, 0)) FILTER (WHERE created_at >= now() - interval '7 days'), 0) AS burn_7d_tokens,
        count(*) FILTER (WHERE created_at >= now() - interval '7 days') AS burn_7d_calls,
        COALESCE(sum(COALESCE(cost_usd, 0)) FILTER (WHERE created_at >= now() - interval '30 days'), 0) AS burn_30d_usd,
        COALESCE(sum(COALESCE(tokens_used, 0)) FILTER (WHERE created_at >= now() - interval '30 days'), 0) AS burn_30d_tokens,
        count(*) FILTER (WHERE created_at >= now() - interval '30 days') AS burn_30d_calls
      FROM public.ai_request_logs
      WHERE provider_id IS NOT NULL
        AND status = 'success'
      GROUP BY provider_id
    )
    SELECT
      p.id AS provider_id,
      p.name AS provider_name,
      p.category,
      p.billing_type,
      p.currency,
      COALESCE(da.total_paid_idr, 0) AS total_paid_idr,
      COALESCE(da.total_credited_usd, 0) AS total_credited_usd,
      COALESCE(da.total_credited_tokens, 0) AS total_credited_tokens,
      COALESCE(usd.total_cost_usd, 0) AS total_cost_usd,
      COALESCE(usd.total_tokens_used, 0) AS total_tokens_used,
      CASE
        WHEN p.billing_type = 'prepaid_usd'
          THEN COALESCE(da.total_credited_usd, 0) - COALESCE(usd.total_cost_usd, 0)
        ELSE NULL
      END AS remaining_usd,
      CASE
        WHEN p.billing_type = 'prepaid_tokens'
          THEN COALESCE(da.total_credited_tokens, 0) - COALESCE(usd.total_tokens_used, 0)
        ELSE NULL
      END AS remaining_tokens,
      CASE
        WHEN COALESCE(da.usd_credited_only, 0) > 0 AND COALESCE(da.usd_paid_idr, 0) > 0
          THEN ROUND(da.usd_paid_idr / da.usd_credited_only, 2)
        ELSE NULL
      END AS average_effective_rate_idr,
      COALESCE(bs.calls_total, 0) AS calls_total,
      COALESCE(bs.burn_7d_usd, 0) AS burn_7d_usd,
      COALESCE(bs.burn_7d_tokens, 0) AS burn_7d_tokens,
      COALESCE(bs.burn_7d_calls, 0) AS burn_7d_calls,
      COALESCE(bs.burn_30d_usd, 0) AS burn_30d_usd,
      COALESCE(bs.burn_30d_tokens, 0) AS burn_30d_tokens,
      COALESCE(bs.burn_30d_calls, 0) AS burn_30d_calls
    FROM public.ai_providers p
    LEFT JOIN dep_all da ON da.provider_id = p.id
    LEFT JOIN usage_since_dep usd ON usd.provider_id = p.id
    LEFT JOIN burn_stats bs ON bs.provider_id = p.id
    WHERE p.is_active = true
  ) sub;

  -- Daily WIB series for chart (capped safely for unbounded view)
  v_series_end := COALESCE(p_end, now());
  v_series_start := GREATEST(COALESCE(p_start, v_series_end - interval '90 days'), v_series_end - interval '365 days');

  SELECT COALESCE(jsonb_agg(sub ORDER BY sub.date), '[]'::jsonb)
  INTO v_daily_series
  FROM (
    WITH days AS (
      SELECT generate_series(
        (v_series_start AT TIME ZONE 'Asia/Jakarta')::date,
        (v_series_end AT TIME ZONE 'Asia/Jakarta')::date,
        interval '1 day'
      )::date AS day_wib
    ),
    rev AS (
      SELECT
        (COALESCE(paid_at, created_at) AT TIME ZONE 'Asia/Jakarta')::date AS day_wib,
        sum(COALESCE(total_amount_idr, amount_idr, 0)) AS revenue_idr
      FROM public.tripay_invoices
      WHERE status = 'PAID'
        AND COALESCE(paid_at, created_at) >= v_series_start
        AND COALESCE(paid_at, created_at) <= v_series_end
      GROUP BY 1
    ),
    ai_day AS (
      SELECT
        (created_at AT TIME ZONE 'Asia/Jakarta')::date AS day_wib,
        sum(COALESCE(cost_usd, 0)) AS cost_usd,
        count(*) AS calls
      FROM public.ai_request_logs
      WHERE status = 'success'
        AND created_at >= v_series_start
        AND created_at <= v_series_end
      GROUP BY 1
    ),
    dep_day AS (
      SELECT
        (deposited_at AT TIME ZONE 'Asia/Jakarta')::date AS day_wib,
        sum(amount_paid_idr) AS deposits_idr
      FROM public.provider_deposits
      WHERE deposited_at >= v_series_start
        AND deposited_at <= v_series_end
      GROUP BY 1
    )
    SELECT
      to_char(d.day_wib, 'YYYY-MM-DD') AS date,
      COALESCE(r.revenue_idr, 0) AS revenue_idr,
      COALESCE(a.cost_usd, 0) AS cost_usd,
      COALESCE(dp.deposits_idr, 0) AS deposits_idr,
      COALESCE(a.calls, 0) AS calls
    FROM days d
    LEFT JOIN rev r ON r.day_wib = d.day_wib
    LEFT JOIN ai_day a ON a.day_wib = d.day_wib
    LEFT JOIN dep_day dp ON dp.day_wib = d.day_wib
  ) sub;

  RETURN jsonb_build_object(
    'wac_rate_idr', v_wac_rate_idr,
    'wac_rate_source', v_wac_rate_source,
    'window', jsonb_build_object(
      'start', p_start,
      'end', p_end,
      'prev_start', p_prev_start,
      'prev_end', p_prev_end
    ),
    'current', v_curr_metrics,
    'previous', v_prev_metrics,
    'feature_breakdown', v_feature_breakdown,
    'provider_runway', v_provider_runway,
    'daily_series', v_daily_series
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_admin_financial_summary(timestamptz, timestamptz, timestamptz, timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_admin_financial_summary(timestamptz, timestamptz, timestamptz, timestamptz) TO authenticated, service_role;

-- 6d. [ADM-08] Server-Side 24h System Health Telemetry Aggregate RPC
CREATE OR REPLACE FUNCTION public.admin_get_health_telemetry_24h()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_since            timestamptz := now() - interval '24 hours';
  v_total_calls      integer := 0;
  v_success_calls    integer := 0;
  v_error_calls      integer := 0;
  v_no_face_calls    integer := 0;
  v_no_quota_calls   integer := 0;
  v_avg_latency_ms   integer := 0;
  v_paid_invoices    integer := 0;
  v_unpaid_invoices  integer := 0;
  v_active_models    integer := 0;
  v_cache_entries    integer := 0;
  v_latest_ai_log    jsonb := NULL;
BEGIN
  IF COALESCE(current_setting('request.jwt.claim.role', true), '') <> 'service_role'
     AND NOT public.has_tech_config_role()
     AND NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'Akses ditolak: hanya Tech Lead / Super Admin atau service_role yang dapat membaca telemetri sistem';
  END IF;

  SELECT
    count(*),
    count(*) FILTER (WHERE status = 'success'),
    count(*) FILTER (WHERE status = 'error'),
    count(*) FILTER (WHERE status = 'rejected_no_face'),
    count(*) FILTER (WHERE status = 'rejected_no_quota'),
    ROUND(COALESCE(avg(latency_ms) FILTER (WHERE status = 'success' AND latency_ms > 0), 0))::integer
  INTO
    v_total_calls,
    v_success_calls,
    v_error_calls,
    v_no_face_calls,
    v_no_quota_calls,
    v_avg_latency_ms
  FROM public.ai_request_logs
  WHERE created_at >= v_since
    AND COALESCE(input_summary, '') NOT LIKE '[BG:%';

  SELECT jsonb_build_object(
    'status', l.status,
    'latency_ms', l.latency_ms,
    'provider_id', COALESCE(l.provider_id, mc.provider),
    'model_name', mc.model_name,
    'created_at', l.created_at
  )
  INTO v_latest_ai_log
  FROM public.ai_request_logs l
  LEFT JOIN public.model_configs mc ON mc.id = l.model_config_id
  WHERE COALESCE(l.input_summary, '') NOT LIKE '[BG:%'
  ORDER BY l.created_at DESC
  LIMIT 1;

  SELECT
    count(*) FILTER (WHERE status = 'PAID' AND COALESCE(paid_at, updated_at) >= v_since),
    count(*) FILTER (WHERE status = 'UNPAID' AND created_at >= v_since)
  INTO v_paid_invoices, v_unpaid_invoices
  FROM public.tripay_invoices;

  SELECT count(*) INTO v_active_models
  FROM public.model_configs
  WHERE is_active = true;

  SELECT count(*) INTO v_cache_entries
  FROM public.skincluv_knowledge_cache
  WHERE expires_at > now();

  RETURN jsonb_build_object(
    'window_hours', 24,
    'total_ai_calls', v_total_calls,
    'success_calls', v_success_calls,
    'error_calls', v_error_calls,
    'rejected_no_face_calls', v_no_face_calls,
    'rejected_no_quota_calls', v_no_quota_calls,
    'success_rate', CASE
      WHEN v_total_calls > 0 THEN ROUND((v_success_calls::numeric / v_total_calls) * 100, 1)
      ELSE NULL
    END,
    'avg_latency_ms', v_avg_latency_ms,
    'latest_ai_log', v_latest_ai_log,
    'paid_invoices_24h', v_paid_invoices,
    'unpaid_invoices_24h', v_unpaid_invoices,
    'active_models', v_active_models,
    'search_cache_entries', v_cache_entries
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_health_telemetry_24h() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_get_health_telemetry_24h() TO authenticated, service_role;
