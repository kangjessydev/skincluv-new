-- ============================================================================
-- Migration 094: Phase 2B AI Credit Idempotency & Atomic Rate Limiting
-- Closes [SEC-E01] (replay exploit) & [BE-E10] (rate-limit TOCTOU race)
-- Consumed strictly by Edge Function: supabase/functions/invoke-ai/
-- ============================================================================

-- 1. Enforce unique AI deduction reference per user even under concurrency
CREATE UNIQUE INDEX IF NOT EXISTS uq_coin_transactions_user_ref_ai_usage
  ON public.coin_transactions (user_id, reference_id)
  WHERE type = 'ai_usage' AND reference_id IS NOT NULL;

-- 2. Reject replayed reference_id instead of returning free-credit No-Op
CREATE OR REPLACE FUNCTION public.deduct_coins(
  p_user_id      uuid,
  p_amount       integer,
  p_reference_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_balance integer;
BEGIN
  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'p_amount must be positive';
  END IF;

  IF p_reference_id IS NULL THEN
    RAISE EXCEPTION 'p_reference_id is required for financial idempotency';
  END IF;

  -- Acquire row lock on user's balance first to serialize concurrent requests
  SELECT balance INTO v_balance
  FROM public.coin_balances
  WHERE user_id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  -- [SEC-E01] Never treat an already-processed ai_usage reference_id as a free pass
  IF EXISTS (
    SELECT 1
    FROM public.coin_transactions
    WHERE user_id = p_user_id
      AND reference_id = p_reference_id
      AND type = 'ai_usage'
  ) THEN
    RAISE EXCEPTION 'DUPLICATE_OPERATION_REF: reference_id % already processed', p_reference_id
      USING ERRCODE = '23505';
  END IF;

  IF v_balance < p_amount THEN
    RETURN false;
  END IF;

  UPDATE public.coin_balances
  SET balance = balance - p_amount, updated_at = now()
  WHERE user_id = p_user_id;

  INSERT INTO public.coin_transactions (user_id, amount, type, reference_id, notes)
  VALUES (p_user_id, -p_amount, 'ai_usage', p_reference_id, 'AI feature usage');

  RETURN true;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.deduct_coins(uuid, integer, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.deduct_coins(uuid, integer, uuid) TO service_role;

-- 3. Require valid ai_usage ledger entry before refunding & preserve refund idempotency
CREATE OR REPLACE FUNCTION public.rollback_deduction(
  p_user_id         uuid,
  p_feature_id      uuid,
  p_subscription_id uuid,
  p_mode            text,
  p_coin_amount     integer DEFAULT NULL::integer,
  p_coin_ref        uuid    DEFAULT NULL::uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_refund_ref uuid;
BEGIN
  IF p_mode = 'quota' THEN
    UPDATE public.quota_usage
    SET used_count = GREATEST(used_count - 1, 0)
    WHERE user_id = p_user_id
      AND feature_id = p_feature_id
      AND subscription_id = p_subscription_id;

  ELSIF p_mode = 'coin' AND p_coin_amount IS NOT NULL AND p_coin_amount > 0 THEN
    IF p_coin_ref IS NOT NULL THEN
      -- Ensure an authentic ai_usage deduction actually occurred before issuing a refund
      IF NOT EXISTS (
        SELECT 1
        FROM public.coin_transactions
        WHERE user_id = p_user_id
          AND reference_id = p_coin_ref
          AND type = 'ai_usage'
      ) THEN
        RETURN;
      END IF;
      v_refund_ref := CAST(md5('refund_' || p_coin_ref::text) AS uuid);
    ELSE
      v_refund_ref := gen_random_uuid();
    END IF;

    IF EXISTS (
      SELECT 1
      FROM public.coin_transactions
      WHERE user_id = p_user_id
        AND reference_id = v_refund_ref
        AND type = 'admin_adjustment'
    ) THEN
      RETURN;
    END IF;

    UPDATE public.coin_balances
    SET balance = balance + p_coin_amount, updated_at = now()
    WHERE user_id = p_user_id;

    INSERT INTO public.coin_transactions (user_id, amount, type, reference_id, notes)
    VALUES (p_user_id, p_coin_amount, 'admin_adjustment', v_refund_ref, 'Refund: AI provider error');
  END IF;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.rollback_deduction(uuid, uuid, uuid, text, integer, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rollback_deduction(uuid, uuid, uuid, text, integer, uuid) TO service_role;

-- 4. Atomic per-user per-feature rate limiter eliminating TOCTOU bursts ([BE-E10])
CREATE OR REPLACE FUNCTION public.consume_rate_limit(
  p_user_id        uuid,
  p_feature_slug   text,
  p_window_seconds integer DEFAULT 60,
  p_max_requests   integer DEFAULT 10
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_count integer;
  v_now   timestamptz := now();
BEGIN
  IF p_user_id IS NULL OR p_feature_slug IS NULL OR btrim(p_feature_slug) = '' THEN
    RETURN false;
  END IF;
  IF p_window_seconds IS NULL OR p_window_seconds <= 0 OR p_max_requests IS NULL OR p_max_requests <= 0 THEN
    RETURN false;
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext(p_user_id::text || ':' || p_feature_slug));

  SELECT count(*)::integer INTO v_count
  FROM public.rate_limit_log
  WHERE user_id = p_user_id
    AND feature_slug = p_feature_slug
    AND requested_at >= v_now - make_interval(secs => p_window_seconds);

  IF v_count >= p_max_requests THEN
    RETURN false;
  END IF;

  INSERT INTO public.rate_limit_log (user_id, feature_slug, requested_at)
  VALUES (p_user_id, p_feature_slug, v_now);

  DELETE FROM public.rate_limit_log
  WHERE user_id = p_user_id
    AND feature_slug = p_feature_slug
    AND requested_at < v_now - make_interval(secs => p_window_seconds * 2);

  RETURN true;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.consume_rate_limit(uuid, text, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_rate_limit(uuid, text, integer, integer) TO service_role;
