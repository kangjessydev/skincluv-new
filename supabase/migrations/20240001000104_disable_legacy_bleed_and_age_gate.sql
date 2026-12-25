-- ==============================================================================
-- Migration: 20240001000104_disable_legacy_bleed_and_age_gate.sql
-- Description (ADR 005 / Stage 0 — T0.1 & Invariant 24/26):
--   1. Deactivates the 7 legacy Glow Missions in public.missions (zero deletion).
--   2. Deactivates legacy flat-rate tiers (glow, premium, pro, glow_30d, pro_30d)
--      and clears permanent strikethrough pricing (original_price_idr = NULL).
--   3. Deactivates blocked/deprecated models in public.model_configs
--      (gemini-3.6-flash, gemini-3.8-flash, gpt-5.4-nano, gemini-3.1-flash-lite,
--      gemini-3.5-flash-lite, gemini-3.5-flash) and switches active Google rows
--      to gemini-2.5-flash-lite. (Note: public.ai_features stores no model_name
--      column; historical universal_ai & face_validation=0 constraints remain intact.)
--   4. Adds profiles.age_verified_at (timestamptz), server-timestamped RPC
--      public.confirm_age_verification_18_plus(), and updates handle_new_user()
--      to record server now() when age_verified_18_plus metadata is true.
-- ==============================================================================

-- 1. Deactivate 7 legacy missions (DO NOT DELETE historical rows)
UPDATE public.missions
SET is_active = false
WHERE slug IN (
  'daily_login',
  'daily_chatbot',
  'weekly_chatbot',
  'daily_face_scan',
  'weekly_3_scans',
  'weekly_ingredient',
  'streak_30_days'
);

-- 2. Deactivate legacy flat-rate plans & clear permanent strikethrough prices (Invariant 26)
UPDATE public.subscription_tiers
SET is_active = false
WHERE slug IN ('glow', 'premium', 'pro', 'glow_30d', 'pro_30d');

UPDATE public.subscription_tiers
SET original_price_idr = NULL
WHERE original_price_idr IS NOT NULL;

-- 3. Block deprecated/costly models & align active Google configs to gemini-2.5-flash-lite
UPDATE public.model_configs
SET is_active = false
WHERE model_name IN (
  'gemini-3.6-flash',
  'gemini-3.8-flash',
  'gpt-5.4-nano',
  'gemini-3.1-flash-lite',
  'gemini-3.5-flash-lite',
  'gemini-3.5-flash'
)
AND is_active = true;

DO $$
DECLARE
  v_feature record;
  v_feature_id uuid;
BEGIN
  FOR v_feature IN
    SELECT * FROM (
      VALUES
        (
          'face_validation',
          'gemini-2.5-flash-lite',
          '{"temperature": 0.1, "max_tokens": 250, "thinking_budget": 0}'::jsonb
        ),
        (
          'ingredient_scan',
          'gemini-2.5-flash-lite',
          '{"temperature": 0.3, "max_tokens": 8192, "thinking_budget": 0, "response_mime_type": "application/json"}'::jsonb
        ),
        (
          'chatbot',
          'gemini-2.5-flash-lite',
          '{"temperature": 0.7, "max_tokens": 2048, "thinking_budget": 0}'::jsonb
        ),
        (
          'face_analysis',
          'gemini-2.5-flash-lite',
          '{"temperature": 0, "top_p": 1, "seed": 42, "max_tokens": 8192, "response_mime_type": "application/json"}'::jsonb
        )
    ) AS target(slug, model_name, parameters)
  LOOP
    SELECT id INTO v_feature_id
    FROM public.ai_features
    WHERE slug = v_feature.slug
    LIMIT 1;

    IF v_feature_id IS NOT NULL THEN
      -- Deactivate any non-Google active config for consistency with Migration 090 trigger
      UPDATE public.model_configs
      SET is_active = false
      WHERE feature_id = v_feature_id
        AND provider <> 'google'
        AND is_active = true;

      IF EXISTS (
        SELECT 1
        FROM public.model_configs
        WHERE feature_id = v_feature_id
          AND provider = 'google'
          AND model_name = v_feature.model_name
      ) THEN
        UPDATE public.model_configs
        SET api_key_secret = 'gemini_api_key',
            parameters = v_feature.parameters,
            is_active = true
        WHERE id = (
          SELECT id
          FROM public.model_configs
          WHERE feature_id = v_feature_id
            AND provider = 'google'
            AND model_name = v_feature.model_name
          ORDER BY created_at DESC
          LIMIT 1
        );
      ELSE
        INSERT INTO public.model_configs (
          feature_id,
          provider,
          model_name,
          api_key_secret,
          parameters,
          is_active
        )
        VALUES (
          v_feature_id,
          'google',
          v_feature.model_name,
          'gemini_api_key',
          v_feature.parameters,
          true
        );
      END IF;
    END IF;
  END LOOP;
END $$;

-- 4. Age Gate 18+ audit timestamp on public.profiles (Invariant 24 — PP 33/2026)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS age_verified_at timestamptz;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_age_verified_at timestamptz := NULL;
BEGIN
  IF (new.raw_user_meta_data->>'age_verified_18_plus') = 'true' THEN
    v_age_verified_at := now();
  END IF;

  INSERT INTO public.profiles (id, full_name, avatar_url, age_verified_at)
  VALUES (
    new.id,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'avatar_url',
    v_age_verified_at
  )
  ON CONFLICT (id) DO UPDATE
  SET age_verified_at = COALESCE(public.profiles.age_verified_at, EXCLUDED.age_verified_at);

  RETURN new;
END;
$$;

-- Server-timestamped RPC so age verification timestamp is audit-valid (never client-supplied)
CREATE OR REPLACE FUNCTION public.confirm_age_verification_18_plus()
RETURNS timestamptz
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid;
  v_verified_at timestamptz;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Unauthorized: user must be authenticated';
  END IF;

  INSERT INTO public.profiles (id, age_verified_at)
  VALUES (v_uid, now())
  ON CONFLICT (id) DO UPDATE
  SET age_verified_at = COALESCE(public.profiles.age_verified_at, now())
  RETURNING age_verified_at INTO v_verified_at;

  RETURN v_verified_at;
END;
$$;

REVOKE ALL ON FUNCTION public.confirm_age_verification_18_plus() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.confirm_age_verification_18_plus() TO authenticated, service_role;
