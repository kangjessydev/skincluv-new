// src/utils/appSurface.ts
// Surface isolation resolver for unified dev (`all`), consumer (`app`), and `admin.skincluv.com` (`admin`).

export type AppSurfaceMode = 'all' | 'app' | 'admin'

export function resolveAppSurface(envSurface?: string, hostname?: string): AppSurfaceMode {
  const normalizedEnv = envSurface?.trim().toLowerCase()
  if (normalizedEnv === 'admin' || normalizedEnv === 'app' || normalizedEnv === 'all') {
    return normalizedEnv
  }
  const normalizedHost = (hostname ?? '').trim().toLowerCase()
  if (normalizedHost.startsWith('admin.')) {
    return 'admin'
  }
  return 'all'
}

export function getCurrentAppSurface(): AppSurfaceMode {
  return resolveAppSurface(
    import.meta.env.VITE_APP_SURFACE,
    typeof window !== 'undefined' ? window.location.hostname : undefined
  )
}

export function isAdminOnlySurface(): boolean {
  return getCurrentAppSurface() === 'admin'
}

export function getDefaultAuthenticatedPath(
  surface: AppSurfaceMode = getCurrentAppSurface()
): string {
  return surface === 'admin' ? '/admin' : '/dashboard'
}

export function getSafeHttpOrigin(raw?: string): string | null {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed) return null
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null
    return parsed.origin
  } catch {
    return null
  }
}

export function getMainAppDashboardHref(
  surface: AppSurfaceMode = getCurrentAppSurface(),
  envMainUrl: string | undefined = import.meta.env.VITE_MAIN_APP_URL
): { href: string; isExternal: boolean } {
  if (surface === 'admin') {
    const origin = getSafeHttpOrigin(envMainUrl) ?? 'https://skincluv.com'
    return { href: `${origin}/dashboard`, isExternal: true }
  }
  return { href: '/dashboard', isExternal: false }
}

export function getAdminPortalHref(
  surface: AppSurfaceMode = getCurrentAppSurface(),
  envAdminUrl: string | undefined = import.meta.env.VITE_ADMIN_APP_URL
): { href: string; isExternal: boolean } {
  if (surface === 'app') {
    const origin = getSafeHttpOrigin(envAdminUrl) ?? 'https://admin.skincluv.com'
    return { href: `${origin}/admin`, isExternal: true }
  }
  return { href: '/admin', isExternal: false }
}
