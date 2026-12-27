import { useCallback, useMemo } from 'react'
import { ChevronLeft, ChevronRight, Coins, Crown, Shield, ShieldCheck, UserCheck, Zap } from 'lucide-react'
import { Badge, Button, DataTable, type BadgeVariant, type DataTableColumn } from '@/components/ui'
import { USERS_PAGE_SIZE } from '@/hooks/useAdminUsers'
import { getCsRoleBadgeMeta, getUserTierBadgeMeta, type AdminUserItem } from './types'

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

function mapBadgeVariant(cls: string): BadgeVariant {
  if (cls.includes('purple')) return 'purple'
  if (cls.includes('gold')) return 'gold'
  if (cls.includes('info')) return 'info'
  if (cls.includes('teal')) return 'teal'
  return 'neutral'
}

function renderRoleIcon(role: string | null) {
  if (role === 'super_admin' || role === 'admin') return <ShieldCheck className="h-3 w-3" aria-hidden="true" />
  if (role === 'support_agent') return <UserCheck className="h-3 w-3" aria-hidden="true" />
  if (!role || role === 'customer') return null
  return <Shield className="h-3 w-3" aria-hidden="true" />
}

function formatDate(value: string, includeYear = true): string {
  if (!value) return '-'
  return new Date(value).toLocaleDateString('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'short',
    ...(includeYear ? { year: 'numeric' as const } : {}),
  })
}

function UserAvatar({ user }: { user: AdminUserItem }) {
  const initial = user.full_name?.charAt(0).toUpperCase() || user.username?.charAt(0).toUpperCase() || 'U'
  return (
    <span
      aria-hidden="true"
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-bold text-brand-foreground"
    >
      {initial}
    </span>
  )
}

function renderTierBadge(u: AdminUserItem) {
  const effectiveSlug = u.is_sub_active ? u.tier_slug : 'free'
  const meta = getUserTierBadgeMeta(effectiveSlug, u.is_sub_active ? u.tier_name : 'FREE')
  const icon =
    meta.iconKind === 'pro' || meta.iconKind === 'brand' ? (
      <Crown className="h-3 w-3" aria-hidden="true" />
    ) : meta.iconKind === 'glow' ? (
      <Zap className="h-3 w-3" aria-hidden="true" />
    ) : undefined
  return (
    <div className="flex flex-col items-start gap-1">
      <Badge size="sm" variant={meta.variant} icon={icon}>
        {meta.label}
      </Badge>
      {u.expires_at && u.is_sub_active && (
        <span className="text-[11px] text-muted-foreground tabular-nums">s/d {formatDate(u.expires_at, false)}</span>
      )}
    </div>
  )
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

  const renderActions = useCallback(
    (u: AdminUserItem) => {
      const isSelf = currentUserId === u.id
      const isTargetSuper = u.role === 'super_admin' || u.role === 'admin'
      const roleActionDisabled = isSelf || (!canAssignSuperAdmin && isTargetSuper)
      const roleActionTitle = isSelf
        ? 'Tidak dapat mengubah hak akses akun Anda sendiri'
        : !canAssignSuperAdmin && isTargetSuper
          ? 'Hanya Super Admin yang dapat mengelola akun Super Admin'
          : 'Ubah Hak Akses Role'

      return (
        <div className="flex flex-row items-center justify-end gap-1 whitespace-nowrap">
          <Button variant="outline" size="sm" onClick={() => onOpenCsSummary(u)} title="Ringkasan Bantuan CS" iconLeft={<UserCheck className="h-3.5 w-3.5" aria-hidden="true" />}>
            Detail
          </Button>
          <Button variant="outline" size="sm" onClick={() => onOpenAdjustCredits(u)} title="Koreksi / Berikan AI Credits" iconLeft={<Coins className="h-3.5 w-3.5" aria-hidden="true" />}>
            Credits
          </Button>
          {canManageRoles && (
            <Button variant="outline" size="sm" disabled={roleActionDisabled} onClick={() => onOpenManageRole(u)} title={roleActionTitle} iconLeft={<Shield className="h-3.5 w-3.5" aria-hidden="true" />}>
              Role
            </Button>
          )}
        </div>
      )
    },
    [currentUserId, canManageRoles, canAssignSuperAdmin, onOpenCsSummary, onOpenAdjustCredits, onOpenManageRole]
  )

  const columns = useMemo<readonly DataTableColumn<AdminUserItem>[]>(
    () => [
      {
        key: 'user',
        header: 'Pengguna',
        className: 'max-w-[200px]',
        render: (u) => (
          <div className="flex items-center gap-2.5">
            <UserAvatar user={u} />
            <div className="min-w-0">
              <span className="block truncate font-semibold text-foreground">{u.full_name || 'Pelanggan Skincluv'}</span>
              <span className="block truncate text-xs text-muted-foreground">
                @{u.username || 'user'} · <span className="font-mono text-[11px]">{u.id.slice(0, 8)}</span>
              </span>
            </div>
          </div>
        ),
      },
      { key: 'tier', header: 'Paket', render: renderTierBadge },
      {
        key: 'balance',
        header: 'Credits',
        numeric: true,
        render: (u) => (
          <div className="inline-flex items-center gap-1 whitespace-nowrap">
            <Coins className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
            <span className="font-bold text-foreground tabular-nums">{u.balance.toLocaleString('id-ID')}</span>
          </div>
        ),
      },
      {
        key: 'role',
        header: 'Role',
        render: (u) => {
          const meta = getCsRoleBadgeMeta(u.role)
          return (
            <Badge size="sm" variant={mapBadgeVariant(meta.className)} icon={renderRoleIcon(u.role)}>
              {meta.label}
            </Badge>
          )
        },
      },
      {
        key: 'created_at',
        header: 'Bergabung',
        numeric: true,
        className: 'text-xs text-muted-foreground whitespace-nowrap',
        render: (u) => formatDate(u.created_at),
      },
      {
        key: 'actions',
        header: 'Aksi',
        align: 'right',
        className: 'whitespace-nowrap',
        render: renderActions,
      },
    ],
    [renderActions]
  )

  return (
    <div className="space-y-3">
      <DataTable
        caption="Daftar pengguna dan saldo AI Credits"
        columns={columns}
        data={users}
        rowKey={(u) => u.id}
        loading={isLoading}
        emptyState="Tidak ada pengguna yang cocok dengan kriteria pencarian."
        mobileCardRender={(u) => {
          const meta = getCsRoleBadgeMeta(u.role)
          return (
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <UserAvatar user={u} />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-foreground">{u.full_name || 'Pelanggan Skincluv'}</div>
                    <div className="truncate text-xs text-muted-foreground">
                      @{u.username || 'user'} · {formatDate(u.created_at)}
                    </div>
                  </div>
                </div>
                {renderTierBadge(u)}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted/50 px-3 py-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-foreground tabular-nums">
                  <Coins className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                  {u.balance.toLocaleString('id-ID')} Credits
                </span>
                <Badge size="sm" variant={mapBadgeVariant(meta.className)} icon={renderRoleIcon(u.role)}>
                  {meta.label}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-1.5">{renderActions(u)}</div>
            </div>
          )
        }}
      />

      {totalCount > 0 && (
        <div className="flex flex-col gap-2 rounded-2xl border border-border bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-xs text-muted-foreground tabular-nums">
            Menampilkan {rangeStart}–{rangeEnd} dari {totalCount.toLocaleString('id-ID')} pengguna
          </span>
          {(hasPrev || hasNext) && (
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" disabled={isLoading || !hasPrev} onClick={() => onOffsetChange(Math.max(0, offset - USERS_PAGE_SIZE))} iconLeft={<ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />}>
                Sebelumnya
              </Button>
              <Button variant="outline" size="sm" disabled={isLoading || !hasNext} onClick={() => onOffsetChange(offset + USERS_PAGE_SIZE)} iconRight={<ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />}>
                Berikutnya
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
