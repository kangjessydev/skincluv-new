import { supabase } from '@/lib/supabase'
import type { AdminAuditLog } from '@/types/database'
import { sanitizeAdminError } from '@/utils/adminPermissions'

export interface FetchAuditLogsParams {
  actionFilter: string
  targetFilter: string
  roleFilter: string
  limit?: number
}

export interface FetchAuditLogsResult {
  items: AdminAuditLog[]
  totalCount: number
}

export async function fetchAdminAuditLogs({
  actionFilter,
  targetFilter,
  roleFilter,
  limit = 300,
}: FetchAuditLogsParams): Promise<FetchAuditLogsResult> {
  let query = supabase
    .from('admin_audit_logs')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .limit(limit)

  if (actionFilter.startsWith('PREFIX:')) {
    const prefix = actionFilter.slice(7)
    query = query.like('action', `${prefix}%`)
  } else if (actionFilter !== 'ALL') {
    query = query.eq('action', actionFilter)
  }

  if (targetFilter !== 'ALL') {
    query = query.eq('target_type', targetFilter)
  }

  if (roleFilter !== 'ALL') {
    query = query.eq('actor_role', roleFilter)
  }

  const { data, count, error } = await query

  if (error) {
    throw new Error(sanitizeAdminError(error, 'Gagal memuat log audit tata kelola admin.'))
  }

  const items: AdminAuditLog[] = (data ?? []).map((row) => ({
    id: row.id,
    actor_id: row.actor_id,
    actor_email: row.actor_email,
    actor_role: row.actor_role,
    action: row.action,
    target_type: row.target_type,
    target_id: row.target_id,
    details: row.details ?? {},
    created_at: row.created_at,
  }))

  return {
    items,
    totalCount: typeof count === 'number' ? count : items.length,
  }
}
