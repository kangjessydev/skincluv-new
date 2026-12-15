-- ==============================================================================
-- Migration: 20240001000100_upgrade_gemini_models_2026_q4.sql
-- Description:
-- Upgrades active AI feature models from deprecated Gemini 3.5 Flash to the
-- verified December 2026 Google Gemini lineup without removing alternative rows:
--   - face_validation -> gemini-3.1-flash-lite (thinking_budget: 0, 0-credit gatekeeper; Invariant 2 & 3)
--   - ingredient_scan -> gemini-3.5-flash-lite (thinking_budget: 0; Invariant 3)
--   - chatbot         -> gemini-3.5-flash-lite (thinking_budget: 0)
--   - face_analysis   -> gemini-3.5-flash-lite (omits thinking_budget for full clinical reasoning; Invariant 3; switchable to gemini-4-hydrogen via /admin/models)
-- Relies cleanly on Migration 090's single-active trigger while preserving
-- universal_ai and credit_cost constraints (Invariants 1 & 2 untouched).
-- ==============================================================================

DO $$
DECLARE
  v_feature record;
  v_existing_id uuid;
BEGIN
  FOR v_feature IN
    SELECT * FROM (
      VALUES
        (
          'face_validation',
          'gemini-3.1-flash-lite',
          '{"temperature": 0.1, "max_tokens": 250, "thinking_budget": 0}'::jsonb
        ),
        (
          'ingredient_scan',
          'gemini-3.5-flash-lite',
          '{"temperature": 0.3, "max_tokens": 8192, "thinking_budget": 0, "response_mime_type": "application/json"}'::jsonb
        ),
        (
          'chatbot',
          'gemini-3.5-flash-lite',
          '{"temperature": 0.7, "max_tokens": 1200, "thinking_budget": 0}'::jsonb
        ),
        (
          'face_analysis',
          'gemini-3.5-flash-lite',
          '{"temperature": 0, "top_p": 1, "seed": 42, "max_tokens": 8192, "response_mime_type": "application/json"}'::jsonb
        )
    ) AS target(slug, model_name, parameters)
  LOOP
    SELECT id INTO v_existing_id
    FROM public.ai_features
    WHERE slug = v_feature.slug
    LIMIT 1;

    IF v_existing_id IS NOT NULL THEN
      UPDATE public.model_configs
      SET is_active = false
      WHERE feature_id = v_existing_id
        AND provider <> 'google'
        AND is_active = true;

      IF EXISTS (
        SELECT 1
        FROM public.model_configs
        WHERE feature_id = v_existing_id
          AND provider = 'google'
      ) THEN
        UPDATE public.model_configs
        SET model_name = v_feature.model_name,
            api_key_secret = 'gemini_api_key',
            parameters = v_feature.parameters,
            is_active = true
        WHERE id = (
          SELECT id
          FROM public.model_configs
          WHERE feature_id = v_existing_id
            AND provider = 'google'
          ORDER BY is_active DESC, created_at DESC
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
          v_existing_id,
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
