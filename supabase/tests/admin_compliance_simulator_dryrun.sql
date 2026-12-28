-- ==============================================================================
-- Dry-Run Test (PG 17.12 Local): Migration 112 (Compliance Simulator RBAC Guard)
-- Safety: Executed strictly inside BEGIN ... ROLLBACK (zero persistent mutation).
-- ==============================================================================
\set ON_ERROR_STOP on
BEGIN;

\i supabase/migrations/20240001000112_admin_compliance_simulator_rpc.sql

DO $$
DECLARE
  v_super    uuid := '00000000-0000-0000-0000-00000000f112';
  v_clinical uuid := '00000000-0000-0000-0000-00000000f113';
  v_support  uuid := '00000000-0000-0000-0000-00000000f114';
  v_regular  uuid := '00000000-0000-0000-0000-00000000f115';
  v_hits     integer;
  v_rejected boolean;
BEGIN
  INSERT INTO auth.users (id, email, aud, role, created_at, updated_at) VALUES
    (v_super, 'dryrun-super112@skincluv.test', 'authenticated', 'authenticated', now(), now()),
    (v_clinical, 'dryrun-clin112@skincluv.test', 'authenticated', 'authenticated', now(), now()),
    (v_support, 'dryrun-supp112@skincluv.test', 'authenticated', 'authenticated', now(), now()),
    (v_regular, 'dryrun-reg112@skincluv.test', 'authenticated', 'authenticated', now(), now())
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role) VALUES
    (v_super, 'super_admin'),
    (v_clinical, 'clinical_reviewer'),
    (v_support, 'support_agent')
  ON CONFLICT DO NOTHING;

  INSERT INTO public.compliance_rules (
    category, pattern, match_type, severity, regulation_ref, reason_id, safe_alternative_id, is_active
  ) VALUES
    ('bpom_overclaim', 'menghilangkan jerawat', 'phrase', 'high', 'PerBPOM 3/2022', 'Klaim penyembuhan obat', 'membantu merawat kulit berjerawat', true),
    ('tiktok_ahr', 'order\s+via\s+wa', 'regex', 'high', 'TikTok Shop AHR', 'Pengalihan transaksi luar platform', 'cek keranjang kuning', true)
  ON CONFLICT (category, pattern) DO UPDATE SET is_active = true;

  -- [1/4] Verify anon privilege strictly revoked
  IF has_function_privilege('anon', 'public.evaluate_compliance_text(text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'FAIL [1]: anon unexpectedly has EXECUTE on evaluate_compliance_text';
  END IF;
  RAISE NOTICE 'PASS [1/4]: anon EXECUTE strictly revoked.';

  -- [2/4] Verify regular authenticated user & support_agent strictly rejected (42501)
  v_rejected := false;
  PERFORM set_config('request.jwt.claim.sub', v_regular::text, true);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
  BEGIN
    PERFORM * FROM public.evaluate_compliance_text('memutihkan wajah instan');
    RAISE EXCEPTION 'FAIL [2]: regular user was NOT rejected';
  EXCEPTION WHEN insufficient_privilege THEN
    v_rejected := true;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'FAIL [2]: expected 42501 for regular user';
  END IF;

  v_rejected := false;
  PERFORM set_config('request.jwt.claim.sub', v_support::text, true);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
  BEGIN
    PERFORM * FROM public.evaluate_compliance_text('memutihkan wajah instan');
    RAISE EXCEPTION 'FAIL [2]: support_agent was NOT rejected';
  EXCEPTION WHEN insufficient_privilege THEN
    v_rejected := true;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'FAIL [2]: expected 42501 for support_agent';
  END IF;
  RAISE NOTICE 'PASS [2/4]: regular user & support_agent strictly blocked (42501).';

  -- [3/4] Verify super_admin & clinical_reviewer can run simulator directly
  PERFORM set_config('request.jwt.claim.sub', v_super::text, true);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
  SELECT count(*) INTO v_hits
  FROM public.evaluate_compliance_text('Krim ini ampuh menghilangkan jerawat dan order via WA 081234567890!');
  IF v_hits < 2 THEN
    RAISE EXCEPTION 'FAIL [3]: super_admin simulator expected >= 2 hits, got %', v_hits;
  END IF;

  PERFORM set_config('request.jwt.claim.sub', v_clinical::text, true);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
  SELECT count(*) INTO v_hits
  FROM public.evaluate_compliance_text('Krim ini ampuh menghilangkan jerawat dan order via WA 081234567890!');
  IF v_hits < 2 THEN
    RAISE EXCEPTION 'FAIL [3]: clinical_reviewer simulator expected >= 2 hits, got %', v_hits;
  END IF;
  RAISE NOTICE 'PASS [3/4]: super_admin & clinical_reviewer simulator verified (% hits).', v_hits;

  -- [4/4] Verify service_role continues working normally
  PERFORM set_config('request.jwt.claim.sub', '', true);
  PERFORM set_config('request.jwt.claim.role', 'service_role', true);
  SELECT count(*) INTO v_hits
  FROM public.evaluate_compliance_text('Serum Niacinamide 5% membantu menjaga kelembapan kulit.');
  IF v_hits <> 0 THEN
    RAISE EXCEPTION 'FAIL [4]: service_role expected 0 hits on safe copy, got %', v_hits;
  END IF;
  RAISE NOTICE 'PASS [4/4]: service_role call verified cleanly.';
END $$;

ROLLBACK;
