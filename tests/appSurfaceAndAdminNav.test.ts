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

  it('mengarahkan rute terautentikasi dan tautan lintas-origin dengan sanitasi URL ketat (Workspace Sintesis)', () => {
    expect(getDefaultAuthenticatedPath('admin')).toBe('/admin')
    expect(getDefaultAuthenticatedPath('app')).toBe('/dashboard')
    expect(getDefaultAuthenticatedPath('all')).toBe('/dashboard')

    expect(getSafeHttpOrigin('https://skincluv.com/dashboard')).toBe('https://skincluv.com')
    expect(getSafeHttpOrigin('javascript:alert(1)')).toBeNull()
    expect(getSafeHttpOrigin('data:text/html,<script>alert(1)</script>')).toBeNull()

    expect(getMainAppDashboardHref('admin', 'https://skincluv.com')).toEqual({
      href: 'https://skincluv.com/dashboard',
      isExternal: true,
    })
    expect(getMainAppDashboardHref('admin', 'javascript:alert(1)')).toEqual({
      href: 'https://skincluv.com/dashboard',
      isExternal: true,
    })
    expect(getMainAppDashboardHref('app')).toEqual({
      href: '/dashboard',
      isExternal: false,
    })
    expect(getMainAppDashboardHref('all')).toEqual({
      href: '/dashboard',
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

  it('mengunci tepat 5 menu datar Skincluv Sintesis dan menyaring akses seluruh 5 peran RBAC', () => {
    expect(CORE_ADMIN_NAV_ITEMS).toHaveLength(5)
    expect(CORE_ADMIN_NAV_ITEMS.map((i) => i.to)).toEqual([
      '/admin',
      '/admin/billing',
      '/admin/widgets',
      '/admin/compliance',
      '/admin/operations',
    ])
    expect(CORE_ADMIN_NAV_ITEMS.map((i) => i.label)).toEqual([
      'Beranda',
      'Pelanggan & Tagihan',
      'Widget Brand',
      'Kepatuhan & Bahan',
      'Pesan CS & Sistem',
    ])

    const superPerms = getAdminPermissions(['super_admin'], true)
    expect(filterAdminNavByPermissions(CORE_ADMIN_NAV_ITEMS, superPerms).map((i) => i.to)).toEqual([
      '/admin',
      '/admin/billing',
      '/admin/widgets',
      '/admin/compliance',
      '/admin/operations',
    ])

    const businessPerms = getAdminPermissions(['business_lead'], false)
    expect(filterAdminNavByPermissions(CORE_ADMIN_NAV_ITEMS, businessPerms).map((i) => i.to)).toEqual([
      '/admin',
      '/admin/billing',
      '/admin/widgets',
      '/admin/operations',
    ])

    const techPerms = getAdminPermissions(['tech_lead'], false)
    expect(filterAdminNavByPermissions(CORE_ADMIN_NAV_ITEMS, techPerms).map((i) => i.to)).toEqual([
      '/admin',
      '/admin/widgets',
      '/admin/compliance',
      '/admin/operations',
    ])

    // Invarian 16: support_agent tetap terisolasi meski flag isAdmin=true
    const supportPerms = getAdminPermissions(['support_agent'], true)
    expect(filterAdminNavByPermissions(CORE_ADMIN_NAV_ITEMS, supportPerms).map((i) => i.to)).toEqual([
      '/admin',
      '/admin/billing',
      '/admin/operations',
    ])

    const clinicalPerms = getAdminPermissions(['clinical_reviewer'], false)
    expect(filterAdminNavByPermissions(CORE_ADMIN_NAV_ITEMS, clinicalPerms).map((i) => i.to)).toEqual([
      '/admin',
      '/admin/compliance',
    ])

    const noRolePerms = getAdminPermissions([], false)
    expect(filterAdminNavByPermissions(CORE_ADMIN_NAV_ITEMS, noRolePerms).map((i) => i.to)).toEqual([
      '/admin',
    ])

    const legacyAdminPerms = getAdminPermissions([], true)
    expect(filterAdminNavByPermissions(CORE_ADMIN_NAV_ITEMS, legacyAdminPerms)).toHaveLength(5)

    // Multi-role aditif tidak membuka Widget Brand bagi support_agent + clinical_reviewer
    const hybridPerms = getAdminPermissions(['support_agent', 'clinical_reviewer'], false)
    expect(filterAdminNavByPermissions(CORE_ADMIN_NAV_ITEMS, hybridPerms).map((i) => i.to)).toEqual([
      '/admin',
      '/admin/billing',
      '/admin/compliance',
      '/admin/operations',
    ])

    expect(hasNavPermission('always', noRolePerms)).toBe(true)
    expect(hasNavPermission('users', supportPerms)).toBe(true)
    expect(hasNavPermission('widgets', supportPerms)).toBe(false)
    expect(hasNavPermission('widgets', businessPerms)).toBe(true)
    expect(hasNavPermission('widgets', techPerms)).toBe(true)
    expect(hasNavPermission('ai_hub', clinicalPerms)).toBe(true)
    expect(hasNavPermission('ai_hub', businessPerms)).toBe(false)
    expect(hasNavPermission('operations', techPerms)).toBe(true)
    expect(hasNavPermission('operations', clinicalPerms)).toBe(false)
  })

  it('meresolusi tab admin aktif secara fail-closed melalui resolveAllowedAdminTab', () => {
    const opsTabs = ['pesan-cs', 'biaya-ai', 'pengaturan'] as const
    expect(resolveAllowedAdminTab('pesan-cs', opsTabs, 'pengaturan')).toBe('pesan-cs')
    expect(resolveAllowedAdminTab('biaya-ai', opsTabs, 'pesan-cs')).toBe('biaya-ai')
    expect(resolveAllowedAdminTab('pengaturan', opsTabs, 'pesan-cs')).toBe('pengaturan')

    // Null, string kosong, dan spasi jatuh ke fallback
    expect(resolveAllowedAdminTab(null, opsTabs, 'pesan-cs')).toBe('pesan-cs')
    expect(resolveAllowedAdminTab('', opsTabs, 'pesan-cs')).toBe('pesan-cs')
    expect(resolveAllowedAdminTab('   ', opsTabs, 'pesan-cs')).toBe('pesan-cs')

    // Isolasi per-peran & penolakan input tidak sah / case mismatch / prototype key
    expect(resolveAllowedAdminTab('biaya-ai', ['pesan-cs'] as const, 'pesan-cs')).toBe('pesan-cs')
    expect(resolveAllowedAdminTab('pengaturan', ['pesan-cs'] as const, 'pesan-cs')).toBe('pesan-cs')
    expect(resolveAllowedAdminTab('pesan-cs', ['pengaturan'] as const, 'pengaturan')).toBe('pengaturan')
    expect(resolveAllowedAdminTab('tagihan', ['pelanggan'] as const, 'pelanggan')).toBe('pelanggan')
    expect(resolveAllowedAdminTab('PESAN-CS', opsTabs, 'pengaturan')).toBe('pengaturan')
    expect(resolveAllowedAdminTab('__proto__', opsTabs, 'pesan-cs')).toBe('pesan-cs')
    expect(resolveAllowedAdminTab('constructor', opsTabs, 'pesan-cs')).toBe('pesan-cs')
    expect(resolveAllowedAdminTab('toString', opsTabs, 'pesan-cs')).toBe('pesan-cs')
    expect(resolveAllowedAdminTab('../admin', opsTabs, 'pesan-cs')).toBe('pesan-cs')

    // Daftar tab kosong tetap jatuh ke fallback
    expect(resolveAllowedAdminTab('pengaturan', [] as const, 'pesan-cs')).toBe('pesan-cs')
  })
})
