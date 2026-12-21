import { describe, expect, it } from 'vitest'
import {
  getAdminPortalHref,
  getDefaultAuthenticatedPath,
  getMainAppDashboardHref,
  getSafeHttpOrigin,
  resolveAppSurface,
} from '@/utils/appSurface'
import { getAdminPermissions } from '@/utils/adminPermissions'
import {
  CORE_ADMIN_NAV_ITEMS,
  filterAdminNavByPermissions,
  hasNavPermission,
  resolveAllowedAdminTab,
} from '@/components/admin/adminNavConfig'

describe('App Surface Isolation & Streamlined Admin Navigation', () => {
  it('meresolusi mode surface build vs hostname admin.* secara aman', () => {
    expect(resolveAppSurface('admin', 'skincluv.com')).toBe('admin')
    expect(resolveAppSurface('app', 'admin.skincluv.com')).toBe('app')
    expect(resolveAppSurface('all', 'localhost')).toBe('all')
    expect(resolveAppSurface(undefined, 'admin.skincluv.com')).toBe('admin')
    expect(resolveAppSurface(undefined, 'skincluv.com')).toBe('all')
    expect(resolveAppSurface(undefined, 'localhost')).toBe('all')
  })

  it('mengarahkan rute terautentikasi dan tautan lintas-origin dengan sanitasi URL ketat (Skinsistant-First)', () => {
    expect(getDefaultAuthenticatedPath('admin')).toBe('/admin')
    expect(getDefaultAuthenticatedPath('app')).toBe('/chatbot')
    expect(getDefaultAuthenticatedPath('all')).toBe('/chatbot')

    expect(getSafeHttpOrigin('https://skincluv.com/chatbot')).toBe('https://skincluv.com')
    expect(getSafeHttpOrigin('javascript:alert(1)')).toBeNull()
    expect(getSafeHttpOrigin('data:text/html,<script>alert(1)</script>')).toBeNull()

    expect(getMainAppDashboardHref('admin', 'https://skincluv.com')).toEqual({
      href: 'https://skincluv.com/chatbot',
      isExternal: true,
    })
    expect(getMainAppDashboardHref('admin', 'javascript:alert(1)')).toEqual({
      href: 'https://skincluv.com/chatbot',
      isExternal: true,
    })
    expect(getMainAppDashboardHref('app')).toEqual({
      href: '/chatbot',
      isExternal: false,
    })
    expect(getMainAppDashboardHref('all')).toEqual({
      href: '/chatbot',
      isExternal: false,
    })

    expect(getAdminPortalHref('app')).toEqual({
      href: 'https://admin.skincluv.com/admin',
      isExternal: true,
    })
    expect(getAdminPortalHref('app', 'javascript:alert(1)')).toEqual({
      href: 'https://admin.skincluv.com/admin',
      isExternal: true,
    })
    expect(getAdminPortalHref('all')).toEqual({
      href: '/admin',
      isExternal: false,
    })
  })

  it('mengunci tepat 5 menu inti admin ADR 003 dan menyaring akses seluruh 5 peran RBAC', () => {
    expect(CORE_ADMIN_NAV_ITEMS).toHaveLength(5)
    expect(CORE_ADMIN_NAV_ITEMS.map((i) => i.to)).toEqual([
      '/admin',
      '/admin/users',
      '/admin/transactions',
      '/admin/products',
      '/admin/settings',
    ])
    expect(CORE_ADMIN_NAV_ITEMS.map((i) => i.label)).toEqual([
      'Ringkasan',
      'Pengguna',
      'Transaksi & Paket',
      'Katalog Produk',
      'Pengaturan AI & Pesan CS',
    ])

    const superPerms = getAdminPermissions(['super_admin'], true)
    expect(filterAdminNavByPermissions(CORE_ADMIN_NAV_ITEMS, superPerms).map((i) => i.to)).toEqual([
      '/admin',
      '/admin/users',
      '/admin/transactions',
      '/admin/products',
      '/admin/settings',
    ])

    const businessPerms = getAdminPermissions(['business_lead'], false)
    expect(filterAdminNavByPermissions(CORE_ADMIN_NAV_ITEMS, businessPerms).map((i) => i.to)).toEqual([
      '/admin',
      '/admin/users',
      '/admin/transactions',
      '/admin/settings',
    ])

    const techPerms = getAdminPermissions(['tech_lead'], false)
    expect(filterAdminNavByPermissions(CORE_ADMIN_NAV_ITEMS, techPerms).map((i) => i.to)).toEqual([
      '/admin',
      '/admin/products',
      '/admin/settings',
    ])

    // Invarian 16: support_agent tetap terisolasi meski flag isAdmin=true
    const supportPerms = getAdminPermissions(['support_agent'], true)
    expect(filterAdminNavByPermissions(CORE_ADMIN_NAV_ITEMS, supportPerms).map((i) => i.to)).toEqual([
      '/admin',
      '/admin/users',
      '/admin/settings',
    ])

    const clinicalPerms = getAdminPermissions(['clinical_reviewer'], false)
    expect(filterAdminNavByPermissions(CORE_ADMIN_NAV_ITEMS, clinicalPerms).map((i) => i.to)).toEqual([
      '/admin',
      '/admin/products',
    ])

    const noRolePerms = getAdminPermissions([], false)
    expect(filterAdminNavByPermissions(CORE_ADMIN_NAV_ITEMS, noRolePerms).map((i) => i.to)).toEqual([
      '/admin',
    ])

    const legacyAdminPerms = getAdminPermissions([], true)
    expect(filterAdminNavByPermissions(CORE_ADMIN_NAV_ITEMS, legacyAdminPerms)).toHaveLength(5)

    // Multi-role aditif tetap tidak membuka Transaksi bagi support_agent + clinical_reviewer
    const hybridPerms = getAdminPermissions(['support_agent', 'clinical_reviewer'], false)
    expect(filterAdminNavByPermissions(CORE_ADMIN_NAV_ITEMS, hybridPerms).map((i) => i.to)).toEqual([
      '/admin',
      '/admin/users',
      '/admin/products',
      '/admin/settings',
    ])

    expect(hasNavPermission('always', noRolePerms)).toBe(true)
    expect(hasNavPermission('users', supportPerms)).toBe(true)
    expect(hasNavPermission('business', supportPerms)).toBe(false)
    expect(hasNavPermission('config_or_ai_hub', clinicalPerms)).toBe(true)
    expect(hasNavPermission('config_or_ai_hub', businessPerms)).toBe(false)
    expect(hasNavPermission('config_or_users', techPerms)).toBe(true)
    expect(hasNavPermission('config_or_users', clinicalPerms)).toBe(false)
  })

  it('meresolusi tab admin aktif secara fail-closed melalui resolveAllowedAdminTab', () => {
    const settingsTabs = ['model', 'prompt', 'pesan-cs'] as const
    expect(resolveAllowedAdminTab('model', settingsTabs, 'pesan-cs')).toBe('model')
    expect(resolveAllowedAdminTab('prompt', settingsTabs, 'model')).toBe('prompt')
    expect(resolveAllowedAdminTab('pesan-cs', settingsTabs, 'model')).toBe('pesan-cs')

    // Null, string kosong, dan spasi jatuh ke fallback
    expect(resolveAllowedAdminTab(null, settingsTabs, 'model')).toBe('model')
    expect(resolveAllowedAdminTab('', settingsTabs, 'model')).toBe('model')
    expect(resolveAllowedAdminTab('   ', settingsTabs, 'model')).toBe('model')

    // Isolasi per-peran & penolakan input tidak sah / case mismatch / prototype key
    expect(resolveAllowedAdminTab('model', ['pesan-cs'] as const, 'pesan-cs')).toBe('pesan-cs')
    expect(resolveAllowedAdminTab('prompt', ['pesan-cs'] as const, 'pesan-cs')).toBe('pesan-cs')
    expect(resolveAllowedAdminTab('pesan-cs', ['model', 'prompt'] as const, 'model')).toBe('model')
    expect(resolveAllowedAdminTab('produk', ['bahan'] as const, 'bahan')).toBe('bahan')
    expect(resolveAllowedAdminTab('MODEL', settingsTabs, 'pesan-cs')).toBe('pesan-cs')
    expect(resolveAllowedAdminTab('__proto__', settingsTabs, 'pesan-cs')).toBe('pesan-cs')
    expect(resolveAllowedAdminTab('constructor', settingsTabs, 'pesan-cs')).toBe('pesan-cs')
    expect(resolveAllowedAdminTab('toString', settingsTabs, 'pesan-cs')).toBe('pesan-cs')
    expect(resolveAllowedAdminTab('../admin', settingsTabs, 'pesan-cs')).toBe('pesan-cs')

    // Daftar tab kosong tetap jatuh ke fallback
    expect(resolveAllowedAdminTab('model', [] as const, 'pesan-cs')).toBe('pesan-cs')
  })
})
