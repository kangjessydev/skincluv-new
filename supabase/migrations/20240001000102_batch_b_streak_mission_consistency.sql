-- ==============================================================================
-- Migration 102: Batch B Streak Mission Consistency (DB-M04)
-- Prevents track_daily_login() from resetting already-completed one-time streak
-- milestones, and self-heals legacy user_missions rows when claim_mission()
-- detects ALREADY_CLAIMED for non-daily/non-weekly missions.
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.track_daily_login()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id      uuid;
  v_daily_m      record;
  v_streak_m     record;
  v_um_count     integer;
  v_um_last      timestamptz;
  v_um_completed boolean;
  v_days_diff    integer;
  v_today_wib    date := (now() AT TIME ZONE 'Asia/Jakarta')::date;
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
    SELECT current_count, last_activity, is_completed
    INTO v_um_count, v_um_last, v_um_completed
    FROM public.user_missions
    WHERE user_id = v_user_id AND mission_id = v_streak_m.id
    FOR UPDATE;

    IF NOT FOUND THEN
      INSERT INTO public.user_missions (user_id, mission_id, current_count, last_activity, is_completed)
      VALUES (v_user_id, v_streak_m.id, 1, now(), false);
    ELSIF v_um_completed IS TRUE THEN
      -- Preserve already-claimed one-time streak milestones even if the user later misses a day
      CONTINUE;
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

REVOKE ALL ON FUNCTION public.track_daily_login() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.track_daily_login() TO authenticated, service_role;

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
    -- Self-heal legacy rows where one-time/streak milestones were previously reset
    IF v_mission.type NOT IN ('daily', 'weekly') THEN
      UPDATE public.user_missions
      SET is_completed = true,
          completed_at = COALESCE(completed_at, now())
      WHERE user_id = v_user_id AND mission_id = v_mission.id;
    END IF;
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

REVOKE ALL ON FUNCTION public.claim_mission(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_mission(text) TO authenticated, service_role;
