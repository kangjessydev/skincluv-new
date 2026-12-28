import { useMemo, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { Alert, Badge, Button } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { getAdminPermissions } from '@/utils/adminPermissions'
import { useAdminUsers } from '@/hooks/useAdminUsers'
import type { AdminUserItem } from '@/components/admin/users/types'
import { AdminUsersKpiGrid } from '@/components/admin/users/AdminUsersKpiGrid'
import { AdminUsersFilterBar } from '@/components/admin/users/AdminUsersFilterBar'
import { AdminUsersTable } from '@/components/admin/users/AdminUsersTable'
import { AdjustCreditsModal } from '@/components/admin/users/AdjustCreditsModal'
import { ManageRoleModal } from '@/components/admin/users/ManageRoleModal'
import { CsCustomerSummaryModal } from '@/components/admin/users/CsCustomerSummaryModal'

export function AdminUsersPanel() {
  const { user, userRoles, isAdmin } = useAuthStore()
  const currentUserId = user?.id ?? null

  const { canManageRoles, canAssignSuperAdmin } = useMemo(
    () => getAdminPermissions(userRoles, isAdmin),
    [userRoles, isAdmin]
  )

  const {
    users,
    kpis,
    totalCount,
    offset,
    setOffset,
    isLoading,
    searchQuery,
    setSearchQuery,
    tierFilter,
    setTierFilter,
    roleFilter,
    setRoleFilter,
    feedback,
    setFeedback,
    loadUsers,
    csSummaryUser,
    csSummaryData,
    csSummaryError,
    isLoadingCsSummary,
    openCsSummary,
    closeCsSummary,
    adjustUserCredits,
    changeUserRole,
  } = useAdminUsers()

  const [adjustCreditsUser, setAdjustCreditsUser] = useState<AdminUserItem | null>(null)
  const [isAdjustingCredits, setIsAdjustingCredits] = useState(false)
  const [roleModalUser, setRoleModalUser] = useState<AdminUserItem | null>(null)
  const [isChangingRole, setIsChangingRole] = useState(false)

  const handleAdjustSubmit = async (
    targetUser: AdminUserItem,
    amount: number,
    reason: string
  ): Promise<boolean> => {
    setIsAdjustingCredits(true)
    const ok = await adjustUserCredits(targetUser, amount, reason)
    setIsAdjustingCredits(false)
    if (ok) setAdjustCreditsUser(null)
    return ok
  }

  const handleRoleSubmit = async (
    targetUser: AdminUserItem,
    nextRole: string
  ): Promise<boolean> => {
    setIsChangingRole(true)
    const ok = await changeUserRole(targetUser, nextRole)
    setIsChangingRole(false)
    if (ok) setRoleModalUser(null)
    return ok
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Badge variant="teal" size="sm" className="tabular-nums">
            {totalCount.toLocaleString('id-ID')} Akun
          </Badge>
          <span className="text-xs text-muted-foreground">
            Direktori pelanggan &amp; staf dengan isolasi data privasi.
          </span>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void loadUsers(true)}
          loading={isLoading}
          iconLeft={!isLoading ? <RefreshCw size={14} aria-hidden="true" /> : undefined}
        >
          Segarkan
        </Button>
      </div>

      {feedback && (
        <Alert
          variant={feedback.type === 'success' ? 'success' : 'danger'}
          onClose={() => setFeedback(null)}
        >
          {feedback.message}
        </Alert>
      )}

      <AdminUsersKpiGrid kpis={kpis} />

      <AdminUsersFilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        tierFilter={tierFilter}
        onTierFilterChange={setTierFilter}
        roleFilter={roleFilter}
        onRoleFilterChange={setRoleFilter}
        kpis={kpis}
      />

      <AdminUsersTable
        users={users}
        totalCount={totalCount}
        offset={offset}
        onOffsetChange={setOffset}
        isLoading={isLoading}
        currentUserId={currentUserId}
        canManageRoles={canManageRoles}
        canAssignSuperAdmin={canAssignSuperAdmin}
        onOpenCsSummary={(target) => void openCsSummary(target)}
        onOpenAdjustCredits={(target) => setAdjustCreditsUser(target)}
        onOpenManageRole={(target) => setRoleModalUser(target)}
      />

      <AdjustCreditsModal
        user={adjustCreditsUser}
        isSubmitting={isAdjustingCredits}
        onClose={() => {
          if (!isAdjustingCredits) setAdjustCreditsUser(null)
        }}
        onSubmit={handleAdjustSubmit}
      />

      <ManageRoleModal
        user={roleModalUser}
        canAssignSuperAdmin={canAssignSuperAdmin}
        isSubmitting={isChangingRole}
        onClose={() => {
          if (!isChangingRole) setRoleModalUser(null)
        }}
        onSubmit={handleRoleSubmit}
      />

      <CsCustomerSummaryModal
        user={csSummaryUser}
        summary={csSummaryData}
        isLoading={isLoadingCsSummary}
        errorMessage={csSummaryError}
        onClose={closeCsSummary}
      />
    </div>
  )
}
