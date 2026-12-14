import { useMemo } from 'react'
import { useAuthStore } from '@/store/authStore'
import { getAdminPermissions } from '@/utils/adminPermissions'
import { buildAdminOverviewSections } from '@/components/admin/dashboard/adminOverviewSections'
import { AdminOverviewSection } from '@/components/admin/dashboard/AdminOverviewSection'

export default function AdminDashboardPage() {
  const { userRoles, isAdmin } = useAuthStore()

  const permissions = useMemo(
    () => getAdminPermissions(userRoles, isAdmin),
    [userRoles, isAdmin]
  )
  const sections = useMemo(() => buildAdminOverviewSections(permissions), [permissions])

  return (
    <div className="admin-page-container">
      <div className="admin-page-header">
        <div className="admin-page-header-title">
          <div className="cluv-flex cluv-items-center cluv-gap-2 cluv-mb-1">
            <span className="cluv-badge is-sm is-teal">Control Center</span>
            <span className="cluv-badge is-sm is-purple">Skincluv OS</span>
          </div>
          <h1 className="cluv-title-section cluv-m-0">Admin Overview</h1>
          <p className="cluv-subtitle cluv-mt-1">
            Pusat kendali operasional Skincluv: riset pasar teragregasi, unit economics, tagihan pembayaran, CRM, konfigurasi AI, dan observabilitas sistem.
          </p>
        </div>
      </div>

      {sections.map((section) => (
        <AdminOverviewSection key={section.id} section={section} />
      ))}
    </div>
  )
}
