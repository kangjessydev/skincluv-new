import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  getPageContextTitle,
  isSubpagePath,
  mobileBottomNavItems,
  navMainItems,
  navOtherItems,
} from '@/components/layout/appLayoutNav'
import { SUGGESTION_CHIPS, sanitizeUuid } from '@/pages/app/chatbotTypes'
import {
  getMainAppDashboardHref,
  getAdminPortalHref,
  getSafeHttpOrigin,
  resolveAppSurface,
} from '@/utils/appSurface'
import {
  CAPTCHA_FAILED_MSG,
  CAPTCHA_REQUIRED_MSG,
  isTurnstileUiError,
} from '@/utils/turnstile'
import {
  buildSearchQuery,
  scrubPiiFromSearchText,
} from '../supabase/functions/_shared/searchQuery'
import {
  normalizeMarketConcern,
  parseIngredientNamesFromText,
} from '../supabase/functions/invoke-ai/analyticsTracking'
import {
  validateContactPayload,
  verifyTurnstileSiteverifyPayload,
} from '../supabase/functions/submit-contact/validation'

const ROOT_DIR = path.resolve(import.meta.dirname, '..')
const readRepo = (rel: string) => fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8')
const countLines = (text: string) =>
  text.length === 0 ? 0 : text.replace(/\r?\n$/, '').split(/\r?\n/).length

const INVARIANT_19_FORBIDDEN =
  /\b(diagnosis|terapi|resep|mengobati|menyembuhkan|klinis|medis|dermatologis)\b/i

const HARDCODED_COLOR_PATTERN = /#[0-9a-fA-F]{3,8}\b|rgba?\(/
const INLINE_STYLE_PATTERN = /\bstyle=\{\{/
const CLICKABLE_DIV_PATTERN = /<div\b[^>]*\bonClick=/s

describe('Skinsistant-First Navigation, Accessibility & Clean-Room Contracts', () => {
  it('menempatkan Skinsistant AI di posisi pertama navMainItems, menjaga Ringkasan Kulit, label Invarian 23 & Center FAB mobile', () => {
    expect(navMainItems[0].to).toBe('/chatbot')
    expect(navMainItems[0].label).toBe('Skinsistant AI')
    expect(navMainItems[0].badge).toBe('AI')

    const dashboardItem = navMainItems.find((i) => i.to === '/dashboard')
    expect(dashboardItem?.label).toBe('Ringkasan Kulit')

    const faceScanItem = navMainItems.find((i) => i.to === '/face-scan')
    expect(faceScanItem?.label).toBe('Skin Assessment')

    const ingredientItem = navMainItems.find((i) => i.to === '/ingredient-scan')
    expect(ingredientItem?.label).toBe('Analisis Komposisi')

    expect(navOtherItems.map((i) => i.to)).toEqual([
      '/scan-history',
      '/missions',
      '/paket',
      '/faq',
    ])

    expect(mobileBottomNavItems).toHaveLength(5)
    expect(mobileBottomNavItems[2]).toMatchObject({
      to: '/chatbot',
      isCenterFab: true,
    })

    expect(getPageContextTitle('/chatbot')).toBe('Skinsistant AI')
    expect(getPageContextTitle('/chatbot/abc-123')).toBe('Skinsistant AI')
    expect(getPageContextTitle('/dashboard')).toBe('Ringkasan Kulit')
    expect(getPageContextTitle('/face-scan')).toBe('Skin Assessment')
    expect(getPageContextTitle('/ingredient-scan')).toBe('Analisis Komposisi')
    expect(getPageContextTitle('/rute-tidak-dikenal')).toBe('Skinsistant AI')

    expect(isSubpagePath('/chatbot')).toBe(false)
    expect(isSubpagePath('/dashboard')).toBe(false)
    expect(isSubpagePath('/profile/skin')).toBe(true)
  })

  it('memastikan escape hatch navigasi mobile /chatbot di AppTopbar & ChatbotMobileMenu tidak menjebak di navigate(-1)', () => {
    const topbar = readRepo('src/components/layout/AppTopbar.tsx')
    expect(topbar).toContain("const isChatbotRoute = pathname.startsWith('/chatbot')")
    expect(topbar).toMatch(
      /const isHomeRoute\s*=[^\n]*isChatbotRoute/
    )
    expect(topbar).toContain('<Link to="/chatbot" className="cluv-topbar-mobile-brand"')
    // Conditional mobile header branch: /chatbot renders ChatbotMobileMenu instead of mobile bell
    expect(topbar).toMatch(/isChatbotRoute\s*\?\s*\(\s*<ChatbotMobileMenu\s*\/>\s*\)\s*:\s*isHomeRoute/)
    // Desktop bell remains hidden on mobile so there is no duplicate mobile bell
    expect(topbar).toContain('cluv-topbar-notif-wrap cluv-hide-mobile')

    const mobileMenu = readRepo('src/components/layout/ChatbotMobileMenu.tsx')
    expect(mobileMenu).toContain('cluv-hide-desktop')
    for (const target of ['/dashboard', '/face-scan', '/ingredient-scan', '/profile']) {
      expect(mobileMenu).toContain(`to: '${target}'`)
    }
    expect(mobileMenu).toContain("event.key === 'Escape'")
    expect(mobileMenu).toContain("document.addEventListener('mousedown', handleOutside)")
    expect(mobileMenu).toContain('!menuRef.current.contains(event.target as Node)')
    expect(mobileMenu).toContain('role="menu"')
    expect(mobileMenu).toContain('role="menuitem"')
    expect(mobileMenu).toContain('aria-expanded={isOpen}')
    expect(mobileMenu).toContain('aria-haspopup="menu"')

    const allButtonTags = mobileMenu.match(/<button\b[^>]*>/g) ?? []
    expect(allButtonTags.length).toBeGreaterThanOrEqual(4)
    for (const tag of allButtonTags) {
      expect(tag).toContain('type="button"')
    }

    // Cross-impact check: listeners registered & cleaned up in useChatbotSession.ts
    const sessionHook = readRepo('src/hooks/useChatbotSession.ts')
    for (const evt of ['cluv:chatbot-history', 'cluv:chatbot-memory', 'cluv:chatbot-new']) {
      expect(mobileMenu).toContain(evt)
      expect(sessionHook).toContain(`window.addEventListener('${evt}'`)
      expect(sessionHook).toContain(`window.removeEventListener('${evt}'`)
    }

    // Cross-impact check: authenticated public CTA, /app redirect, and LoginPage open-redirect list
    expect(readRepo('src/components/layout/PublicLayout.tsx')).toContain('to="/chatbot"')
    expect(readRepo('src/routes/ConsumerSubRouter.tsx')).toContain(
      '<Route path="app" element={<Navigate to="/chatbot" replace />} />'
    )
    expect(readRepo('src/pages/auth/LoginPage.tsx')).toContain("'/chatbot'")
  })

  it('memvalidasi SUGGESTION_CHIPS, ChatWelcomeHero (Invarian 19, a11y, zero hex/style), dan ChatComposer', () => {
    expect(SUGGESTION_CHIPS).toHaveLength(4)
    for (const chip of SUGGESTION_CHIPS) {
      expect(chip.trim().length).toBeGreaterThan(10)
      expect(chip).not.toMatch(INVARIANT_19_FORBIDDEN)
    }

    const hero = readRepo('src/components/chat/ChatWelcomeHero.tsx')
    expect(hero).not.toMatch(INVARIANT_19_FORBIDDEN)
    expect(hero).not.toMatch(HARDCODED_COLOR_PATTERN)
    expect(hero).not.toMatch(INLINE_STYLE_PATTERN)
    expect(hero).not.toMatch(CLICKABLE_DIV_PATTERN)
    expect(hero).not.toContain('dangerouslySetInnerHTML')
    expect(hero).toContain("onNavigate('/face-scan')")
    expect(hero).toContain("onNavigate('/dashboard')")
    expect(hero).toContain('onTriggerPhotoUpload')
    expect(hero).toContain('SUGGESTION_CHIPS.map')

    const heroButtons = hero.match(/<button\b[^>]*>/g) ?? []
    expect(heroButtons.length).toBeGreaterThanOrEqual(4)
    for (const btn of heroButtons) {
      expect(btn).toContain('type="button"')
    }

    const composer = readRepo('src/components/chat/ChatComposer.tsx')
    expect(composer).toContain('fileInputRef?: RefObject<HTMLInputElement | null>')
    expect(composer).toContain('const activeFileInputRef = fileInputRef ?? internalFileInputRef')
    expect(composer).toContain('accept="image/jpeg,image/png,image/webp"')
    expect(composer).toContain('aria-label="Lampirkan foto kemasan skincare"')
    expect(composer).toContain("onNavigate('/face-scan')")
    expect(composer).toContain('aria-label="Buka Skin Assessment AI"')
    expect(composer).not.toMatch(HARDCODED_COLOR_PATTERN)
    expect(composer).not.toMatch(INLINE_STYLE_PATTERN)
    expect(composer).not.toMatch(CLICKABLE_DIV_PATTERN)
    // Disclaimer must remain explicitly negative regarding medical/diagnostic claims
    expect(composer).toMatch(/bukan diagnosis atau\s+tindakan medis profesional/i)

    const composerButtons = composer.match(/<button\b[^>]*>/g) ?? []
    expect(composerButtons.length).toBeGreaterThanOrEqual(5)
    for (const btn of composerButtons) {
      expect(btn).toMatch(/type="(button|submit)"/)
    }

    const chatbotPage = readRepo('src/pages/app/ChatbotPage.tsx')
    expect(chatbotPage).toContain('const composerFileInputRef = useRef<HTMLInputElement>(null)')
    expect(chatbotPage).toContain('fileInputRef={composerFileInputRef}')
    expect(chatbotPage).toContain('onTriggerPhotoUpload={() => composerFileInputRef.current?.click()}')
  })

  it('menjaga seluruh file Skinsistant-First terbaru tetap ramping <= 300 baris', () => {
    const targets = [
      'src/components/layout/ChatbotMobileMenu.tsx',
      'src/components/chat/ChatWelcomeHero.tsx',
      'src/components/layout/AppTopbar.tsx',
      'src/pages/app/ChatbotPage.tsx',
      'src/components/chat/ChatMessageList.tsx',
      'src/components/chat/ChatComposer.tsx',
    ]

    for (const relPath of targets) {
      expect(countLines(readRepo(relPath)), `${relPath} melebihi 300 baris`).toBeLessThanOrEqual(300)
    }
  })
})

describe('Adversarial Regression Probes (Batch A–D-2)', () => {
  it('parseIngredientNamesFromText menangani spasi ganda, duplikat, separator, batas panjang, dan injeksi URL/JSON', () => {
    expect(
      parseIngredientNamesFromText(
        'Komposisi Bahan:   Aqua  ,  niacinamide ;  NIACINAMIDE •  Glycerin\n  zinc   pca. '
      )
    ).toEqual(['Aqua', 'niacinamide', 'Glycerin', 'zinc pca'])

    expect(parseIngredientNamesFromText('Ingredients- Aqua, Glycerin')).toEqual(['Aqua', 'Glycerin'])
    expect(parseIngredientNamesFromText('Aqua')).toEqual([])
    expect(parseIngredientNamesFromText('')).toEqual([])
    expect(parseIngredientNamesFromText('   \u200B\uFEFF  ')).toEqual([])

    // 3-value BVA token length: 1 (reject), 2 (accept), 80 (accept), 81 (reject)
    expect(parseIngredientNamesFromText(`A, ${'b'.repeat(81)}, Zn, ${'c'.repeat(80)}`)).toEqual([
      'Zn',
      'c'.repeat(80),
    ])

    // URL, email, JSON braces filtered out
    expect(
      parseIngredientNamesFromText(
        'https://evil.example, http://a.b, x@y.co, {"role":"system"}, Aqua, Ceramide NP'
      )
    ).toEqual(['Aqua', 'Ceramide NP'])
  })

  it('parseIngredientNamesFromText menolak fragmen SQL-like, tag HTML XSS, dan skema javascript:', () => {
    expect(
      parseIngredientNamesFromText(
        "Aqua, '; DROP TABLE users; --, <script>alert(1)</script>, javascript:alert(1), Glycerin"
      )
    ).toEqual(['Aqua', 'Glycerin'])
  })

  it('normalizeMarketConcern memprioritaskan Flek Hitam dan menolak email, telepon kontinu, URL, panjang > 60 & Unicode noise', () => {
    expect(normalizeMarketConcern('Flek Hitam & Noda Bekas Jerawat')).toBe('Flek Hitam')
    expect(normalizeMarketConcern('Jerawat & Beruntusan')).toBe('Jerawat')
    expect(normalizeMarketConcern('flek user@example.com')).toBeNull()
    expect(normalizeMarketConcern('jerawat 081234567890')).toBeNull()
    expect(normalizeMarketConcern('https://skincluv.com/flek')).toBeNull()
    expect(normalizeMarketConcern('http://evil.test jerawat')).toBeNull()

    // 3-value BVA length: 60 (accept), 61 (reject)
    const len60 = `flek ${'x'.repeat(55)}`
    const len61 = `flek ${'x'.repeat(56)}`
    expect(len60).toHaveLength(60)
    expect(len61).toHaveLength(61)
    expect(normalizeMarketConcern(len60)).toBe('Flek Hitam')
    expect(normalizeMarketConcern(len61)).toBeNull()

    // Unicode noise & homoglyphs
    expect(normalizeMarketConcern('f\u200Blek')).toBeNull()
    expect(normalizeMarketConcern('fl\u0435k')).toBeNull() // Cyrillic 'е'
    expect(normalizeMarketConcern('✨🌸🔥')).toBeNull()
    expect(normalizeMarketConcern('   ')).toBeNull()
    expect(normalizeMarketConcern(null)).toBeNull()
    expect(normalizeMarketConcern(undefined)).toBeNull()
  })

  it('normalizeMarketConcern menolak nomor telepon Indonesia berformat strip/spasi yang mengandung keyword', () => {
    expect(normalizeMarketConcern('flek 0812-3456-7890')).toBeNull()
    expect(normalizeMarketConcern('jerawat +62 812 3456 7890')).toBeNull()
  })

  it('sanitizeUuid hanya meloloskan UUID valid dan menolak SQLi, XSS, whitespace, null-byte, dan tipe non-string', () => {
    const valid = '11111111-2222-4333-8444-555555555555'
    expect(sanitizeUuid(valid)).toBe(valid)
    expect(sanitizeUuid(`  ${valid.toUpperCase()}  `)).toBe(valid.toUpperCase())

    expect(sanitizeUuid(`${valid}' OR '1'='1`)).toBeUndefined()
    expect(sanitizeUuid('<script>alert(1)</script>')).toBeUndefined()
    expect(sanitizeUuid(`${valid}<img src=x onerror=alert(1)>`)).toBeUndefined()
    expect(sanitizeUuid(`${valid}\0`)).toBeUndefined()
    expect(sanitizeUuid('11111111-2222-4333-8444-55555555555g')).toBeUndefined()
    expect(sanitizeUuid('11111111222243338444555555555555')).toBeUndefined()
    expect(sanitizeUuid(valid.slice(0, 35))).toBeUndefined()
    expect(sanitizeUuid(`${valid}a`)).toBeUndefined()
    expect(sanitizeUuid('')).toBeUndefined()
    expect(sanitizeUuid('   \n\t  ')).toBeUndefined()
    expect(sanitizeUuid(null)).toBeUndefined()
    expect(sanitizeUuid(undefined)).toBeUndefined()
    expect(sanitizeUuid(123456)).toBeUndefined()
    expect(sanitizeUuid({})).toBeUndefined()
    expect(sanitizeUuid([valid])).toBeUndefined()
  })

  it('isTurnstileUiError membedakan error Turnstile dari error auth biasa', () => {
    expect(isTurnstileUiError(CAPTCHA_REQUIRED_MSG)).toBe(true)
    expect(isTurnstileUiError(CAPTCHA_FAILED_MSG)).toBe(true)
    expect(isTurnstileUiError('Waktu verifikasi habis, silakan coba lagi.')).toBe(true)
    expect(isTurnstileUiError('Verifikasi kedaluwarsa')).toBe(true)

    expect(isTurnstileUiError('Invalid login credentials')).toBe(false)
    expect(isTurnstileUiError('User already registered')).toBe(false)
    expect(isTurnstileUiError('Password should be at least 6 characters')).toBe(false)
    expect(isTurnstileUiError('Email not confirmed')).toBe(false)
    expect(isTurnstileUiError('Network request failed')).toBe(false)
    expect(isTurnstileUiError('')).toBe(false)
    expect(isTurnstileUiError('   ')).toBe(false)
    expect(isTurnstileUiError(null)).toBe(false)
    expect(isTurnstileUiError(undefined)).toBe(false)
  })

  it('validateContactPayload menerapkan batas ukuran, kategori legal, non-object, dan siteverify fail-closed', () => {
    const base = {
      name: 'Nadia',
      email: 'nadia@example.com',
      category: 'transaksi',
      message: 'Halo tim CS Skincluv',
      captcha_token: 'cf-token-valid',
    }

    // 3-value BVA: name 0, 1, 120, 121
    expect(validateContactPayload({ ...base, name: '' }).ok).toBe(false)
    expect(validateContactPayload({ ...base, name: 'N' }).ok).toBe(true)
    expect(validateContactPayload({ ...base, name: 'N'.repeat(120) }).ok).toBe(true)
    expect(validateContactPayload({ ...base, name: 'N'.repeat(121) }).ok).toBe(false)

    // 3-value BVA: message 4, 5, 4000, 4001
    expect(validateContactPayload({ ...base, message: 'abcd' }).ok).toBe(false)
    expect(validateContactPayload({ ...base, message: 'abcde' }).ok).toBe(true)
    expect(validateContactPayload({ ...base, message: 'a'.repeat(4000) }).ok).toBe(true)
    expect(validateContactPayload({ ...base, message: 'a'.repeat(4001) }).ok).toBe(false)

    // 3-value BVA: token 2048, 2049
    expect(validateContactPayload({ ...base, captcha_token: 't'.repeat(2048) }).ok).toBe(true)
    expect(validateContactPayload({ ...base, captcha_token: 't'.repeat(2049) }).ok).toBe(false)

    // Illegal category & malformed payloads
    expect(validateContactPayload({ ...base, category: 'admin' }).ok).toBe(false)
    expect(validateContactPayload({ ...base, category: 'transaksi; DROP TABLE' }).ok).toBe(false)
    expect(validateContactPayload({ ...base, email: 'a@b' }).ok).toBe(false)
    expect(validateContactPayload({ ...base, email: `${'a'.repeat(150)}@example.com` }).ok).toBe(false)
    expect(validateContactPayload(null).ok).toBe(false)
    expect(validateContactPayload([]).ok).toBe(false)
    expect(validateContactPayload('raw').ok).toBe(false)

    // Siteverify boolean coercion & hostname checks
    const hosts = new Set(['skincluv.com'])
    expect(
      verifyTurnstileSiteverifyPayload(
        { success: 'true', action: 'contact', hostname: 'skincluv.com' },
        'contact',
        hosts
      )
    ).toBe(false)
    expect(
      verifyTurnstileSiteverifyPayload(
        { success: true, action: 'contact' },
        'contact',
        hosts
      )
    ).toBe(false)
    expect(
      verifyTurnstileSiteverifyPayload(
        { success: true, action: 'contact', hostname: 'evil.skincluv.com' },
        'contact',
        hosts
      )
    ).toBe(false)
  })

  it('validateContactPayload menolak payload XSS dan token CAPTCHA kosong secara fail-closed', () => {
    expect(
      validateContactPayload({
        name: '<script>alert(1)</script>',
        email: 'attacker@example.com',
        category: 'transaksi',
        message: '<img src=x onerror=alert(1)>',
        captcha_token: 'cf-token-valid',
      }).ok
    ).toBe(false)

    expect(
      validateContactPayload({
        name: 'Sari',
        email: 'sari@example.com',
        category: 'transaksi',
        message: 'Pesan tanpa token captcha',
        captcha_token: '',
      }).ok
    ).toBe(false)

    expect(
      validateContactPayload({
        name: 'Sari',
        email: 'sari@example.com',
        category: 'transaksi',
        message: 'Pesan dengan token whitespace',
        captcha_token: '   ',
      }).ok
    ).toBe(false)

    // P1-03: omitted captcha_token (undefined) must be rejected by default (requireCaptcha = true)
    expect(
      validateContactPayload({
        name: 'Sari',
        email: 'sari@example.com',
        category: 'transaksi',
        message: 'Pesan tanpa field captcha_token',
      }).ok
    ).toBe(false)

    // Explicit opt-out (local dev only) allows omitted captcha_token, still rejects empty string
    expect(
      validateContactPayload(
        {
          name: 'Sari',
          email: 'sari@example.com',
          category: 'transaksi',
          message: 'Pesan dev lokal tanpa captcha',
        },
        { requireCaptcha: false }
      )
    ).toMatchObject({ ok: true, data: { captchaToken: null } })

    // P1-03: reasonable comparison operators allowed, XSS/script vectors still rejected
    expect(
      validateContactPayload({
        name: 'Sari',
        email: 'sari@example.com',
        category: 'lainnya',
        message: 'skor wajah saya < 70 dan > 50 setelah pemakaian',
        captcha_token: 'cf-token-valid',
      }).ok
    ).toBe(true)

    expect(
      validateContactPayload({
        name: 'Sari',
        email: 'sari@example.com',
        category: 'lainnya',
        message: 'javascript:alert(1)',
        captcha_token: 'cf-token-valid',
      }).ok
    ).toBe(false)

    expect(
      validateContactPayload({
        name: 'Sari',
        email: 'sari@example.com',
        category: 'lainnya',
        message: '<img src=x onerror=alert(1)>',
        captcha_token: 'cf-token-valid',
      }).ok
    ).toBe(false)

    // P1-03: empty allowedHostnames MUST fail closed
    expect(
      verifyTurnstileSiteverifyPayload(
        { success: true, action: 'contact', hostname: 'skincluv.com' },
        'contact',
        new Set()
      )
    ).toBe(false)
  })

  it('P1-04 scrubPiiFromSearchText dan buildSearchQuery menghapus email, URL, & nomor HP Indonesia namun menjaga entitas skincare', () => {
    const raw =
      'cari jurnal terbaru niacinamide untuk jerawat email budi@gmail.com https://evil.test/u www.spam.id telp 0812-3456-7890 +62 812 3456 7890 081234567890'
    const scrubbed = scrubPiiFromSearchText(raw)
    expect(scrubbed).not.toContain('budi@gmail.com')
    expect(scrubbed).not.toContain('https://evil.test')
    expect(scrubbed).not.toContain('www.spam.id')
    expect(scrubbed).not.toContain('0812-3456-7890')
    expect(scrubbed).not.toContain('+62 812 3456 7890')
    expect(scrubbed).not.toContain('081234567890')
    expect(scrubbed).not.toMatch(/0812|3456|7890/)
    expect(scrubbed.toLowerCase()).toContain('niacinamide')
    expect(scrubbed.toLowerCase()).toContain('jerawat')

    const built = buildSearchQuery(raw)
    expect(built).not.toContain('budi@gmail.com')
    expect(built).not.toContain('evil.test')
    expect(built).not.toContain('spam.id')
    expect(built).not.toMatch(/0812|3456|7890|\+62/)
    expect(built.toLowerCase()).toContain('niacinamide')
    expect(built.toLowerCase()).toContain('jerawat')
    expect(built.toLowerCase()).toContain('skincare dermatologi')

    // PII-only message collapses to safe skincare anchor
    expect(scrubPiiFromSearchText('budi@gmail.com 0812-3456-7890 https://evil.test')).toBe('')
    expect(buildSearchQuery('budi@gmail.com 0812-3456-7890 https://evil.test')).toBe(
      'skincare dermatologi'
    )

    // Non-PII skincare percentage remains intact
    expect(scrubPiiFromSearchText('niacinamide 10% untuk jerawat')).toBe(
      'niacinamide 10% untuk jerawat'
    )
    expect(buildSearchQuery('niacinamide 10% untuk jerawat')).toBe(
      'niacinamide 10% untuk jerawat skincare dermatologi'
    )
  })

  it('appSurface.ts menolak origin javascript:/data:/vbscript:/ftp: dan fallback ke canonical origin', () => {
    const badOrigins = [
      'javascript:alert(1)',
      'JAVASCRIPT:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'vbscript:msgbox(1)',
      'ftp://skincluv.com',
      '//evil.example/chatbot',
      '',
      '   ',
    ]

    for (const bad of badOrigins) {
      expect(getSafeHttpOrigin(bad), `Origin berbahaya lolos: ${bad}`).toBeNull()
      expect(getMainAppDashboardHref('admin', bad)).toEqual({
        href: 'https://skincluv.com/chatbot',
        isExternal: true,
      })
      expect(getAdminPortalHref('app', bad)).toEqual({
        href: 'https://admin.skincluv.com/admin',
        isExternal: true,
      })
    }

    expect(resolveAppSurface(undefined, 'notadmin.skincluv.com')).toBe('all')
    expect(resolveAppSurface(undefined, 'admin.skincluv.com')).toBe('admin')
    expect(resolveAppSurface('  APP ', 'admin.skincluv.com')).toBe('app')
    expect(resolveAppSurface('unknown', 'evil.com?admin.')).toBe('all')
  })
})
