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
  ADVANCED_ADMIN_NAV_ITEMS,
  CORE_ADMIN_NAV_ITEMS,
  filterAdminNavByPermissions,
  isAdvancedAdminRoute,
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

  it('membatasi Menu Utama Admin ke 5 item inti dan menyaring menu per peran RBAC', () => {
    expect(CORE_ADMIN_NAV_ITEMS).toHaveLength(5)
    expect(CORE_ADMIN_NAV_ITEMS.map((i) => i.to)).toEqual([
      '/admin',
      '/admin/users',
      '/admin/transactions',
      '/admin/products',
      '/admin/models',
    ])

    const superPerms = getAdminPermissions(['super_admin'], true)
    expect(filterAdminNavByPermissions(CORE_ADMIN_NAV_ITEMS, superPerms)).toHaveLength(5)
    expect(filterAdminNavByPermissions(ADVANCED_ADMIN_NAV_ITEMS, superPerms)).toHaveLength(12)

    const supportPerms = getAdminPermissions(['support_agent'], true)
    expect(filterAdminNavByPermissions(CORE_ADMIN_NAV_ITEMS, supportPerms).map((i) => i.to)).toEqual([
      '/admin',
      '/admin/users',
    ])
    expect(filterAdminNavByPermissions(ADVANCED_ADMIN_NAV_ITEMS, supportPerms).map((i) => i.to)).toEqual([
      '/admin/inbox',
    ])
  })

  it('mendeteksi rute lanjutan vs rute inti agar grup sidebar otomatis terbuka saat diakses langsung', () => {
    expect(isAdvancedAdminRoute('/admin/system-health')).toBe(true)
    expect(isAdvancedAdminRoute('/admin/inbox')).toBe(true)
    expect(isAdvancedAdminRoute('/admin/knowledge/ingredients')).toBe(true)
    expect(isAdvancedAdminRoute('/admin/training/datasets')).toBe(true)
    expect(isAdvancedAdminRoute('/admin/users')).toBe(false)
    expect(isAdvancedAdminRoute('/admin')).toBe(false)
  })
})
