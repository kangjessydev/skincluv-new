import { describe, it, expect } from 'vitest'
import { getAdminPermissions, sanitizeAdminError } from '@/utils/adminPermissions'

describe('getAdminPermissions — RBAC Matrix & Invarian 16 (CS Isolation)', () => {
  it('memberikan akses penuh kepada super_admin dan admin legacy', () => {
    for (const role of ['super_admin', 'admin']) {
      const perms = getAdminPermissions([role], true)
      expect(perms.isSuper).toBe(true)
      expect(perms.canSeeBusiness).toBe(true)
      expect(perms.canSeeUsers).toBe(true)
      expect(perms.canSeeConfig).toBe(true)
      expect(perms.canSeeAiBrain).toBe(true)
      expect(perms.canManageRoles).toBe(true)
      expect(perms.canAssignSuperAdmin).toBe(true)
    }
    expect(getAdminPermissions(['super_admin'], true).roleBadgeInfo).toEqual({
      label: 'Super Admin',
      className: 'is-purple',
    })
    expect(getAdminPermissions(['admin'], false).roleBadgeInfo).toEqual({
      label: 'Administrator',
      className: 'is-purple',
    })
  })

  it('mengisolasi support_agent secara ketat bahkan saat flag isAdmin=true (Invarian 16)', () => {
    const perms = getAdminPermissions(['support_agent'], true)
    expect(perms).toEqual({
      isSuper: false,
      canSeeBusiness: false,
      canSeeUsers: true,
      canSeeConfig: false,
      canSeeAiBrain: false,
      canManageRoles: false,
      canAssignSuperAdmin: false,
      roleBadgeInfo: { label: 'Customer Support', className: 'is-blue' },
    })
  })

  it('memisahkan izin tech_lead, business_lead, dan clinical_reviewer secara tepat', () => {
    expect(getAdminPermissions(['tech_lead'], false)).toEqual({
      isSuper: false,
      canSeeBusiness: false,
      canSeeUsers: false,
      canSeeConfig: true,
      canSeeAiBrain: true,
      canManageRoles: true,
      canAssignSuperAdmin: false,
      roleBadgeInfo: { label: 'Tech Lead', className: 'is-teal' },
    })

    expect(getAdminPermissions(['business_lead'], false)).toEqual({
      isSuper: false,
      canSeeBusiness: true,
      canSeeUsers: true,
      canSeeConfig: false,
      canSeeAiBrain: false,
      canManageRoles: false,
      canAssignSuperAdmin: false,
      roleBadgeInfo: { label: 'Business Lead', className: 'is-gold' },
    })

    expect(getAdminPermissions(['clinical_reviewer'], false)).toEqual({
      isSuper: false,
      canSeeBusiness: false,
      canSeeUsers: false,
      canSeeConfig: false,
      canSeeAiBrain: true,
      canManageRoles: false,
      canAssignSuperAdmin: false,
      roleBadgeInfo: { label: 'Formula Reviewer', className: 'is-teal' },
    })
  })

  it('menangani role kosong (isAdmin=false vs legacy fallback isAdmin=true) dan role tak dikenal', () => {
    const nonAdmin = getAdminPermissions([], false)
    expect(nonAdmin).toEqual({
      isSuper: false,
      canSeeBusiness: false,
      canSeeUsers: false,
      canSeeConfig: false,
      canSeeAiBrain: false,
      canManageRoles: false,
      canAssignSuperAdmin: false,
      roleBadgeInfo: { label: 'Staff', className: 'is-neutral' },
    })

    const legacyAdmin = getAdminPermissions([], true)
    expect(legacyAdmin.isSuper).toBe(true)
    expect(legacyAdmin.canAssignSuperAdmin).toBe(true)
    expect(legacyAdmin.roleBadgeInfo).toEqual({ label: 'Administrator', className: 'is-purple' })

    const unknownRole = getAdminPermissions(['viewer_readonly'], true)
    expect(unknownRole.isSuper).toBe(false)
    expect(unknownRole.roleBadgeInfo).toEqual({ label: 'Administrator', className: 'is-purple' })
  })

  it('menerapkan prioritas badge multi-role dan menggabungkan izin secara aditif', () => {
    const leadAndBiz = getAdminPermissions(['business_lead', 'tech_lead'], false)
    expect(leadAndBiz.roleBadgeInfo).toEqual({ label: 'Tech Lead', className: 'is-teal' })
    expect(leadAndBiz.canSeeBusiness).toBe(true)
    expect(leadAndBiz.canSeeConfig).toBe(true)

    const superAndSupport = getAdminPermissions(['support_agent', 'super_admin'], true)
    expect(superAndSupport.roleBadgeInfo).toEqual({ label: 'Super Admin', className: 'is-purple' })
    expect(superAndSupport.isSuper).toBe(true)
  })
})

describe('sanitizeAdminError — Proteksi Kebocoran Skema DB', () => {
  const FALLBACK = 'Terjadi kesalahan sistem admin.'

  it('mengembalikan fallback saat error null, string kosong, whitespace, atau tanpa message', () => {
    expect(sanitizeAdminError(null, FALLBACK)).toBe(FALLBACK)
    expect(sanitizeAdminError(undefined, FALLBACK)).toBe(FALLBACK)
    expect(sanitizeAdminError(new Error(''), FALLBACK)).toBe(FALLBACK)
    expect(sanitizeAdminError({ message: '   \n\t ' }, FALLBACK)).toBe(FALLBACK)
    expect(sanitizeAdminError('plain string error', FALLBACK)).toBe(FALLBACK)
  })

  it('memetakan galat migrasi/schema cache ke pesan ramah Migration 097', () => {
    const migrationMsg =
      'Fungsi backend admin terbaru (Migration 097) belum tersedia di server database. Jalankan push migrasi terlebih dahulu.'

    expect(sanitizeAdminError(new Error('Could not find the function public.admin_get_users in schema cache'), FALLBACK)).toBe(
      migrationMsg
    )
    expect(sanitizeAdminError({ message: 'function admin_get_logs does not exist' }, FALLBACK)).toBe(
      migrationMsg
    )
    expect(sanitizeAdminError(new Error('PGRST202: schema cache stale'), FALLBACK)).toBe(migrationMsg)
  })

  it('menyembunyikan kebocoran detail internal PostgreSQL SQL dan meneruskan pesan bisnis sah', () => {
    const leakedMessages = [
      'relation "private_secret_table" leaked',
      'column "internal_hash" missing',
      'syntax error at or near "SELECT"',
      'new row violates check constraint "chk_positive"',
      'duplicate key violates unique constraint "pk_users"',
    ]

    for (const msg of leakedMessages) {
      expect(sanitizeAdminError(new Error(msg), FALLBACK)).toBe(FALLBACK)
    }

    expect(sanitizeAdminError(new Error('Nominal adjustment melebihi batas harian'), FALLBACK)).toBe(
      'Nominal adjustment melebihi batas harian'
    )
  })
})
