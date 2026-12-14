import { useEffect, useMemo, useState } from 'react'
import { RefreshCw, Users } from 'lucide-react'
import { Alert } from '@/components/ui'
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
import '@/styles/admin-users.css'

export default function AdminUsersPage() {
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

  useEffect(() => {
    if (!adjustCreditsUser && !roleModalUser && !csSummaryUser) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (adjustCreditsUser && !isAdjustingCredits) {
        setAdjustCreditsUser(null)
      } else if (roleModalUser && !isChangingRole) {
        setRoleModalUser(null)
      } else if (csSummaryUser && !isLoadingCsSummary) {
        closeCsSummary()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [
    adjustCreditsUser,
    isAdjustingCredits,
    roleModalUser,
    isChangingRole,
    csSummaryUser,
    isLoadingCsSummary,
    closeCsSummary,
  ])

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
    <div className="admin-page-container">
      <div className="admin-page-header">
        <div className="admin-page-header-title">
          <div className="cluv-flex cluv-items-center cluv-gap-2 cluv-mb-1">
            <span className="cluv-badge is-teal is-sm">
              <Users size={12} /> CRM &amp; Pelanggan
            </span>
          </div>
          <h1 className="cluv-title-section cluv-m-0">Manajemen Pengguna (CRM)</h1>
          <p className="admin-page-subtitle">
            Pantau profil pengguna, hak akses role sistem, saldo AI Credits, dan riwayat tagihan aman CS (Invarian 16 &amp; UU PDP).
          </p>
        </div>

        <div className="admin-page-header-actions">
          <button
            type="button"
            className="cluv-btn is-outline is-sm"
            onClick={() => void loadUsers(true)}
            disabled={isLoading}
          >
            <RefreshCw size={14} className={isLoading ? 'cluv-animate-spin' : ''} />
            <span>Segarkan Data</span>
          </button>
        </div>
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
        onClose={() => setAdjustCreditsUser(null)}
        onSubmit={handleAdjustSubmit}
      />

      <ManageRoleModal
        user={roleModalUser}
        canAssignSuperAdmin={canAssignSuperAdmin}
        isSubmitting={isChangingRole}
        onClose={() => setRoleModalUser(null)}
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
