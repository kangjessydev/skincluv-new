import {
  ChevronLeft,
  ChevronRight,
  Coins,
  Crown,
  RefreshCw,
  Shield,
  ShieldCheck,
  UserCheck,
  Zap,
} from 'lucide-react'
import { USERS_PAGE_SIZE } from '@/hooks/useAdminUsers'
import { getCsRoleBadgeMeta, type AdminUserItem } from './types'

interface AdminUsersTableProps {
  users: AdminUserItem[]
  totalCount: number
  offset: number
  onOffsetChange: (nextOffset: number) => void
  isLoading: boolean
  currentUserId: string | null
  canManageRoles: boolean
  canAssignSuperAdmin: boolean
  onOpenCsSummary: (user: AdminUserItem) => void
  onOpenAdjustCredits: (user: AdminUserItem) => void
  onOpenManageRole: (user: AdminUserItem) => void
}

function renderRoleIcon(role: string | null) {
  if (role === 'super_admin' || role === 'admin') return <ShieldCheck size={12} />
  if (role === 'support_agent') return <UserCheck size={12} />
  if (!role || role === 'customer') return null
  return <Shield size={12} />
}

export function AdminUsersTable({
  users,
  totalCount,
  offset,
  onOffsetChange,
  isLoading,
  currentUserId,
  canManageRoles,
  canAssignSuperAdmin,
  onOpenCsSummary,
  onOpenAdjustCredits,
  onOpenManageRole,
}: AdminUsersTableProps) {
  const rangeStart = totalCount === 0 ? 0 : offset + 1
  const rangeEnd = Math.min(offset + users.length, totalCount)
  const hasPrev = offset > 0
  const hasNext = offset + users.length < totalCount

  return (
    <div className="cluv-card admin-table-card-body">
      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th>PENGGUNA</th>
              <th>PAKET AKSES</th>
              <th>SALDO AI CREDITS</th>
              <th>HAK AKSES ROLE</th>
              <th>BERGABUNG</th>
              <th className="admin-th-right">AKSI CS / ADMIN</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={6} className="admin-loading-cell">
                  <RefreshCw size={20} className="cluv-animate-spin cluv-text-teal" />
                  <div className="cluv-mt-2">Memuat daftar pengguna...</div>
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={6} className="admin-empty-cell">
                  Tidak ada pengguna yang cocok dengan kriteria pencarian.
                </td>
              </tr>
            ) : (
              users.map((u) => {
                const tierLower = u.tier_slug.toLowerCase()
                const isPro = tierLower === 'premium' || tierLower === 'pro'
                const isGlow = tierLower === 'glow'
                const roleBadge = getCsRoleBadgeMeta(u.role)
                const isSelf = currentUserId === u.id
                const isTargetSuper = u.role === 'super_admin' || u.role === 'admin'
                const roleActionDisabled = isSelf || (!canAssignSuperAdmin && isTargetSuper)
                const roleActionTitle = isSelf
                  ? 'Tidak dapat mengubah hak akses akun Anda sendiri'
                  : !canAssignSuperAdmin && isTargetSuper
                    ? 'Hanya Super Admin yang dapat mengelola akun Super Admin'
                    : 'Ubah Hak Akses Role'

                const joinDate = u.created_at
                  ? new Date(u.created_at).toLocaleDateString('id-ID', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })
                  : '-'

                return (
                  <tr key={u.id} className="admin-table-row">
                    <td>
                      <div className="admin-user-cell">
                        <div className="admin-user-avatar" aria-hidden="true">
                          {u.full_name?.charAt(0).toUpperCase() ||
                            u.username?.charAt(0).toUpperCase() ||
                            'U'}
                        </div>
                        <div>
                          <span className="admin-user-name">
                            {u.full_name || 'Pelanggan Skincluv'}
                          </span>
                          <span className="admin-user-handle">
                            @{u.username || 'user'} ·{' '}
                            <span className="admin-mono-xs">{u.id.slice(0, 8)}...</span>
                          </span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span
                        className={`cluv-badge is-sm ${
                          isPro ? 'is-purple' : isGlow ? 'is-gold' : 'is-neutral'
                        }`}
                      >
                        {isPro ? <Crown size={12} /> : isGlow ? <Zap size={12} /> : null}
                        {isPro ? 'PRO' : isGlow ? 'GLOW' : 'FREE'}
                      </span>
                      {u.expires_at && u.is_sub_active && (
                        <span className="admin-users-tier-expiry cluv-tabular-nums">
                          s/d{' '}
                          {new Date(u.expires_at).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                          })}
                        </span>
                      )}
                    </td>
                    <td>
                      <div className="admin-users-credit-cell">
                        <Coins size={14} className="cluv-text-gold" />
                        <span className="admin-users-credit-val cluv-tabular-nums">
                          {u.balance.toLocaleString('id-ID')}
                        </span>
                        <span className="admin-users-credit-unit">Credits</span>
                      </div>
                    </td>
                    <td>
                      <span className={`cluv-badge is-sm ${roleBadge.className}`}>
                        {renderRoleIcon(u.role)}
                        {roleBadge.label}
                      </span>
                    </td>
                    <td className="admin-td-muted cluv-tabular-nums">{joinDate}</td>
                    <td className="admin-td-right">
                      <div className="admin-inline-actions">
                        <button
                          type="button"
                          className="cluv-btn is-outline is-sm admin-btn-compact"
                          onClick={() => onOpenCsSummary(u)}
                          title="Ringkasan Bantuan CS (Invarian 16)"
                        >
                          <UserCheck size={13} />
                          <span>Detail CS</span>
                        </button>
                        <button
                          type="button"
                          className="cluv-btn is-outline is-sm admin-btn-compact"
                          onClick={() => onOpenAdjustCredits(u)}
                          title="Koreksi / Berikan AI Credits"
                        >
                          <Coins size={13} />
                          <span>Credits</span>
                        </button>
                        {canManageRoles && (
                          <button
                            type="button"
                            className="cluv-btn is-outline is-sm admin-btn-compact"
                            disabled={roleActionDisabled}
                            onClick={() => onOpenManageRole(u)}
                            title={roleActionTitle}
                          >
                            <Shield size={13} />
                            <span>Role</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {totalCount > 0 && (
        <div className="admin-table-footer">
          <span className="cluv-caption cluv-text-muted cluv-tabular-nums">
            Menampilkan {rangeStart}–{rangeEnd} dari {totalCount.toLocaleString('id-ID')} pengguna
          </span>
          {(hasPrev || hasNext) && (
            <div className="admin-pagination-actions">
              <button
                type="button"
                className="cluv-btn is-outline is-sm"
                disabled={isLoading || !hasPrev}
                onClick={() => onOffsetChange(Math.max(0, offset - USERS_PAGE_SIZE))}
              >
                <ChevronLeft size={14} />
                <span>Sebelumnya</span>
              </button>
              <button
                type="button"
                className="cluv-btn is-outline is-sm"
                disabled={isLoading || !hasNext}
                onClick={() => onOffsetChange(offset + USERS_PAGE_SIZE)}
              >
                <span>Berikutnya</span>
                <ChevronRight size={14} />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
