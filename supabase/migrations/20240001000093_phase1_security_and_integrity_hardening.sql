-- ==============================================================================
-- Migration 093: Phase 1 Security, Integrity, UU PDP & Performance Hardening
-- Idempotent migration closing all P0, P1 SQL, and P2 DB findings from Phase 1
-- Audit (Brief 028 / 2026-12-12-database-security-phase1-db-audit.md).
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. [DB-01 / P0] Fix admin_adjust_user_coins runtime crash (080 -> 004 schema)
-- ------------------------------------------------------------------------------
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
  v_new_balance       integer;
  v_caller_authorized boolean;
  v_old_balance       integer;
  v_reason_clean      text;
BEGIN
  -- 1. Otorisasi pemanggil (Admin atau Support Agent)
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role IN ('admin', 'super_admin', 'tech_lead', 'business_lead', 'support_agent')
  ) INTO v_caller_authorized;

  IF NOT v_caller_authorized THEN
    v_caller_authorized := public.is_admin();
  END IF;

  IF NOT v_caller_authorized THEN
    RAISE EXCEPTION 'Akses ditolak: hanya staf terotorisasi yang dapat menyesuaikan AI Credits';
  END IF;

  -- 2. Validasi target pengguna (dikembalikan dari 073)
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_target_user_id) THEN
    RAISE EXCEPTION 'User tidak ditemukan';
  END IF;

  v_reason_clean := COALESCE(NULLIF(trim(p_reason), ''), 'Admin Adjustment');

  -- 3. Kunci baris saldo awal untuk mencegah race condition
  SELECT balance INTO v_old_balance
  FROM public.coin_balances
  WHERE user_id = p_target_user_id
  FOR UPDATE;

  IF v_old_balance IS NULL THEN
    v_old_balance := 0;
  END IF;

  -- 4. Upsert saldo AI Credits
  INSERT INTO public.coin_balances (user_id, balance, updated_at)
  VALUES (p_target_user_id, GREATEST(0, p_amount), now())
  ON CONFLICT (user_id)
  DO UPDATE SET
    balance = GREATEST(0, public.coin_balances.balance + p_amount),
    updated_at = now()
  RETURNING balance INTO v_new_balance;

  -- 5. Catat ke immutable ledger dengan kolom aktual coin_transactions (004)
  INSERT INTO public.coin_transactions (
    user_id,
    amount,
    type,
    notes,
    created_at
  ) VALUES (
    p_target_user_id,
    p_amount,
    'admin_adjustment',
    v_reason_clean,
    now()
  );

  -- 6. Rekam audit log admin
  PERFORM public.record_admin_audit_log(
    'ADJUST_CREDITS',
    'coin_balances',
    p_target_user_id::text,
    jsonb_build_object(
      'amount', p_amount,
      'reason', v_reason_clean,
      'previous_balance', v_old_balance,
      'new_balance', v_new_balance
    )
  );

  RETURN v_new_balance;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_adjust_user_coins(uuid, integer, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_adjust_user_coins(uuid, integer, text) TO authenticated, service_role;

-- ------------------------------------------------------------------------------
-- 2. [DB-02 / P0] Fix track_profile_completion (skin_type lives in skin_profiles)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.track_profile_completion()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id   uuid;
  v_profile   record;
  v_skin_type text;
  v_prof_m    record;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'UNAUTHORIZED');
  END IF;

  SELECT full_name, username INTO v_profile
  FROM public.profiles
  WHERE id = v_user_id;

  SELECT skin_type INTO v_skin_type
  FROM public.skin_profiles
  WHERE user_id = v_user_id AND is_active = true
  LIMIT 1;

  IF v_profile.full_name IS NOT NULL AND trim(v_profile.full_name) <> ''
     AND v_profile.username IS NOT NULL AND trim(v_profile.username) <> ''
     AND v_skin_type IS NOT NULL AND trim(v_skin_type) <> '' THEN

    SELECT id, target_count INTO v_prof_m
    FROM public.missions
    WHERE slug = 'complete_profile' AND is_active = true;

    IF FOUND THEN
      INSERT INTO public.user_missions (user_id, mission_id, current_count, last_activity)
      VALUES (v_user_id, v_prof_m.id, 1, now())
      ON CONFLICT (user_id, mission_id)
      DO UPDATE SET
        current_count = GREATEST(public.user_missions.current_count, 1),
        last_activity = now()
      WHERE public.user_missions.is_completed = false;
    END IF;

    RETURN jsonb_build_object('success', true, 'profile_completed', true);
  END IF;

  RETURN jsonb_build_object('success', false, 'profile_completed', false, 'message', 'Profil belum lengkap');
END;
$$;

REVOKE EXECUTE ON FUNCTION public.track_profile_completion() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.track_profile_completion() TO authenticated, service_role;

-- ------------------------------------------------------------------------------
-- 3. [SEC-01 & DB-07] Owner DELETE RLS for UU PDP Right to be Forgotten
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "clinical_memories_delete_own" ON public.user_clinical_memories;
CREATE POLICY "clinical_memories_delete_own"
  ON public.user_clinical_memories
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "ingredient_scans_delete_own" ON public.ingredient_scans;
CREATE POLICY "ingredient_scans_delete_own"
  ON public.ingredient_scans
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- ------------------------------------------------------------------------------
-- 4. [SEC-03 / P0] Close arbitrary UPDATE RLS on ai_request_logs
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "ai_logs_update_feedback" ON public.ai_request_logs;
REVOKE UPDATE ON public.ai_request_logs FROM anon, authenticated;

-- ------------------------------------------------------------------------------
-- 5. [DB-03 / P0] Repair chat_sessions & chat_messages replay + session-ownership RLS
-- ------------------------------------------------------------------------------
ALTER TABLE public.chat_sessions
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS last_activity timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.chat_messages
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE public.chat_messages
  ALTER COLUMN user_id SET DEFAULT auth.uid();

UPDATE public.chat_messages cm
SET user_id = cs.user_id
FROM public.chat_sessions cs
WHERE cm.session_id = cs.id
  AND cm.user_id IS NULL;

DROP POLICY IF EXISTS "chat_messages_select_own" ON public.chat_messages;
CREATE POLICY "chat_messages_select_own"
  ON public.chat_messages
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.chat_sessions s
      WHERE s.id = chat_messages.session_id
        AND s.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "chat_messages_insert_own" ON public.chat_messages;
CREATE POLICY "chat_messages_insert_own"
  ON public.chat_messages
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (user_id IS NULL OR user_id = auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.chat_sessions s
      WHERE s.id = chat_messages.session_id
        AND s.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "chat_messages_delete_own" ON public.chat_messages;
CREATE POLICY "chat_messages_delete_own"
  ON public.chat_messages
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.chat_sessions s
      WHERE s.id = chat_messages.session_id
        AND s.user_id = auth.uid()
    )
  );

-- ------------------------------------------------------------------------------
-- 6. [SEC-02 / P0] Harden tripay_invoices status & process_tripay_payment
-- ------------------------------------------------------------------------------
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN (
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.tripay_invoices'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%status%'
  ) LOOP
    EXECUTE 'ALTER TABLE public.tripay_invoices DROP CONSTRAINT IF EXISTS ' || quote_ident(r.conname);
  END LOOP;
END $$;

ALTER TABLE public.tripay_invoices
  ADD CONSTRAINT chk_tripay_invoices_status
  CHECK (status IN ('UNPAID', 'PAID', 'FAILED', 'REFUND', 'EXPIRED'));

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
  -- 1. Fast read invoice untuk mendapatkan user_id (bisa NULL jika user sudah hapus akun)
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

  -- 2. Advisory Lock per User atau merchant_ref jika user telah terhapus
  PERFORM pg_advisory_xact_lock(hashtextextended(COALESCE(v_user_id::text, p_merchant_ref), 0));

  -- 3. Kunci baris invoice dengan FOR UPDATE
  SELECT id, user_id, amount_idr, total_amount_idr, plan, status, reference
  INTO v_invoice
  FROM public.tripay_invoices
  WHERE merchant_ref = p_merchant_ref
  FOR UPDATE;

  -- 4. Idempotency Guard
  IF v_invoice.status = 'PAID' THEN
    RETURN jsonb_build_object(
      'success', true,
      'code', 'ALREADY_PAID',
      'message', 'Invoice sudah pernah diproses sebelumnya',
      'merchant_ref', p_merchant_ref
    );
  END IF;

  -- 5. Strict State Machine Guard: hanya status UNPAID yang boleh transisi ke PAID
  IF v_invoice.status <> 'UNPAID' THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'INVALID_INVOICE_STATUS',
      'message', 'Invoice tidak dalam status UNPAID (status saat ini: ' || COALESCE(v_invoice.status, 'UNKNOWN') || ')'
    );
  END IF;

  -- 6. Validasi Nominal Pembayaran
  v_expected_amount := COALESCE(v_invoice.total_amount_idr, v_invoice.amount_idr);
  IF p_amount_received < v_expected_amount THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'AMOUNT_MISMATCH',
      'message', 'Nominal yang diterima (' || p_amount_received || ') kurang dari tagihan (' || v_expected_amount || ')'
    );
  END IF;

  -- 7. Transisi status atomik invoice UNPAID -> PAID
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

  -- 8. Guard Dual-Track Deletion (Invarian 20): jika akun pengguna sudah dihapus, jangan crash
  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object(
      'success', true,
      'code', 'PAID_USER_DELETED',
      'merchant_ref', p_merchant_ref,
      'message', 'Invoice ditandai PAID; akun pengguna telah dihapus sehingga langganan tidak dibuat'
    );
  END IF;

  -- 9. Cari Subscription Tier target secara dinamis
  SELECT id, slug, name, price_idr
  INTO v_target_tier
  FROM public.subscription_tiers
  WHERE lower(slug) = lower(v_invoice.plan)
     OR lower(name) = lower(v_invoice.plan)
  LIMIT 1;

  IF v_target_tier IS NULL THEN
    SELECT id, slug, name, price_idr
    INTO v_target_tier
    FROM public.subscription_tiers
    WHERE slug = 'premium'
    LIMIT 1;
  END IF;

  IF v_target_tier IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'TIER_NOT_FOUND',
      'message', 'Subscription tier target tidak ditemukan'
    );
  END IF;

  -- 10. Kunci baris subscription user saat ini (TANPA JOIN agar bebas error 0A000)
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

  -- 11. Kalkulasi Masa Aktif Berbasis Harga DB Aktual (Anti-Hardcode & Anti-Division-By-Zero)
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

  -- 12. Upsert Entitlement Pass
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

  -- 13. Reset Kuota Pemakaian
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

-- ------------------------------------------------------------------------------
-- 7. [SEC-04 / P1] Prevent privilege escalation in admin_set_user_role
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_set_user_role(
  p_target_user_id uuid,
  p_role           text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_old_role        text;
  v_caller_is_super boolean;
  v_target_is_super boolean;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role IN ('super_admin', 'tech_lead', 'admin')
  ) THEN
    RAISE EXCEPTION 'Akses ditolak: hanya Super Admin atau Tech Lead yang dapat mengelola hak akses role';
  END IF;

  IF p_target_user_id = auth.uid() THEN
    RAISE EXCEPTION 'Tidak dapat mengubah hak akses akun Anda sendiri';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_target_user_id) THEN
    RAISE EXCEPTION 'Pengguna tidak ditemukan';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role IN ('super_admin', 'admin')
  ) INTO v_caller_is_super;

  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = p_target_user_id AND role IN ('super_admin', 'admin')
  ) INTO v_target_is_super;

  IF NOT v_caller_is_super AND (v_target_is_super OR COALESCE(p_role, '') IN ('super_admin', 'admin')) THEN
    RAISE EXCEPTION 'Akses ditolak: hanya Super Admin yang dapat menetapkan atau mencabut hak akses Super Admin';
  END IF;

  SELECT role INTO v_old_role FROM public.user_roles WHERE user_id = p_target_user_id LIMIT 1;

  IF p_role = 'customer' OR p_role IS NULL OR p_role = '' THEN
    DELETE FROM public.user_roles
    WHERE user_id = p_target_user_id;

    PERFORM public.record_admin_audit_log(
      'REVOKE_ROLE',
      'user_roles',
      p_target_user_id::text,
      jsonb_build_object('previous_role', v_old_role, 'new_role', 'customer')
    );

    RETURN true;
  ELSIF p_role IN ('admin', 'super_admin', 'tech_lead', 'business_lead', 'support_agent', 'clinical_reviewer') THEN
    DELETE FROM public.user_roles
    WHERE user_id = p_target_user_id;

    INSERT INTO public.user_roles (user_id, role, granted_by)
    VALUES (p_target_user_id, p_role, auth.uid());

    PERFORM public.record_admin_audit_log(
      'ASSIGN_ROLE',
      'user_roles',
      p_target_user_id::text,
      jsonb_build_object('previous_role', v_old_role, 'new_role', p_role)
    );

    RETURN true;
  ELSE
    RAISE EXCEPTION 'Role tidak dikenali: %', p_role;
  END IF;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_set_user_role(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_user_role(uuid, text) TO authenticated, service_role;

-- ------------------------------------------------------------------------------
-- 8. [SEC-05 / P1] Restrict internal SELECT RLS policies to admin only
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "market_corr_select" ON public.market_skin_product_correlations;

DROP POLICY IF EXISTS "prompt_versions_select_all" ON public.prompt_versions;
DROP POLICY IF EXISTS "prompt_versions_admin_select" ON public.prompt_versions;
CREATE POLICY "prompt_versions_admin_select"
  ON public.prompt_versions
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "model_configs_select_all" ON public.model_configs;
DROP POLICY IF EXISTS "model_configs_admin_select" ON public.model_configs;
CREATE POLICY "model_configs_admin_select"
  ON public.model_configs
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- ------------------------------------------------------------------------------
-- 9. [SEC-06 / P1] Harden deduct_quota (search_path, owner, expiry, limit=0)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.deduct_quota(
  p_user_id         uuid,
  p_feature_id      uuid,
  p_subscription_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_limit       integer;
  v_used        integer;
  v_tier_id     uuid;
  v_period_end  timestamptz;
BEGIN
  SELECT tier_id, quota_reset_at INTO v_tier_id, v_period_end
  FROM public.subscriptions
  WHERE id = p_subscription_id
    AND user_id = p_user_id
    AND status = 'active'
    AND (expires_at IS NULL OR expires_at > now())
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  SELECT monthly_limit INTO v_limit
  FROM public.quota_configs
  WHERE tier_id = v_tier_id AND feature_id = p_feature_id;

  IF NOT FOUND OR v_limit = 0 THEN
    RETURN false;
  END IF;

  IF v_limit = -1 THEN
    INSERT INTO public.quota_usage (user_id, feature_id, subscription_id, used_count, period_start, period_end)
    VALUES (p_user_id, p_feature_id, p_subscription_id, 1, now(), v_period_end)
    ON CONFLICT (user_id, feature_id, subscription_id)
    DO UPDATE SET used_count = public.quota_usage.used_count + 1;
    RETURN true;
  END IF;

  SELECT used_count INTO v_used
  FROM public.quota_usage
  WHERE user_id = p_user_id
    AND feature_id = p_feature_id
    AND subscription_id = p_subscription_id
  FOR UPDATE;

  IF NOT FOUND THEN
    INSERT INTO public.quota_usage (user_id, feature_id, subscription_id, used_count, period_start, period_end)
    VALUES (p_user_id, p_feature_id, p_subscription_id, 1, now(), v_period_end);
    RETURN true;
  END IF;

  IF v_used >= v_limit THEN
    RETURN false;
  END IF;

  UPDATE public.quota_usage
  SET used_count = used_count + 1
  WHERE user_id = p_user_id
    AND feature_id = p_feature_id
    AND subscription_id = p_subscription_id;

  RETURN true;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.deduct_quota(uuid, uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.deduct_quota(uuid, uuid, uuid) TO service_role;

-- ------------------------------------------------------------------------------
-- 10. [SEC-07 / P1] Fail-closed UU PDP consent in get_face_scan_chat_context
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_face_scan_chat_context(p_scan_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_scan    record;
  v_consent boolean;
  v_result  jsonb;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;

  SELECT (chatbot_scan_master_consent IS TRUE AND COALESCE(chatbot_face_scan_consent, true) IS TRUE)
  INTO v_consent
  FROM public.profiles
  WHERE id = v_user_id;

  IF v_consent IS NOT TRUE THEN
    RETURN jsonb_build_object(
      'allowed', false,
      'reason', 'User has disabled face scan context consent'
    );
  END IF;

  SELECT id, overall_score, skin_status_title, skin_type, skin_concerns, analysis_notes, created_at
  INTO v_scan
  FROM public.face_scans
  WHERE id = p_scan_id AND user_id = v_user_id;

  IF v_scan.id IS NULL THEN
    RETURN jsonb_build_object(
      'allowed', false,
      'reason', 'Scan not found or unauthorized'
    );
  END IF;

  v_result := jsonb_build_object(
    'allowed', true,
    'scan_id', v_scan.id,
    'scanned_at', v_scan.created_at,
    'skin_type', v_scan.skin_type,
    'overall_score', v_scan.overall_score,
    'status_title', COALESCE(v_scan.skin_status_title, 'Kondisi Kulit Terpantau'),
    'concerns', v_scan.skin_concerns,
    'summary_notes', v_scan.analysis_notes
  );

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.get_face_scan_chat_context(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_face_scan_chat_context(uuid) TO authenticated, service_role;

-- ------------------------------------------------------------------------------
-- 11. [DB-04 / P1] tripay_invoices.settled_by ON DELETE SET NULL + audit logs
-- ------------------------------------------------------------------------------
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN (
    SELECT tc.constraint_name
    FROM information_schema.table_constraints AS tc
    JOIN information_schema.key_column_usage AS kcu
      ON tc.constraint_name = kcu.constraint_name
      AND tc.table_schema = kcu.table_schema
    WHERE tc.constraint_type = 'FOREIGN KEY'
      AND tc.table_schema = 'public'
      AND tc.table_name = 'tripay_invoices'
      AND kcu.column_name = 'settled_by'
  ) LOOP
    EXECUTE 'ALTER TABLE public.tripay_invoices DROP CONSTRAINT IF EXISTS ' || quote_ident(r.constraint_name);
  END LOOP;
END $$;

ALTER TABLE public.tripay_invoices
  ADD CONSTRAINT fk_tripay_invoices_settled_by
  FOREIGN KEY (settled_by) REFERENCES public.profiles(id)
  ON DELETE SET NULL;

CREATE OR REPLACE FUNCTION public.admin_manual_settle_invoice(
  p_merchant_ref text,
  p_notes        text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_invoice         record;
  v_expected_amount integer;
  v_rpc_res         jsonb;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: Hanya admin yang berhak melakukan manual settlement.';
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
      admin_notes = p_notes,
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
      'notes', p_notes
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

REVOKE EXECUTE ON FUNCTION public.admin_manual_settle_invoice(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_manual_settle_invoice(text, text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.admin_manual_create_and_settle_pass(
  p_user_id uuid,
  p_plan    text,
  p_notes   text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_plan_clean   text := upper(trim(p_plan));
  v_amount       integer;
  v_merchant_ref text;
  v_tier         record;
  v_res          jsonb;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: Hanya admin yang berhak membuat transaksi pass manual.';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_user_id) THEN
    RETURN jsonb_build_object('success', false, 'message', 'Pengguna tidak ditemukan.');
  END IF;

  SELECT id, slug, name, price_idr
  INTO v_tier
  FROM public.subscription_tiers
  WHERE lower(slug) = lower(v_plan_clean)
     OR lower(name) = lower(v_plan_clean)
  LIMIT 1;

  IF v_tier IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Paket tier tidak valid.');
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
    p_notes,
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
      admin_notes = p_notes,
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
      'notes', p_notes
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

REVOKE EXECUTE ON FUNCTION public.admin_manual_create_and_settle_pass(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_manual_create_and_settle_pass(uuid, text, text) TO authenticated, service_role;

-- ------------------------------------------------------------------------------
-- 12. [DB-05 & DB-06 / P1] Drop 3-arg overload + WIB timezone + Invariant 19/23
-- ------------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.record_mission_progress(uuid, text, integer);

CREATE OR REPLACE FUNCTION public.record_mission_progress(
  p_user_id      uuid,
  p_action       text,
  p_count        integer DEFAULT 1,
  p_reference_id text    DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_normalized_action text;
  v_m                 record;
  v_um                record;
  v_is_expired        boolean;
  v_updated           boolean := false;
  v_today_wib         date := (now() AT TIME ZONE 'Asia/Jakarta')::date;
  v_week_wib          text := to_char(now() AT TIME ZONE 'Asia/Jakarta', 'IYYY_IW');
BEGIN
  IF p_action = 'face_analysis' THEN
    v_normalized_action := 'face_scan';
  ELSE
    v_normalized_action := p_action;
  END IF;

  IF p_reference_id IS NOT NULL AND trim(p_reference_id) <> '' THEN
    INSERT INTO public.mission_progress_events (user_id, action, reference_id)
    VALUES (p_user_id, v_normalized_action, p_reference_id)
    ON CONFLICT (user_id, action, reference_id) DO NOTHING;

    IF NOT FOUND THEN
      RETURN jsonb_build_object('success', true, 'status', 'idempotent_no_op');
    END IF;
  END IF;

  FOR v_m IN
    SELECT id, target_count, type, cooldown_hours
    FROM public.missions
    WHERE is_active = true AND (metadata->>'action' = v_normalized_action OR metadata->>'action' = p_action)
  LOOP
    SELECT current_count, is_completed, completed_at, last_activity
    INTO v_um
    FROM public.user_missions
    WHERE user_id = p_user_id AND mission_id = v_m.id
    FOR UPDATE;

    IF FOUND THEN
      v_is_expired := false;
      IF v_m.type = 'daily' THEN
        IF ((v_um.last_activity AT TIME ZONE 'Asia/Jakarta')::date < v_today_wib) OR
           (v_um.completed_at IS NOT NULL AND (v_um.completed_at AT TIME ZONE 'Asia/Jakarta')::date < v_today_wib) THEN
          v_is_expired := true;
        END IF;
      ELSIF v_m.type = 'weekly' THEN
        IF (to_char(COALESCE(v_um.completed_at, v_um.last_activity) AT TIME ZONE 'Asia/Jakarta', 'IYYY_IW') <> v_week_wib) OR
           (v_um.completed_at IS NOT NULL AND now() >= v_um.completed_at + (COALESCE(v_m.cooldown_hours, 144) || ' hours')::interval) THEN
          v_is_expired := true;
        END IF;
      END IF;

      IF v_normalized_action = 'chatbot' AND NOT v_is_expired AND v_um.last_activity IS NOT NULL THEN
        IF (now() - v_um.last_activity) < interval '60 seconds' THEN
          CONTINUE;
        END IF;
      END IF;

      IF v_is_expired THEN
        UPDATE public.user_missions
        SET current_count = LEAST(p_count, v_m.target_count),
            is_completed = false,
            completed_at = NULL,
            last_activity = now()
        WHERE user_id = p_user_id AND mission_id = v_m.id;
        v_updated := true;
      ELSIF v_um.is_completed = false THEN
        UPDATE public.user_missions
        SET current_count = LEAST(v_um.current_count + p_count, v_m.target_count),
            last_activity = now()
        WHERE user_id = p_user_id AND mission_id = v_m.id;
        v_updated := true;
      END IF;
    ELSE
      INSERT INTO public.user_missions (user_id, mission_id, current_count, last_activity, is_completed)
      VALUES (p_user_id, v_m.id, LEAST(p_count, v_m.target_count), now(), false);
      v_updated := true;
    END IF;
  END LOOP;

  RETURN jsonb_build_object('success', true, 'updated', v_updated);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.record_mission_progress(uuid, text, integer, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_mission_progress(uuid, text, integer, text) TO service_role;

CREATE OR REPLACE FUNCTION public.claim_mission(p_mission_slug text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id         uuid;
  v_mission         record;
  v_user_mission    record;
  v_str_ref         text;
  v_ref_id          uuid;
  v_already_claimed boolean;
  v_new_balance     integer;
  v_is_expired      boolean;
  v_now_wib         timestamp := now() AT TIME ZONE 'Asia/Jakarta';
  v_today_wib       date := (now() AT TIME ZONE 'Asia/Jakarta')::date;
  v_week_wib        text := to_char(now() AT TIME ZONE 'Asia/Jakarta', 'IYYY_IW');
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'UNAUTHORIZED', 'message', 'Pengguna belum terautentikasi');
  END IF;

  SELECT id, slug, name, coin_reward, target_count, type, cooldown_hours
  INTO v_mission
  FROM public.missions
  WHERE slug = p_mission_slug AND is_active = true;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'MISSION_NOT_FOUND', 'message', 'Misi tidak ditemukan atau non-aktif');
  END IF;

  SELECT current_count, is_completed, completed_at, last_activity
  INTO v_user_mission
  FROM public.user_missions
  WHERE user_id = v_user_id AND mission_id = v_mission.id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'PROGRESS_NOT_REACHED', 'message', 'Progres misi belum dimulai');
  END IF;

  v_is_expired := false;
  IF v_mission.type = 'daily' THEN
    IF ((v_user_mission.last_activity AT TIME ZONE 'Asia/Jakarta')::date < v_today_wib) OR
       (v_user_mission.completed_at IS NOT NULL AND (v_user_mission.completed_at AT TIME ZONE 'Asia/Jakarta')::date < v_today_wib) THEN
      v_is_expired := true;
    END IF;
  ELSIF v_mission.type = 'weekly' THEN
    IF (to_char(COALESCE(v_user_mission.completed_at, v_user_mission.last_activity) AT TIME ZONE 'Asia/Jakarta', 'IYYY_IW') <> v_week_wib) OR
       (v_user_mission.completed_at IS NOT NULL AND now() >= v_user_mission.completed_at + (COALESCE(v_mission.cooldown_hours, 144) || ' hours')::interval) THEN
      v_is_expired := true;
    END IF;
  END IF;

  IF v_is_expired THEN
    UPDATE public.user_missions
    SET current_count = 0, is_completed = false, completed_at = NULL, last_activity = now()
    WHERE user_id = v_user_id AND mission_id = v_mission.id;

    RETURN jsonb_build_object('success', false, 'error', 'PROGRESS_NOT_REACHED', 'message', 'Periode misi telah berganti. Silakan selesaikan target misi periode ini.');
  END IF;

  IF v_user_mission.is_completed AND NOT v_is_expired THEN
    RETURN jsonb_build_object('success', false, 'error', 'ALREADY_CLAIMED', 'message', 'Hadiah misi ini sudah pernah diklaim untuk periode ini');
  END IF;

  IF v_user_mission.current_count < v_mission.target_count THEN
    RETURN jsonb_build_object('success', false, 'error', 'PROGRESS_NOT_REACHED', 'message', 'Progres misi belum mencapai target');
  END IF;

  IF v_mission.type = 'daily' THEN
    v_str_ref := 'claim_' || v_mission.slug || '_' || to_char(v_now_wib, 'YYYYMMDD');
  ELSIF v_mission.type = 'weekly' THEN
    v_str_ref := 'claim_' || v_mission.slug || '_' || to_char(v_now_wib, 'IYYY"W"IW');
  ELSE
    v_str_ref := 'claim_' || v_mission.slug;
  END IF;
  v_ref_id := CAST(md5(v_str_ref) AS uuid);

  SELECT EXISTS(
    SELECT 1 FROM public.coin_transactions
    WHERE user_id = v_user_id AND reference_id = v_ref_id
  ) INTO v_already_claimed;

  IF v_already_claimed THEN
    RETURN jsonb_build_object('success', false, 'error', 'ALREADY_CLAIMED', 'message', 'Hadiah misi ini sudah pernah diklaim untuk periode ini');
  END IF;

  UPDATE public.user_missions
  SET is_completed = true, completed_at = now()
  WHERE user_id = v_user_id AND mission_id = v_mission.id;

  INSERT INTO public.coin_transactions (user_id, amount, type, reference_id, notes)
  VALUES (v_user_id, v_mission.coin_reward, 'mission_reward', v_ref_id, 'Klaim hadiah misi: ' || v_mission.name);

  INSERT INTO public.coin_balances (user_id, balance, updated_at)
  VALUES (v_user_id, v_mission.coin_reward, now())
  ON CONFLICT (user_id)
  DO UPDATE SET balance = public.coin_balances.balance + v_mission.coin_reward, updated_at = now()
  RETURNING balance INTO v_new_balance;

  RETURN jsonb_build_object(
    'success', true,
    'coins_awarded', v_mission.coin_reward,
    'new_balance', v_new_balance,
    'message', 'Berhasil mengklaim ' || v_mission.coin_reward || ' AI Credits!'
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.claim_mission(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_mission(text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.track_daily_login()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id   uuid;
  v_daily_m   record;
  v_streak_m  record;
  v_um_count  integer;
  v_um_last   timestamptz;
  v_days_diff integer;
  v_today_wib date := (now() AT TIME ZONE 'Asia/Jakarta')::date;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'UNAUTHORIZED');
  END IF;

  SELECT id, target_count INTO v_daily_m
  FROM public.missions WHERE slug = 'daily_login' AND is_active = true;

  IF FOUND THEN
    SELECT current_count, last_activity INTO v_um_count, v_um_last
    FROM public.user_missions
    WHERE user_id = v_user_id AND mission_id = v_daily_m.id
    FOR UPDATE;

    IF NOT FOUND THEN
      INSERT INTO public.user_missions (user_id, mission_id, current_count, last_activity, is_completed)
      VALUES (v_user_id, v_daily_m.id, 1, now(), false);
    ELSIF (v_um_last AT TIME ZONE 'Asia/Jakarta')::date < v_today_wib THEN
      UPDATE public.user_missions
      SET current_count = 1,
          last_activity = now(),
          is_completed = false,
          completed_at = NULL
      WHERE user_id = v_user_id AND mission_id = v_daily_m.id;
    END IF;
  END IF;

  FOR v_streak_m IN
    SELECT id, target_count, slug
    FROM public.missions WHERE type = 'streak' AND is_active = true
  LOOP
    SELECT current_count, last_activity INTO v_um_count, v_um_last
    FROM public.user_missions
    WHERE user_id = v_user_id AND mission_id = v_streak_m.id
    FOR UPDATE;

    IF NOT FOUND THEN
      INSERT INTO public.user_missions (user_id, mission_id, current_count, last_activity, is_completed)
      VALUES (v_user_id, v_streak_m.id, 1, now(), false);
    ELSE
      v_days_diff := v_today_wib - (v_um_last AT TIME ZONE 'Asia/Jakarta')::date;
      IF v_days_diff = 1 THEN
        UPDATE public.user_missions
        SET current_count = LEAST(current_count + 1, v_streak_m.target_count),
            last_activity = now()
        WHERE user_id = v_user_id AND mission_id = v_streak_m.id;
      ELSIF v_days_diff > 1 THEN
        UPDATE public.user_missions
        SET current_count = 1,
            last_activity = now(),
            is_completed = false,
            completed_at = NULL
        WHERE user_id = v_user_id AND mission_id = v_streak_m.id;
      END IF;
    END IF;
  END LOOP;

  RETURN jsonb_build_object('success', true);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.track_daily_login() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.track_daily_login() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_user_dashboard_summary()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id            uuid := auth.uid();
  v_profile            jsonb;
  v_face_latest        record;
  v_baseline_ref       record;
  v_baseline_score     numeric;
  v_delta_score        integer := NULL;
  v_can_show_delta     boolean := false;
  v_trend_direction    text := 'none';
  v_trend_label        text := 'Belum ada data';
  v_face_count         integer := 0;
  v_ingredient_count   integer := 0;
  v_product_summary    jsonb;
  v_missions_completed integer := 0;
  v_missions_total     integer := 0;
  v_recent_scans       jsonb := '[]'::jsonb;
  v_face_trend         jsonb := '[]'::jsonb;
  v_active_missions    jsonb := '[]'::jsonb;
  v_skin_assessment    jsonb;
  v_result             jsonb;
  v_today_wib          date := (now() AT TIME ZONE 'Asia/Jakarta')::date;
  v_week_wib           text := to_char(now() AT TIME ZONE 'Asia/Jakarta', 'IYYY_IW');
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;

  -- 1. Profil Kulit
  SELECT to_jsonb(p) INTO v_profile FROM (
    SELECT skin_type, skin_concerns, analysis_notes
    FROM public.skin_profiles
    WHERE user_id = v_user_id AND is_active = true
    LIMIT 1
  ) p;

  -- 2. Hitung scan unik (is_repeat = false, sesuai RFC 011)
  SELECT count(*) INTO v_face_count
  FROM public.face_scans
  WHERE user_id = v_user_id AND COALESCE(is_repeat, false) = false;

  SELECT count(*) INTO v_ingredient_count
  FROM public.ingredient_scans
  WHERE user_id = v_user_id;

  -- 3. Face scan terkini (tampilan) & scan unik terkini (baseline)
  SELECT id, overall_score, skin_status_title, skin_type, analysis_notes, created_at
  INTO v_face_latest
  FROM public.face_scans
  WHERE user_id = v_user_id
  ORDER BY created_at DESC
  LIMIT 1;

  SELECT id, overall_score, created_at
  INTO v_baseline_ref
  FROM public.face_scans
  WHERE user_id = v_user_id AND COALESCE(is_repeat, false) = false
  ORDER BY created_at DESC
  LIMIT 1;

  -- 4. Delta berbasis median baseline 28 hari (eksklusi is_repeat = true & diri sendiri)
  IF v_face_latest.id IS NOT NULL THEN
    IF v_face_count >= 2 AND v_baseline_ref.id IS NOT NULL THEN
      SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY overall_score)
      INTO v_baseline_score
      FROM (
        SELECT overall_score
        FROM public.face_scans
        WHERE user_id = v_user_id
          AND COALESCE(is_repeat, false) = false
          AND id <> v_baseline_ref.id
          AND created_at >= (v_baseline_ref.created_at - interval '28 days')
        ORDER BY created_at DESC
        LIMIT 10
      ) sub;

      IF v_baseline_score IS NOT NULL THEN
        v_delta_score := round(v_baseline_ref.overall_score - v_baseline_score);
        v_can_show_delta := true;

        IF v_delta_score >= 5 THEN
          v_trend_direction := 'improving';
          v_trend_label := 'Kondisi membaik';
        ELSIF v_delta_score <= -5 THEN
          v_trend_direction := 'attention';
          v_trend_label := 'Perlu perhatian ekstra';
        ELSE
          v_trend_direction := 'stable';
          v_trend_label := 'Kondisi relatif stabil';
        END IF;
      ELSE
        v_can_show_delta := false;
        v_trend_label := 'Scan berkala untuk membaca tren';
      END IF;
    ELSE
      v_can_show_delta := false;
      v_trend_label := 'Baseline awal tersimpan';
    END IF;

    v_skin_assessment := jsonb_build_object(
      'has_face_scan', true,
      'latest_score', v_face_latest.overall_score,
      'latest_status', COALESCE(v_face_latest.skin_status_title, 'Kondisi Kulit Terpantau'),
      'skin_type', COALESCE(v_face_latest.skin_type, 'normal'),
      'analysis_notes', v_face_latest.analysis_notes,
      'latest_scanned_at', v_face_latest.created_at,
      'can_show_delta', v_can_show_delta,
      'delta_score', v_delta_score,
      'trend_direction', v_trend_direction,
      'trend_label', v_trend_label
    );
  ELSE
    v_skin_assessment := jsonb_build_object(
      'has_face_scan', false,
      'latest_score', null,
      'latest_status', 'Belum Ada Analisis',
      'skin_type', COALESCE(v_profile->>'skin_type', 'normal'),
      'analysis_notes', null,
      'latest_scanned_at', null,
      'can_show_delta', false,
      'delta_score', null,
      'trend_direction', 'none',
      'trend_label', 'Mulai Face Scan untuk pemetaan kulit'
    );
  END IF;

  -- 5. Ringkasan produk ingredient scans
  SELECT jsonb_build_object(
    'total_products_scanned', v_ingredient_count,
    'safe_products_count', (
      SELECT count(*) FROM public.ingredient_scans
      WHERE user_id = v_user_id AND is_safe = true
    ),
    'avg_safety_score', (
      SELECT round(avg(safety_score))
      FROM public.ingredient_scans
      WHERE user_id = v_user_id AND safety_score IS NOT NULL
    )
  ) INTO v_product_summary;

  -- 6. Misi aktif (hanya menghitung misi aktif & periode WIB berjalan)
  SELECT count(*) INTO v_missions_completed
  FROM public.user_missions um
  JOIN public.missions m ON m.id = um.mission_id
  WHERE um.user_id = v_user_id
    AND m.is_active = true
    AND um.is_completed = true
    AND (
      m.type NOT IN ('daily', 'weekly')
      OR (m.type = 'daily' AND um.completed_at IS NOT NULL AND (um.completed_at AT TIME ZONE 'Asia/Jakarta')::date = v_today_wib)
      OR (m.type = 'weekly' AND um.completed_at IS NOT NULL AND to_char(um.completed_at AT TIME ZONE 'Asia/Jakarta', 'IYYY_IW') = v_week_wib)
    );

  SELECT count(*) INTO v_missions_total
  FROM public.missions
  WHERE is_active = true;

  SELECT COALESCE(jsonb_agg(to_jsonb(m)), '[]'::jsonb)
  INTO v_active_missions
  FROM (
    SELECT um.id, m.name, m.coin_reward, um.current_count, m.target_count, um.is_completed
    FROM public.user_missions um
    JOIN public.missions m ON m.id = um.mission_id
    WHERE um.user_id = v_user_id AND m.is_active = true
    ORDER BY um.is_completed ASC, m.coin_reward DESC
    LIMIT 3
  ) m;

  -- 7. Riwayat scan terakhir (field 'type' — bukan 'scan_type')
  SELECT COALESCE(jsonb_agg(to_jsonb(r)), '[]'::jsonb)
  INTO v_recent_scans
  FROM (
    (
      SELECT
        'face'::text AS type,
        id,
        skin_status_title AS title,
        overall_score AS score,
        created_at,
        COALESCE(is_repeat, false) AS is_repeat
      FROM public.face_scans
      WHERE user_id = v_user_id
      ORDER BY created_at DESC
      LIMIT 3
    )
    UNION ALL
    (
      SELECT
        'ingredient'::text AS type,
        id,
        product_name AS title,
        safety_score AS score,
        created_at,
        false AS is_repeat
      FROM public.ingredient_scans
      WHERE user_id = v_user_id
      ORDER BY created_at DESC
      LIMIT 3
    )
    ORDER BY created_at DESC
    LIMIT 5
  ) r;

  -- 8. Tren wajah 7 titik untuk chart dashboard (RFC 011: is_repeat = false)
  SELECT COALESCE(jsonb_agg(to_jsonb(t)), '[]'::jsonb)
  INTO v_face_trend
  FROM (
    SELECT
      id,
      overall_score AS score,
      created_at
    FROM public.face_scans
    WHERE user_id = v_user_id
      AND COALESCE(is_repeat, false) = false
      AND overall_score IS NOT NULL
    ORDER BY created_at DESC
    LIMIT 7
  ) t;

  -- 9. Susun JSON final — schema CANONICAL sesuai DashboardSummaryData TypeScript interface
  v_result := jsonb_build_object(
    'profile', COALESCE(v_profile, '{}'::jsonb),
    'skin_assessment', v_skin_assessment,
    'product_summary', v_product_summary,
    'scan_counts', jsonb_build_object(
      'face_total', v_face_count,
      'ingredient_total', v_ingredient_count,
      'total', (v_face_count + v_ingredient_count)
    ),
    'missions', jsonb_build_object(
      'completed', v_missions_completed,
      'total', GREATEST(v_missions_total, 1),
      'active_list', v_active_missions
    ),
    'recent_scans', v_recent_scans,
    'face_trend', v_face_trend
  );

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.get_user_dashboard_summary() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_user_dashboard_summary() TO authenticated, service_role;

-- ------------------------------------------------------------------------------
-- 13. [DB-09, DB-10, DB-11 / P2] Drop duplicate triggers, add FK indexes & handbook copy
-- ------------------------------------------------------------------------------
DROP TRIGGER IF EXISTS prompt_versions_single_active ON public.prompt_versions;
DROP TRIGGER IF EXISTS model_configs_single_active ON public.model_configs;
DROP FUNCTION IF EXISTS public.enforce_single_active_prompt();
DROP FUNCTION IF EXISTS public.enforce_single_active_model();

CREATE INDEX IF NOT EXISTS idx_chat_sessions_user_activity
  ON public.chat_sessions (user_id, last_activity DESC);
CREATE INDEX IF NOT EXISTS idx_chat_messages_user_id
  ON public.chat_messages (user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_tier_id
  ON public.subscriptions (tier_id);
CREATE INDEX IF NOT EXISTS idx_user_missions_mission_id
  ON public.user_missions (mission_id);
CREATE INDEX IF NOT EXISTS idx_quota_usage_subscription_id
  ON public.quota_usage (subscription_id);
CREATE INDEX IF NOT EXISTS idx_quota_usage_feature_id
  ON public.quota_usage (feature_id);
CREATE INDEX IF NOT EXISTS idx_quota_configs_feature_id
  ON public.quota_configs (feature_id);
CREATE INDEX IF NOT EXISTS idx_model_configs_feature_id
  ON public.model_configs (feature_id);
CREATE INDEX IF NOT EXISTS idx_tripay_invoices_settled_by
  ON public.tripay_invoices (settled_by) WHERE settled_by IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_contact_messages_user_id
  ON public.contact_messages (user_id) WHERE user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_ai_training_datasets_source_log_id
  ON public.ai_training_datasets (source_log_id) WHERE source_log_id IS NOT NULL;

UPDATE public.skincluv_handbook
SET
  description = 'Fitur pemindaian foto wajah menggunakan 4 gerbang validasi kilat dan AI Skin Assessment untuk memetakan kondisi pori, sebum, kemerahan, tekstur, dan tipe kulit.',
  workflow = 'Ambil foto wajah terang -> Gatekeeper validasi 0-Credit -> Pemetaan AI Skin Assessment 5-Credits -> Tampil skor & evaluasi area.',
  last_reviewed = now()
WHERE slug = 'face_scan';

UPDATE public.skincluv_handbook
SET
  what_it_is_not = 'Bukan dokter spesialis kulit berizin dan tidak melayani pemeriksaan penyakit kulit darurat/infeksius.',
  last_reviewed = now()
WHERE slug = 'skinsistant';

UPDATE public.skincluv_handbook
SET
  description = 'Fitur gamifikasi harian, mingguan, dan milestone di mana pengguna menyelesaikan aktivitas skincare untuk mengklaim reward AI Credits gratis.',
  what_it_is_not = 'BUKAN rutinitas cuci muka wajib dan reward AI Credits diklaim melalui tombol di halaman Misi.',
  last_reviewed = now()
WHERE slug = 'misi_glow';

UPDATE public.skincluv_handbook
SET
  canonical_name = 'AI Credits',
  description = 'Satuan alat tukar komputasi di Skincluv yang digunakan untuk menjalankan pemindaian AI dan obrolan konsultasi Skinsistant.',
  what_it_is_not = 'AI Credits bukan mata uang kripto dan saldo dicatat dalam ledger atomik permanen yang tidak dapat dimanipulasi.',
  workflow = 'Dapat diperoleh gratis dari Misi Glow atau melalui Paket Akses via Tripay.',
  last_reviewed = now()
WHERE slug = 'koin_credits';
