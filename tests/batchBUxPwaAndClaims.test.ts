import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it, vi } from 'vitest'

vi.mock('../supabase/functions/_shared/cors.ts', () => ({
  getCorsHeaders: () => ({ 'Access-Control-Allow-Origin': 'https://skincluv.com' }),
  handleCors: () => null,
  resolveSafeWebOrigin: () => 'https://skincluv.com',
}))

import {
  detectBase64ImageMime,
  sanitizeImageInput,
} from '../supabase/functions/invoke-ai/validation'
import {
  buildConflictMatrixArtifact,
  resolveProductComparisonArtifact,
} from '../supabase/functions/invoke-ai/skincareArtifacts'
import {
  CAPTCHA_FAILED_MSG,
  CAPTCHA_REQUIRED_MSG,
  isTurnstileUiError,
} from '@/utils/turnstile'

const ROOT_DIR = path.resolve(import.meta.dirname, '..')
const readFile = (rel: string) => fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8')

describe('Batch B Adversarial UX, PWA/CSP, Claims & Streak Guards', () => {
  it('mendeteksi magic bytes PNG/WebP/JPEG tanpa prefix data URL dan menolak base64 rusak (MED-01)', () => {
    expect(detectBase64ImageMime('iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB')).toBe('image/png')
    expect(detectBase64ImageMime('UklGRiQAAABXRUJQVlA4IBgAAAAwAQCd')).toBe('image/webp')
    expect(detectBase64ImageMime('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBD')).toBe('image/jpeg')

    expect(sanitizeImageInput('iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB')?.mimeType).toBe('image/png')
    expect(sanitizeImageInput('UklGRiQAAABXRUJQVlA4IBgAAAAwAQCd')?.mimeType).toBe('image/webp')
    expect(sanitizeImageInput('not-base64!!!')).toBeNull()
    expect(sanitizeImageInput('abc')).toBeNull()
  })

  it('mengenali error UI Turnstile agar dibersihkan otomatis saat tantangan baru berhasil (MED-03)', () => {
    expect(isTurnstileUiError(CAPTCHA_REQUIRED_MSG)).toBe(true)
    expect(isTurnstileUiError(CAPTCHA_FAILED_MSG)).toBe(true)
    expect(isTurnstileUiError('Verifikasi kedaluwarsa. Memuat ulang tantangan keamanan...')).toBe(
      true
    )
    expect(isTurnstileUiError('Email atau password salah. Coba lagi.')).toBe(false)
    expect(isTurnstileUiError(null)).toBe(false)
  })

  it('mencegah bakuchiol memicu konflik palsu Retinoid + AHA dan menghapus klaim Katalog BPOM tanpa bukti (MED-05)', async () => {
    const conflict = buildConflictMatrixArtifact(
      [
        {
          ingredient_a: 'Retinoid',
          ingredient_b: 'AHA',
          severity: 'hindari',
          risk_title: 'Iritasi barrier',
          clinical_action: 'Pisahkan malam pemakaian.',
        },
      ],
      'Apakah bakuchiol aman digabung glycolic acid?',
      'Bakuchiol umumnya lebih lembut dari retinol.'
    )
    expect(conflict).not.toBeNull()
    // Ensure bakuchiol alone without "retinol" mention does NOT trigger Retinoid + AHA
    const bakuchiolOnly = buildConflictMatrixArtifact(
      [
        {
          ingredient_a: 'Retinoid',
          ingredient_b: 'AHA',
          severity: 'hindari',
          risk_title: 'Iritasi barrier',
          clinical_action: 'Pisahkan malam pemakaian.',
        },
      ],
      'Apakah bakuchiol aman digabung glycolic acid?',
      'Bakuchiol merupakan alternatif lembut nabati.'
    )
    expect(bakuchiolOnly).toBeNull()

    const mockClient = {
      from: () => ({
        select: () => ({
          eq: () => ({
            order: () => ({
              limit: async () => ({
                data: [
                  {
                    id: '1',
                    name: 'Barrier Serum A',
                    brand: 'Brand A',
                    category: 'Serum',
                    key_ingredients: ['Ceramide'],
                    skin_type_fit: ['dry'],
                    price_estimate: 'Rp 95.000',
                    marketplace_url: 'https://example.com/a',
                    listing_type: 'organic',
                    sponsor_weight: 0,
                  },
                  {
                    id: '2',
                    name: 'Barrier Serum B',
                    brand: 'Brand B',
                    category: 'Serum',
                    key_ingredients: ['Ceramide'],
                    skin_type_fit: ['dry'],
                    price_estimate: 'Rp 85.000',
                    marketplace_url: 'https://example.com/b',
                    listing_type: 'organic',
                    sponsor_weight: 0,
                  },
                ],
                error: null,
              }),
            }),
          }),
        }),
      }),
    }
    const comparison = await resolveProductComparisonArtifact({
      supabaseService: mockClient,
      skinType: 'dry',
      userText: 'Bandingkan serum ceramide untuk kulit kering',
      aiContent: '[INTENT:SHOW_PRODUCT_COMPARISON]',
    })
    expect(comparison?.type).toBe('product_comparison')
    if (comparison?.type === 'product_comparison') {
      expect(comparison.payload.title).toBe('Perbandingan Produk Katalog Terkurasi')
      expect(comparison.payload.title).not.toMatch(/BPOM/i)
    }
  })

  it('menjaga header HSTS (Cloudflare Pages _headers), redirect admin, konfigurasi PWA Workbox, Auth redirect, Copy Invarian 23, dan Migration 102', () => {
    const cfHeaders = readFile('public/_headers')
    expect(cfHeaders).toContain('Strict-Transport-Security')

    const supaCfg = readFile('supabase/config.toml')
    expect(supaCfg).toContain('https://admin.skincluv.com/auth/callback')

    const viteCfg = readFile('vite.config.ts')
    expect(viteCfg).toContain('navigateFallbackDenylist')
    expect(viteCfg).toContain("globIgnores: ['**/wasm/**', '**/models/**']")
    expect(viteCfg).toContain("theme_color: '#1f9d97'")
    expect(viteCfg).not.toContain('kesehatan kulit')

    expect(readFile('src/pages/auth/LoginPage.tsx')).not.toContain("navigate(from === '/' ? '/dashboard'")
    expect(readFile('src/pages/auth/ResetPasswordPage.tsx')).not.toContain("navigate('/dashboard'")
    expect(readFile('src/pages/auth/ResetPasswordPage.tsx')).not.toContain('to="/dashboard"')
    expect(readFile('src/pages/app/FaceScanPage.tsx')).toContain('Skin Assessment')
    expect(readFile('src/pages/app/IngredientScanPage.tsx')).toContain('Analisis Komposisi')
    expect(readFile('src/components/chat/InChatProductComparisonCard.tsx')).not.toContain('Katalog BPOM')

    const mig102 = readFile(
      'supabase/migrations/20240001000102_batch_b_streak_mission_consistency.sql'
    )
    expect(mig102).toContain('ELSIF v_um_completed IS TRUE THEN')
    expect(mig102).toContain("IF v_mission.type NOT IN ('daily', 'weekly') THEN")
  })
})
