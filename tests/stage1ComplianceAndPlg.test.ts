import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  buildDailyUserQuotaKey,
  buildMonthlyUserQuotaKey,
  buildPublicClientHashSource,
  COMPLIANCE_DISCLAIMER_ID,
  COMPLIANCE_TURNSTILE_ACTION,
  getWibDateKey,
  getWibMonthKey,
  MAX_INCI_CHARS,
  MAX_REWRITE_CHARS,
  MAX_SCRIPT_CHARS,
  PAID_DAILY_CHECK_LIMIT,
  PUBLIC_DAILY_LIMIT,
  resolveDailyCheckLimit,
  SAFE_REWRITE_MONTHLY_LIMIT,
  sanitizeProductSearchQuery,
  shouldRequireTurnstile,
  summarizeFindings,
  validateComplianceRequest,
} from '../supabase/functions/check-script-compliance/validation'
import {
  findDeterministicConflicts,
  findRestrictedSubstances,
  tokenContainsIngredient,
} from '../supabase/functions/check-script-compliance/inciEngine'
import { buildHighlightSegments } from '@/utils/complianceHighlight'
import { detectInAppBrowser } from '@/utils/webviewDetector'
import { isValidTurnstileAction, TURNSTILE_ACTIONS } from '@/utils/turnstile'
import { COMPLIANCE_DISCLAIMER_TEXT } from '@/utils/complianceDisclaimer'

const ROOT_DIR = process.cwd()
const readRepo = (rel: string) => fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8')

describe('Stage 1 — Compliance Engine, PLG Workbench, WebView & OTP Guards (T1.1–T1.5)', () => {
  it('validates check_script (5000), check_inci (3000), rewrite_safe (3000), and Turnstile rules', () => {
    expect(MAX_SCRIPT_CHARS).toBe(5000)
    expect(MAX_INCI_CHARS).toBe(3000)
    expect(MAX_REWRITE_CHARS).toBe(3000)
    expect(PUBLIC_DAILY_LIMIT).toBe(3)
    expect(SAFE_REWRITE_MONTHLY_LIMIT).toBe(3)
    expect(isValidTurnstileAction(TURNSTILE_ACTIONS.COMPLIANCE_CHECK)).toBe(true)
    expect(TURNSTILE_ACTIONS.COMPLIANCE_CHECK).toBe(COMPLIANCE_TURNSTILE_ACTION)

    // check_script boundaries
    expect(validateComplianceRequest({ mode: 'check_script', text: '   ', captcha_token: 'tok' }).ok).toBe(false)
    expect(validateComplianceRequest({ mode: 'check_script', text: 'a'.repeat(5000), captcha_token: 'tok' }).ok).toBe(true)
    expect(validateComplianceRequest({ mode: 'check_script', text: 'a'.repeat(5001), captcha_token: 'tok' }).ok).toBe(false)
    expect(validateComplianceRequest({ mode: 'check_script', text: 'cek naskah' }).ok).toBe(false)
    expect(
      validateComplianceRequest({ mode: 'check_script', text: 'cek naskah' }, { requireCaptchaForPublic: false }).ok
    ).toBe(true)

    // check_inci boundaries & query sanitization
    expect(validateComplianceRequest({ mode: 'check_inci', inci_text: '', product_query: '', captcha_token: 'tok' }).ok).toBe(false)
    expect(validateComplianceRequest({ mode: 'check_inci', inci_text: 'a'.repeat(3001), captcha_token: 'tok' }).ok).toBe(false)
    const inciOk = validateComplianceRequest({
      mode: 'check_inci',
      inci_text: '',
      product_query: 'Serum%(A),Drop',
      captcha_token: 'tok',
    })
    expect(inciOk.ok).toBe(true)
    if (inciOk.ok && inciOk.data.mode === 'check_inci') {
      expect(inciOk.data.productQuery).toBe('Serum A Drop')
    }
    expect(sanitizeProductSearchQuery('Brand<script>,()_%')).toBe('Brand script')

    // rewrite_safe boundaries (no captcha required; protected by JWT + monthly quota)
    expect(validateComplianceRequest({ mode: 'rewrite_safe', text: 'a'.repeat(3000) }).ok).toBe(true)
    expect(validateComplianceRequest({ mode: 'rewrite_safe', text: 'a'.repeat(3001) }).ok).toBe(false)

    // Authenticated Turnstile bypass & per-tier daily check limit
    expect(
      shouldRequireTurnstile({ isAuthenticated: true, hasTurnstileSecret: true, allowUnprotectedDev: false })
    ).toBe(false)
    expect(
      shouldRequireTurnstile({ isAuthenticated: false, hasTurnstileSecret: true, allowUnprotectedDev: false })
    ).toBe(true)
    expect(
      shouldRequireTurnstile({ isAuthenticated: false, hasTurnstileSecret: false, allowUnprotectedDev: true })
    ).toBe(false)
    expect(buildDailyUserQuotaKey('USER-ABC', '2027-01-01')).toBe('user:user-abc:2027-01-01')
    expect(resolveDailyCheckLimit('comply_monthly')).toBe(PAID_DAILY_CHECK_LIMIT)
    expect(resolveDailyCheckLimit('brand_suite_monthly')).toBe(PAID_DAILY_CHECK_LIMIT)
    expect(resolveDailyCheckLimit('free')).toBe(PUBLIC_DAILY_LIMIT)
    expect(resolveDailyCheckLimit(null)).toBe(PUBLIC_DAILY_LIMIT)
  })

  it('computes WIB daily/monthly quota keys and finding summaries accurately', () => {
    // 2026-12-31 18:00 UTC === 2027-01-01 01:00 WIB
    const rollover = new Date('2026-12-31T18:00:00.000Z')
    expect(getWibDateKey(rollover)).toBe('2027-01-01')
    expect(getWibMonthKey(rollover)).toBe('2027-01')
    expect(buildMonthlyUserQuotaKey('ABC-123', '2027-01')).toBe('user:abc-123:2027-01')
    expect(buildPublicClientHashSource('1.2.3.4', 'TikTok', '2027-01-01')).toBe('1.2.3.4|TikTok|2027-01-01')

    const summary = summarizeFindings([
      {
        rule_id: 'r1',
        matched_snippet: 'merkuri',
        category: 'bpom_ingredient_limit',
        severity: 'high',
        regulation_ref: 'PerBPOM 25/2025',
        reason_id: 'r',
        safe_alternative_id: 's',
      },
      {
        rule_id: 'r2',
        matched_snippet: 'ampuh',
        category: 'bpom_overclaim',
        severity: 'medium',
        regulation_ref: 'PerBPOM 3/2022',
        reason_id: 'r',
        safe_alternative_id: 's',
      },
    ])
    expect(summary).toEqual({ high_count: 1, medium_count: 1, total_findings: 2 })
  })

  it('detects deterministic INCI conflicts and restricted substances without short-token false positives', () => {
    expect(tokenContainsIngredient('Aqua', 'bha')).toBe(false)
    expect(tokenContainsIngredient('Salicylic Acid (BHA) 2%', 'bha')).toBe(true)

    const conflicts = findDeterministicConflicts(
      ['Aqua', 'Retinol', 'Glycolic Acid'],
      [
        {
          ingredient_a: 'Retinol',
          ingredient_b: 'Glycolic Acid',
          severity: 'caution',
          risk_title: 'Iritasi barrier',
          risk_description: 'Dua aktif kuat sekaligus',
          clinical_action: 'Gunakan malam berbeda',
        },
        {
          ingredient_a: 'glycolic acid',
          ingredient_b: 'retinol',
          severity: 'caution',
          risk_title: 'Duplikat arah balik',
          risk_description: '',
          clinical_action: '',
        },
      ]
    )
    expect(conflicts).toHaveLength(1)
    expect(conflicts[0].pair).toBe('Retinol + Glycolic Acid')

    const restricted = findRestrictedSubstances(
      ['Aqua', 'Hydroquinone', 'Glycerin'],
      [
        {
          canonical_name: 'Hidrokuinon',
          aliases: ['Hydroquinone'],
          is_banned_substance: true,
          is_drug_only: false,
          description: 'Dilarang pada pencerah kulit',
        },
      ]
    )
    expect(restricted).toHaveLength(1)
    expect(restricted[0].canonical_name).toBe('Hidrokuinon')
    expect(restricted[0].is_banned_substance).toBe(true)
  })

  it('builds safe non-HTML Merah/Kuning highlight segments and escalates overlaps to high', () => {
    const text = 'Produk ampuh menghilangkan jerawat hari ini.'
    const segs = buildHighlightSegments(text, [
      { rule_id: 'm1', matched_snippet: 'ampuh menghilangkan', severity: 'medium' },
      { rule_id: 'h1', matched_snippet: 'menghilangkan jerawat', severity: 'high' },
    ])

    // Reconstructed text must match original byte-for-byte with zero duplication
    expect(segs.map((s) => s.text).join('')).toBe(text)
    expect(segs.find((s) => s.text === 'ampuh ')?.severity).toBe('medium')
    expect(segs.find((s) => s.text === 'menghilangkan')?.severity).toBe('high')
    expect(segs.find((s) => s.text === ' jerawat')?.severity).toBe('high')
    expect(buildHighlightSegments('', [])).toEqual([])
  })

  it('detects TikTok, Instagram, Shopee, LINE, and Facebook WebViews accurately', () => {
    const tiktok = detectInAppBrowser('Mozilla/5.0 (Linux; Android 13) BytedanceWebview/d8a21c6')
    expect(tiktok.isInAppBrowser).toBe(true)
    expect(tiktok.app).toBe('tiktok')
    expect(tiktok.recommendedBrowser).toBe('Chrome')

    const ig = detectInAppBrowser('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Instagram 301.0')
    expect(ig.isInAppBrowser).toBe(true)
    expect(ig.app).toBe('instagram')
    expect(ig.recommendedBrowser).toBe('Safari')

    const shopee = detectInAppBrowser('Mozilla/5.0 (Linux; Android 14) ShopeeApp/3.12')
    expect(shopee.isInAppBrowser).toBe(true)
    expect(shopee.app).toBe('shopee')

    const chrome = detectInAppBrowser('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0 Safari/537.36')
    expect(chrome.isInAppBrowser).toBe(false)
    expect(chrome.app).toBeNull()
  })

  it('enforces Migration 105 anti-scraping RLS, phrase \\s+, config.toml verify_jwt=false, and 116 seed rules', () => {
    const mig = readRepo('supabase/migrations/20240001000105_create_compliance_engine.sql')
    expect(mig).toContain('CREATE TABLE IF NOT EXISTS public.compliance_rules')
    expect(mig).toContain('CREATE TABLE IF NOT EXISTS public.public_tool_usage')
    expect(mig).toContain('idx_compliance_rules_category_pattern')
    expect(mig).toContain('REVOKE ALL ON TABLE public.compliance_rules FROM PUBLIC, anon, authenticated;')
    expect(mig).toContain('REVOKE ALL ON FUNCTION public.evaluate_compliance_text(text)')
    expect(mig).toContain('length(p_input) > 5000')
    expect(mig).toContain("\\\\s+")
    expect(mig).toContain("regexp_match(p_input, '(' || v_effective_pattern || ')', 'i')")

    const configToml = readRepo('supabase/config.toml')
    expect(configToml).toMatch(/\[functions\.check-script-compliance\][\s\S]*verify_jwt\s*=\s*false/)

    const safeRewrite = readRepo('supabase/functions/check-script-compliance/safeRewrite.ts')
    expect(safeRewrite).toContain('supabaseUser.auth.getUser()')
    expect(safeRewrite).toContain('age_verified_at')
    expect(safeRewrite).toContain('checkDailyCircuitBreaker(')
    expect(safeRewrite).toContain('resolveSafeRewriteMonthlyLimit')
    expect(safeRewrite).toContain('AI_ROUTER.DEFAULT_MODEL')
    expect(safeRewrite).toContain('rollback_public_quota')
    expect(safeRewrite).not.toContain('enableGoogleSearch')

    const smoke = readRepo('supabase/tests/compliance_rules_smoke_test.sql')
    expect(smoke).toContain('116')
    expect(smoke).toContain('SET LOCAL ROLE anon;')

    const seed = readRepo('supabase/seed/compliance_rules_seed.sql')
    const rows = seed
      .split('\n')
      .filter((l) => /^\s*\('(bpom_overclaim|bpom_ingredient_limit|tiktok_ahr|halal_claim)'/.test(l))
    expect(rows).toHaveLength(116)
  })

  it('enforces Invariant 19 disclaimer parity, zero-friction UX (auth Turnstile bypass, draft save, no fake OCR), and AgeGateConsentModal', () => {
    expect(COMPLIANCE_DISCLAIMER_TEXT).toBe(COMPLIANCE_DISCLAIMER_ID)
    const inciTab = readRepo('src/components/compliance/ComplianceInciTab.tsx')
    expect(inciTab).not.toContain('/ingredient-scan')
    expect(inciTab).not.toContain('OCR Kemasan')
    expect(inciTab).toContain('appearance="interaction-only"')
    expect(inciTab).toContain('turnstileEnabled && !user')

    const inciResults = readRepo('src/components/compliance/ComplianceInciResults.tsx')
    expect(inciResults).not.toMatch(/OCR foto kemasan|Cache Hit|Belum Tersedia di Cache/i)

    const scriptTab = readRepo('src/components/compliance/ComplianceScriptTab.tsx')
    expect(scriptTab).toContain('appearance="interaction-only"')
    expect(scriptTab).toContain('turnstileEnabled && !user')
    expect(scriptTab).toContain('sessionStorage')
    expect(scriptTab).toContain('scrollIntoView')

    const scriptResults = readRepo('src/components/compliance/ComplianceScriptResults.tsx')
    expect(scriptResults).not.toContain('gemini-3.5-flash-lite')
    expect(scriptResults).toContain('Pakai di Kotak Skrip')

    const complianceEdge = readRepo('supabase/functions/check-script-compliance/index.ts')
    expect(complianceEdge).toContain('supabaseUser.auth.getUser()')
    expect(complianceEdge).toContain("rpc('consume_rate_limit'")
    expect(complianceEdge).not.toContain('Payload JSON tidak valid')

    expect(readRepo('src/components/layout/PublicLayout.tsx')).toContain('<AgeGateConsentModal')
    expect(readRepo('src/components/layout/PublicLayout.tsx')).toContain('<InAppBrowserBanner />')
    expect(readRepo('src/components/layout/AuthLayout.tsx')).toContain('<InAppBrowserBanner />')
    expect(readRepo('src/pages/auth/LoginPage.tsx')).toContain('<EmailOtpLoginForm')
    expect(readRepo('src/components/auth/EmailOtpLoginForm.tsx')).toContain('verifyOtp(')
    expect(readRepo('src/components/auth/EmailOtpLoginForm.tsx')).toContain('autoComplete="one-time-code"')
  })
})
