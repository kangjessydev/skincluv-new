-- =============================================================================
-- Skincluv Sintesis — Stage 1 SQL Smoke Test (Compliance Engine + Seed 116)
-- Path: supabase/tests/compliance_rules_smoke_test.sql
-- Safety: Runs inside a single rolled-back transaction (zero persistent mutation).
-- Run locally ONLY (never against production):
--   psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" \
--     -v ON_ERROR_STOP=1 -f supabase/tests/compliance_rules_smoke_test.sql
-- Note: Assumes migrations up to 20240001000105 and compliance_rules_seed.sql
--       have been loaded in the local database.
-- =============================================================================

BEGIN;

-- 1. Verify exact 116 active rules and per-category / per-match_type counts
DO $$
DECLARE
  v_total       integer;
  v_bpom_over   integer;
  v_bpom_ing    integer;
  v_tiktok      integer;
  v_halal       integer;
  v_high        integer;
  v_medium      integer;
  v_regex_count integer;
  v_exact_count integer;
  v_phrase_cnt  integer;
BEGIN
  SELECT
    count(*),
    count(*) FILTER (WHERE category = 'bpom_overclaim'),
    count(*) FILTER (WHERE category = 'bpom_ingredient_limit'),
    count(*) FILTER (WHERE category = 'tiktok_ahr'),
    count(*) FILTER (WHERE category = 'halal_claim'),
    count(*) FILTER (WHERE severity = 'high'),
    count(*) FILTER (WHERE severity = 'medium'),
    count(*) FILTER (WHERE match_type = 'regex'),
    count(*) FILTER (WHERE match_type = 'exact'),
    count(*) FILTER (WHERE match_type = 'phrase')
  INTO
    v_total, v_bpom_over, v_bpom_ing, v_tiktok, v_halal,
    v_high, v_medium, v_regex_count, v_exact_count, v_phrase_cnt
  FROM public.compliance_rules
  WHERE is_active = true;

  IF v_total <> 116 THEN
    RAISE EXCEPTION 'FAIL: Expected 116 active rules, got %', v_total;
  END IF;
  IF v_bpom_over <> 52 OR v_bpom_ing <> 28 OR v_tiktok <> 26 OR v_halal <> 10 THEN
    RAISE EXCEPTION 'FAIL: Category counts mismatch (over=%, ing=%, tiktok=%, halal=%)',
      v_bpom_over, v_bpom_ing, v_tiktok, v_halal;
  END IF;
  IF v_high <> 93 OR v_medium <> 23 THEN
    RAISE EXCEPTION 'FAIL: Severity counts mismatch (high=%, medium=%)', v_high, v_medium;
  END IF;
  IF v_regex_count <> 107 OR v_exact_count <> 4 OR v_phrase_cnt <> 5 THEN
    RAISE EXCEPTION 'FAIL: match_type counts mismatch (regex=%, exact=%, phrase=%)',
      v_regex_count, v_exact_count, v_phrase_cnt;
  END IF;

  RAISE NOTICE 'PASS [1/6]: Verified 116 active rules (52/28/26/10; high=93, medium=23).';
END $$;

-- 2. Verify ALL 116 patterns compile cleanly in PostgreSQL 17 POSIX ARE
DO $$
DECLARE
  v_hits integer;
BEGIN
  SELECT count(*) INTO v_hits
  FROM public.evaluate_compliance_text(
    'Serum pelembap harian dengan Niacinamide 5% dan Ceramide untuk membantu merawat skin barrier serta menjaga kelembapan kulit. Terdaftar dengan Nomor Notifikasi BPOM: NA18250100001. Aplikasikan tabir surya SPF 50+ PA++++ setiap 2 jam. Hasil pemakaian dapat berbeda pada setiap orang.'
  );

  IF v_hits <> 0 THEN
    RAISE EXCEPTION 'FAIL: Expected 0 false positives on safe copy, got % hits', v_hits;
  END IF;

  RAISE NOTICE 'PASS [2/6]: All 116 regexes compiled cleanly with 0 false positives on safe copy.';
END $$;

-- 3. Verify phrase matching handles double spaces/newlines & full matched_snippet extraction
DO $$
DECLARE
  v_hits integer;
  v_snip text;
BEGIN
  SELECT count(*), min(matched_snippet)
  INTO v_hits, v_snip
  FROM public.evaluate_compliance_text(E'Produk ini membantu mencegah   kanker\nkulit setiap hari.');

  IF v_hits < 1 OR lower(regexp_replace(v_snip, '\s+', ' ', 'g')) <> 'mencegah kanker kulit' THEN
    RAISE EXCEPTION 'FAIL: Phrase multiline match failed (hits=%, snippet=%)', v_hits, v_snip;
  END IF;

  SELECT matched_snippet INTO v_snip
  FROM public.evaluate_compliance_text('Krim ini ampuh menghilangkan jerawat membandel dalam 3 hari.')
  WHERE category = 'bpom_overclaim'
    AND matched_snippet ILIKE 'menghilangkan jerawat'
  LIMIT 1;

  IF v_snip IS NULL THEN
    RAISE EXCEPTION 'FAIL: Expected full outer matched_snippet "menghilangkan jerawat"';
  END IF;

  RAISE NOTICE 'PASS [3/6]: Phrase whitespace/newline regex & outer-group full snippet verified.';
END $$;

-- 4. Verify detection across all 4 categories on a violation script
DO $$
DECLARE
  v_cat_count integer;
  v_over      integer;
  v_ing       integer;
  v_tiktok    integer;
  v_halal     integer;
  v_sample    text;
BEGIN
  v_sample := 'Serum ini mengandung merkuri dan salicylic acid 4%, ampuh menghilangkan jerawat dan memutihkan wajah dalam 3 hari! Order via WA 081234567890, dijamin halal tanpa sertifikat dan bebas bahan kimia.';

  SELECT
    count(DISTINCT category),
    count(*) FILTER (WHERE category = 'bpom_overclaim'),
    count(*) FILTER (WHERE category = 'bpom_ingredient_limit'),
    count(*) FILTER (WHERE category = 'tiktok_ahr'),
    count(*) FILTER (WHERE category = 'halal_claim')
  INTO v_cat_count, v_over, v_ing, v_tiktok, v_halal
  FROM public.evaluate_compliance_text(v_sample);

  IF v_cat_count <> 4 OR v_over < 1 OR v_ing < 1 OR v_tiktok < 1 OR v_halal < 1 THEN
    RAISE EXCEPTION 'FAIL: Expected matches across all 4 categories (distinct=%, over=%, ing=%, tiktok=%, halal=%)',
      v_cat_count, v_over, v_ing, v_tiktok, v_halal;
  END IF;

  RAISE NOTICE 'PASS [4/6]: Violation script detected across all 4 categories (over=%, ing=%, tiktok=%, halal=%).',
    v_over, v_ing, v_tiktok, v_halal;
END $$;

-- 5. Verify max length guard (5000 chars) & atomic quota RPC (3x limit + rollback)
DO $$
DECLARE
  v_over_len_blocked boolean := false;
  v_r1 boolean; v_r2 boolean; v_r3 boolean; v_r4 boolean;
  v_c4 integer; v_rem4 integer;
  v_hash text := 'smoke-test-hash-2026-12-25';
  v_after_rollback integer;
BEGIN
  BEGIN
    PERFORM * FROM public.evaluate_compliance_text(repeat('a', 5001));
  EXCEPTION WHEN invalid_parameter_value THEN
    v_over_len_blocked := true;
  END;

  IF NOT v_over_len_blocked THEN
    RAISE EXCEPTION 'FAIL: evaluate_compliance_text allowed >5000 chars input';
  END IF;

  SELECT allowed INTO v_r1 FROM public.check_and_increment_public_quota(v_hash, 'script_check', 3);
  SELECT allowed INTO v_r2 FROM public.check_and_increment_public_quota(v_hash, 'script_check', 3);
  SELECT allowed INTO v_r3 FROM public.check_and_increment_public_quota(v_hash, 'script_check', 3);
  SELECT allowed, current_count, remaining INTO v_r4, v_c4, v_rem4
  FROM public.check_and_increment_public_quota(v_hash, 'script_check', 3);

  IF NOT (v_r1 AND v_r2 AND v_r3) OR v_r4 OR v_c4 <> 3 OR v_rem4 <> 0 THEN
    RAISE EXCEPTION 'FAIL: Quota guard mismatch (r1=%, r2=%, r3=%, r4=%, c4=%, rem4=%)',
      v_r1, v_r2, v_r3, v_r4, v_c4, v_rem4;
  END IF;

  PERFORM public.rollback_public_quota(v_hash, 'script_check');
  SELECT usage_count INTO v_after_rollback
  FROM public.public_tool_usage
  WHERE client_hash = v_hash AND tool_type = 'script_check';

  IF v_after_rollback <> 2 THEN
    RAISE EXCEPTION 'FAIL: Expected usage_count=2 after rollback, got %', v_after_rollback;
  END IF;

  RAISE NOTICE 'PASS [5/6]: 5000-char guard, atomic 3x quota, and rollback verified.';
END $$;

-- 6. Verify anti-scraping RLS & EXECUTE revocation for anon role
DO $$
DECLARE
  v_anon_blocked_rules boolean := false;
  v_anon_blocked_usage boolean := false;
  v_anon_blocked_eval  boolean := false;
  v_anon_blocked_quota boolean := false;
BEGIN
  SET LOCAL ROLE anon;

  BEGIN
    PERFORM id FROM public.compliance_rules LIMIT 1;
  EXCEPTION WHEN insufficient_privilege THEN
    v_anon_blocked_rules := true;
  END;

  BEGIN
    PERFORM id FROM public.public_tool_usage LIMIT 1;
  EXCEPTION WHEN insufficient_privilege THEN
    v_anon_blocked_usage := true;
  END;

  BEGIN
    PERFORM * FROM public.evaluate_compliance_text('test');
  EXCEPTION WHEN insufficient_privilege THEN
    v_anon_blocked_eval := true;
  END;

  BEGIN
    PERFORM * FROM public.check_and_increment_public_quota('anon-hash', 'script_check', 3);
  EXCEPTION WHEN insufficient_privilege THEN
    v_anon_blocked_quota := true;
  END;

  RESET ROLE;

  IF NOT (v_anon_blocked_rules AND v_anon_blocked_usage AND v_anon_blocked_eval AND v_anon_blocked_quota) THEN
    RAISE EXCEPTION 'FAIL: anon privileges leaked (rules=%, usage=%, eval=%, quota=%)',
      v_anon_blocked_rules, v_anon_blocked_usage, v_anon_blocked_eval, v_anon_blocked_quota;
  END IF;

  RAISE NOTICE 'PASS [6/6]: Anti-scraping verified — anon blocked from tables and RPCs.';
END $$;

ROLLBACK;
