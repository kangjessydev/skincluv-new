import { lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import AdminRoute from '@/components/admin/AdminRoute'

const AdminLayout = lazy(() => import('@/components/admin/AdminLayout'))
const AdminDashboardPage = lazy(() => import('@/pages/admin/AdminDashboardPage'))
const AdminBillingPage = lazy(() => import('@/pages/admin/AdminBillingPage'))
const AdminWidgetsPage = lazy(() => import('@/pages/admin/AdminWidgetsPage'))
const AdminCompliancePage = lazy(() => import('@/pages/admin/AdminCompliancePage'))
const AdminOperationsPage = lazy(() => import('@/pages/admin/AdminOperationsPage'))

const WIDGETS_ALLOWED_ROLES = [
  'super_admin',
  'admin',
  'tech_lead',
  'business_lead',
] as const

const OPERATIONS_ALLOWED_ROLES = [
  'super_admin',
  'admin',
  'tech_lead',
  'business_lead',
  'support_agent',
] as const

export default function AdminSubRouter() {
  return (
    <Routes>
      <Route element={<AdminRoute />}>
        <Route element={<AdminLayout />}>
          <Route index element={<AdminDashboardPage />} />

          <Route element={<AdminRoute roleGroup="users" unauthorizedRedirectTo="/admin" />}>
            <Route path="billing" element={<AdminBillingPage />} />
          </Route>

          <Route
            element={
              <AdminRoute allowedRoles={WIDGETS_ALLOWED_ROLES} unauthorizedRedirectTo="/admin" />
            }
          >
            <Route path="widgets" element={<AdminWidgetsPage />} />
          </Route>

          <Route element={<AdminRoute roleGroup="ai_hub" unauthorizedRedirectTo="/admin" />}>
            <Route path="compliance" element={<AdminCompliancePage />} />
          </Route>

          <Route
            element={
              <AdminRoute
                allowedRoles={OPERATIONS_ALLOWED_ROLES}
                unauthorizedRedirectTo="/admin"
              />
            }
          >
            <Route path="operations" element={<AdminOperationsPage />} />
          </Route>

          {/* Redirect rapi dari 4 rute Admin sebelumnya agar tidak ada 404 */}
          <Route
            path="users"
            element={<Navigate to="/admin/billing?tab=pelanggan" replace />}
          />
          <Route path="transactions" element={<Navigate to="/admin/billing" replace />} />
          <Route path="products" element={<Navigate to="/admin/widgets" replace />} />
          <Route path="settings" element={<Navigate to="/admin/operations" replace />} />

          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>
      </Route>
    </Routes>
  )
}
