// src/utils/adminPermissions.ts
// Shared RBAC permission matrix aligned with AdminRoute.tsx and Invariant 19/23 labels.

export interface AdminRoleBadge {
  label: string
  className: string
}

export interface AdminPermissions {
  isSuper: boolean
  canSeeBusiness: boolean
  canSeeUsers: boolean
  canSeeConfig: boolean
  canSeeAiBrain: boolean
  canManageRoles: boolean
  canAssignSuperAdmin: boolean
  roleBadgeInfo: AdminRoleBadge
}

function resolveRoleBadge(userRoles: string[], isAdmin: boolean): AdminRoleBadge {
  if (userRoles.includes('super_admin')) {
    return { label: 'Super Admin', className: 'is-purple' }
  }
  if (userRoles.includes('tech_lead')) {
    return { label: 'Tech Lead', className: 'is-teal' }
  }
  if (userRoles.includes('business_lead')) {
    return { label: 'Business Lead', className: 'is-gold' }
  }
  if (userRoles.includes('support_agent')) {
    return { label: 'Customer Support', className: 'is-blue' }
  }
  if (userRoles.includes('clinical_reviewer')) {
    return { label: 'Formula Reviewer', className: 'is-teal' }
  }
  if (userRoles.includes('admin') || isAdmin) {
    return { label: 'Administrator', className: 'is-purple' }
  }
  return { label: 'Staff', className: 'is-neutral' }
}

export function getAdminPermissions(userRoles: string[], isAdmin: boolean): AdminPermissions {
  const isSuper =
    userRoles.includes('super_admin') ||
    userRoles.includes('admin') ||
    (userRoles.length === 0 && isAdmin)

  return {
    isSuper,
    canSeeBusiness: isSuper || userRoles.includes('business_lead'),
    canSeeUsers: isSuper || userRoles.includes('business_lead') || userRoles.includes('support_agent'),
    canSeeConfig: isSuper || userRoles.includes('tech_lead'),
    canSeeAiBrain: isSuper || userRoles.includes('tech_lead') || userRoles.includes('clinical_reviewer'),
    canManageRoles: isSuper || userRoles.includes('tech_lead'),
    canAssignSuperAdmin: isSuper,
    roleBadgeInfo: resolveRoleBadge(userRoles, isAdmin),
  }
}

export function sanitizeAdminError(err: unknown, fallback: string): string {
  const raw =
    err instanceof Error
      ? err.message
      : typeof err === 'object' && err !== null && 'message' in err
        ? String((err as { message?: unknown }).message ?? '')
        : ''

  if (!raw.trim()) return fallback

  if (
    raw.includes('schema cache') ||
    raw.includes('Could not find the function') ||
    raw.includes('does not exist')
  ) {
    return 'Fungsi backend admin terbaru (Migration 097) belum tersedia di server database. Jalankan push migrasi terlebih dahulu.'
  }

  if (/relation |column |syntax error|violates check|constraint /i.test(raw)) {
    return fallback
  }

  return raw
}
