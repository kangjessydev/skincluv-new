import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  validateContactPayload,
  verifyTurnstileSiteverifyPayload,
} from '../supabase/functions/submit-contact/validation'
import {
  CONTACT_CATEGORY_LABELS,
  computeInboxStats,
  filterContactMessages,
  type ContactMessageRow,
} from '@/components/admin/inbox/contactInboxTypes'

const ROOT_DIR = path.resolve(import.meta.dirname, '..')
const readRepo = (rel: string) => fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8')

describe('Batch D-1 WebP Assets, Server-Verified Contact Form & Admin CS Inbox', () => {
  it('memvalidasi payload submit-contact dan menolak input tidak sah', () => {
    const valid = validateContactPayload({
      name: '  Sari  ',
      email: '  Sari@Example.COM ',
      category: 'transaksi',
      message: '  Tolong cek INV-12345  ',
      captcha_token: '  tok_abc  ',
    })
    expect(valid).toEqual({
      ok: true,
      data: {
        name: 'Sari',
        email: 'sari@example.com',
        category: 'transaksi',
        message: 'Tolong cek INV-12345',
        captchaToken: 'tok_abc',
      },
    })

    expect(
      validateContactPayload({
        name: 'Sari',
        email: 'bukan-email',
        category: 'transaksi',
        message: 'Halo admin',
      }).ok
    ).toBe(false)
    expect(
      validateContactPayload({
        name: 'Sari',
        email: 'sari@example.com',
        category: 'spam',
        message: 'Halo admin',
      }).ok
    ).toBe(false)
    expect(
      validateContactPayload({
        name: 'Sari',
        email: 'sari@example.com',
        category: 'lainnya',
        message: 'hi',
      }).ok
    ).toBe(false)
  })

  it('memverifikasi response siteverify Turnstile fail-closed (success + action + hostname)', () => {
    const hosts = new Set(['skincluv.com', 'app.skincluv.com'])
    expect(
      verifyTurnstileSiteverifyPayload(
        { success: true, action: 'contact', hostname: 'skincluv.com' },
        'contact',
        hosts
      )
    ).toBe(true)
    expect(
      verifyTurnstileSiteverifyPayload(
        { success: false, action: 'contact', hostname: 'skincluv.com' },
        'contact',
        hosts
      )
    ).toBe(false)
    expect(
      verifyTurnstileSiteverifyPayload(
        { success: true, action: 'login', hostname: 'skincluv.com' },
        'contact',
        hosts
      )
    ).toBe(false)
    expect(
      verifyTurnstileSiteverifyPayload(
        { success: true, action: 'contact', hostname: 'evil.example' },
        'contact',
        hosts
      )
    ).toBe(false)
    expect(verifyTurnstileSiteverifyPayload(null, 'contact', hosts)).toBe(false)
  })

  it('menghitung KPI dan memfilter tiket Admin CS Inbox secara akurat', () => {
    const rows: ContactMessageRow[] = [
      {
        id: '1',
        user_id: null,
        name: 'Dina',
        email: 'dina@example.com',
        category: 'transaksi',
        message: 'Cek tagihan INV-101',
        status: 'open',
        admin_notes: null,
        created_at: '2026-12-20T01:00:00Z',
        updated_at: '2026-12-20T01:00:00Z',
      },
      {
        id: '2',
        user_id: null,
        name: 'Bima',
        email: 'bima@example.com',
        category: 'privasi',
        message: 'Hapus data wajah saya',
        status: 'in_progress',
        admin_notes: 'Sedang diverifikasi CS',
        created_at: '2026-12-20T02:00:00Z',
        updated_at: '2026-12-20T02:00:00Z',
      },
      {
        id: '3',
        user_id: null,
        name: 'Lina',
        email: 'lina@example.com',
        category: 'refund',
        message: 'Refund selesai',
        status: 'resolved',
        admin_notes: 'Lunas',
        created_at: '2026-12-20T03:00:00Z',
        updated_at: '2026-12-20T03:00:00Z',
      },
    ]

    expect(CONTACT_CATEGORY_LABELS.kuota).toBe('Kuota & Paket')
    expect(Object.values(CONTACT_CATEGORY_LABELS).join(' ')).not.toMatch(/AI Credits|Koin/i)

    expect(computeInboxStats(rows)).toEqual({
      total: 3,
      open: 1,
      inProgress: 1,
      resolved: 1,
    })
    expect(
      filterContactMessages(rows, { status: 'open', category: 'all', query: 'inv-101' }).map(
        (r) => r.id
      )
    ).toEqual(['1'])
    expect(
      filterContactMessages(rows, { status: 'all', category: 'privasi', query: 'diverifikasi' }).map(
        (r) => r.id
      )
    ).toEqual(['2'])
  })

  it('menjaga ukuran aset public/images (< 150 KB total), hapus aset B2C/WASM/models yatim, config submit-contact, Migration 103 & a11y modal', () => {
    const imgDir = path.join(ROOT_DIR, 'public/images')
    const kept = ['skincare-routine-warmth.webp']
    let totalBytes = 0
    for (const file of kept) {
      const stat = fs.statSync(path.join(imgDir, file))
      expect(stat.size).toBeLessThan(150 * 1024)
      totalBytes += stat.size
    }
    expect(totalBytes).toBeLessThan(150 * 1024)

    for (const removed of [
      'clay-stickers.jpg',
      'notion-clay-girl.jpg',
      'hero-skincare-friend.jpg',
      'mirror-skin-note.webp',
      'notion-2d-girl.webp',
    ]) {
      expect(fs.existsSync(path.join(imgDir, removed))).toBe(false)
    }
    expect(fs.existsSync(path.join(ROOT_DIR, 'public/wasm'))).toBe(false)
    expect(fs.existsSync(path.join(ROOT_DIR, 'public/models'))).toBe(false)
    expect(fs.existsSync(path.join(ROOT_DIR, 'src/assets'))).toBe(false)

    const configToml = readRepo('supabase/config.toml')
    expect(configToml).toContain('[functions.submit-contact]')
    expect(configToml).toContain('entrypoint = "./functions/submit-contact/index.ts"')

    const mig103 = readRepo(
      'supabase/migrations/20240001000103_batch_d1_contact_inbox_rls_and_notes.sql'
    )
    expect(mig103).toContain('DROP POLICY IF EXISTS "contact_messages_public_insert"')
    expect(mig103).toContain('DROP POLICY IF EXISTS "contact_messages_admin_all"')
    expect(mig103).toContain('public.has_users_crm_role()')

    const stripComments = (src: string) =>
      src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')
    const modalPrimitive = stripComments(readRepo('src/components/ui/Modal.tsx'))
    expect(modalPrimitive).toContain('@radix-ui/react-dialog')
    expect(modalPrimitive).toContain('Dialog.Content')

    const modal = stripComments(readRepo('src/components/admin/inbox/ContactMessageDetailModal.tsx'))
    const usesUiModal =
      /import\s*\{[^}]*\bModal\b[^}]*\}\s*from\s*['"]@\/components\/ui['"]/.test(modal) &&
      /<Modal(?:\s|>)/.test(modal)
    const hasLiteralAria = modal.includes('role="dialog"') && modal.includes('aria-modal="true"')
    expect(usesUiModal || hasLiteralAria).toBe(true)
  })
})
