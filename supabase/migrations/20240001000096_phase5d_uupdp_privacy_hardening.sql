-- ==============================================================================
-- Migration 096: Fase 5 Batch 5D — Hardening UU PDP Privacy Center RPCs
-- ==============================================================================
-- Memperkeras RPC dari Migration 079 & 087 (Kepatuhan UU PDP No. 27/2022 & Invarian 20):
--   1. Menambahkan `pg_temp` ke `SET search_path = public, auth, pg_temp`.
--   2. Memperluas `delete_user_face_scans_only` agar turut membersihkan baris `skin_profiles`
--      yang berasal dari pemindaian sehingga profil lama tidak tersisa pasca-hapus scan.
--   3. Memperluas `delete_user_account` agar membersihkan eksplisit `ai_feedback` dan
--      `skin_profiles`, mempertahankan `tripay_invoices.user_id = NULL` (Dual-Track),
--      serta menolak `delete from storage.objects` langsung (Supabase storage.protect_delete).
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.delete_user_face_scans_only(p_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_caller_id            uuid;
  v_deleted_count        integer := 0;
  v_deleted_profiles_cnt integer := 0;
BEGIN
  v_caller_id := auth.uid();
  IF v_caller_id IS NULL OR v_caller_id <> p_user_id THEN
    RAISE EXCEPTION 'Otorisasi ditolak. Anda hanya dapat mengelola data akun Anda sendiri.';
  END IF;

  WITH deleted AS (
    DELETE FROM public.face_scans
    WHERE user_id = p_user_id
    RETURNING id
  )
  SELECT count(*) INTO v_deleted_count FROM deleted;

  WITH deleted_profiles AS (
    DELETE FROM public.skin_profiles
    WHERE user_id = p_user_id
    RETURNING id
  )
  SELECT count(*) INTO v_deleted_profiles_cnt FROM deleted_profiles;

  RETURN jsonb_build_object(
    'success', true,
    'deleted_scans_count', v_deleted_count,
    'deleted_skin_profiles_count', v_deleted_profiles_cnt,
    'message', 'Seluruh rekam jejak pemindaian wajah dan profil kulit terkait berhasil dimusnahkan.'
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_user_account(
  p_user_id      uuid,
  p_confirmation text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_caller_id uuid;
BEGIN
  v_caller_id := auth.uid();
  IF v_caller_id IS NULL OR v_caller_id <> p_user_id THEN
    RAISE EXCEPTION 'Otorisasi ditolak. Anda hanya dapat menghapus akun Anda sendiri.';
  END IF;

  IF trim(p_confirmation) <> 'DELETE MY ACCOUNT' THEN
    RAISE EXCEPTION 'Konfirmasi tidak valid. Harap ketik DELETE MY ACCOUNT persis untuk melanjutkan.';
  END IF;

  -- A. Data percakapan, ringkasan & memori AI (Invarian 4)
  DELETE FROM public.user_clinical_memories WHERE user_id = p_user_id;
  DELETE FROM public.chat_session_summaries WHERE user_id = p_user_id;
  DELETE FROM public.chat_messages WHERE session_id IN (
    SELECT id FROM public.chat_sessions WHERE user_id = p_user_id
  );
  DELETE FROM public.chat_sessions WHERE user_id = p_user_id;

  -- B. Data biometrik wajah, profil kulit & pemindaian komposisi
  DELETE FROM public.ai_feedback WHERE user_id = p_user_id;
  DELETE FROM public.face_scans WHERE user_id = p_user_id;
  DELETE FROM public.skin_profiles WHERE user_id = p_user_id;
  DELETE FROM public.ingredient_scans WHERE user_id = p_user_id;

  -- C. Data gamifikasi & AI Credits
  DELETE FROM public.user_missions WHERE user_id = p_user_id;
  DELETE FROM public.coin_transactions WHERE user_id = p_user_id;
  DELETE FROM public.coin_balances WHERE user_id = p_user_id;

  -- D. Kuota & langganan aktif
  DELETE FROM public.quota_usage WHERE user_id = p_user_id;
  DELETE FROM public.subscriptions WHERE user_id = p_user_id;

  -- E. Dual-Track Ledger Integrity: lepas keterkaitan user pada tripay_invoices (Invarian 20)
  UPDATE public.tripay_invoices
  SET user_id = NULL
  WHERE user_id = p_user_id;

  -- F. Hapus profil publik & kredensial auth.users
  DELETE FROM public.profiles WHERE id = p_user_id;
  DELETE FROM auth.users WHERE id = p_user_id;

  RETURN jsonb_build_object(
    'success', true,
    'message', 'Akun dan seluruh data biometrik Anda telah dimusnahkan secara permanen dari sistem operasional.'
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.delete_user_face_scans_only(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_user_face_scans_only(uuid) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.delete_user_account(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_user_account(uuid, text) TO authenticated, service_role;
