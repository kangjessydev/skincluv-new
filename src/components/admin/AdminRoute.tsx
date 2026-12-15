import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import { getMainAppDashboardHref, isAdminOnlySurface } from '@/utils/appSurface'

import LoadingScreen from '@/components/ui/LoadingScreen'

const ADMIN_ALL_STAFF_ROLES = [
  'super_admin',
  'admin',
  'tech_lead',
  'business_lead',
  'support_agent',
  'clinical_reviewer',
] as const

const ROLE_GROUP_MAP = {
  business: ['super_admin', 'admin', 'business_lead'],
  users: ['super_admin', 'admin', 'business_lead', 'support_agent'],
  config: ['super_admin', 'admin', 'tech_lead'],
  ai_hub: ['super_admin', 'admin', 'tech_lead', 'clinical_reviewer'],
  governance: ['super_admin', 'admin'],
} as const

export type AdminRoleGroup = keyof typeof ROLE_GROUP_MAP

interface AdminRouteProps {
  roleGroup?: AdminRoleGroup
  allowedRoles?: readonly string[]
  unauthorizedRedirectTo?: string
}

export default function AdminRoute({
  roleGroup,
  allowedRoles,
  unauthorizedRedirectTo,
}: AdminRouteProps) {
  const location = useLocation()
  const { user, isAdmin, userRoles, isInitialized, isLoading } = useAuthStore()

  if (!isInitialized || isLoading) {
    return <LoadingScreen />
  }

  if (!user) {
    if (import.meta.env.DEV) {
      console.warn('[AdminRoute] Belum login. Mengarahkan ke /login')
    }
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  const targetRoles = allowedRoles ?? (roleGroup ? ROLE_GROUP_MAP[roleGroup] : ADMIN_ALL_STAFF_ROLES)
  const isLegacyAdminFallback = userRoles.length === 0 && isAdmin
  const isAuthorized = isLegacyAdminFallback || userRoles.some((r) => targetRoles.includes(r))

  if (!isAuthorized) {
    const isAdminSurface = isAdminOnlySurface()
    if (isAdminSurface && !allowedRoles && !roleGroup && !unauthorizedRedirectTo) {
      const mainApp = getMainAppDashboardHref()
      return (
        <div className="cluv-page is-centered cluv-p-6">
          <div className="cluv-card cluv-container is-narrow cluv-flex-col cluv-gap-4 cluv-text-center">
            <h1 className="cluv-title-card">Akses Portal Admin Ditolak</h1>
            <p className="cluv-body cluv-text-muted">
              Akun yang sedang masuk tidak memiliki hak akses staf pengelola Skincluv.
            </p>
            <div className="cluv-btn-group is-center is-stack-mobile">
              <a href={mainApp.href} className="cluv-btn is-primary is-md">
                Kembali ke Aplikasi Utama
              </a>
              <button
                type="button"
                onClick={() => void supabase.auth.signOut()}
                className="cluv-btn is-outline is-md"
              >
                Keluar &amp; Ganti Akun
              </button>
            </div>
          </div>
        </div>
      )
    }

    const fallbackPath =
      unauthorizedRedirectTo ?? (allowedRoles || roleGroup ? '/admin' : '/dashboard')
    if (import.meta.env.DEV) {
      console.warn(`[AdminRoute] Akses ditolak untuk peran saat ini. Mengarahkan ke ${fallbackPath}:`, {
        email: user.email,
        path: location.pathname,
        isAdmin,
        userRoles,
        targetRoles,
      })
    }
    return <Navigate to={fallbackPath} replace />
  }

  return <Outlet />
}
