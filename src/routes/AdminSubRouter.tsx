import { lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import AdminRoute from '@/components/admin/AdminRoute'
import '@/styles/admin-legacy-bridge.css'

const AdminLayout = lazy(() => import('@/components/admin/AdminLayout'))
const AdminDashboardPage = lazy(() => import('@/pages/admin/AdminDashboardPage'))
const AdminUsersPage = lazy(() => import('@/pages/admin/AdminUsersPage'))
const AdminTransactionsPage = lazy(() => import('@/pages/admin/AdminTransactionsPage'))
const AdminProductsPage = lazy(() => import('@/pages/admin/AdminProductsPage'))
const AdminSettingsPage = lazy(() => import('@/pages/admin/AdminSettingsPage'))

const PRODUCTS_ALLOWED_ROLES = ['super_admin', 'admin', 'tech_lead', 'clinical_reviewer'] as const
const SETTINGS_ALLOWED_ROLES = [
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
            <Route path="users" element={<AdminUsersPage />} />
          </Route>

          <Route element={<AdminRoute roleGroup="business" unauthorizedRedirectTo="/admin" />}>
            <Route path="transactions" element={<AdminTransactionsPage />} />
          </Route>

          <Route
            element={
              <AdminRoute allowedRoles={PRODUCTS_ALLOWED_ROLES} unauthorizedRedirectTo="/admin" />
            }
          >
            <Route path="products" element={<AdminProductsPage />} />
          </Route>

          <Route
            element={
              <AdminRoute allowedRoles={SETTINGS_ALLOWED_ROLES} unauthorizedRedirectTo="/admin" />
            }
          >
            <Route path="settings" element={<AdminSettingsPage />} />
          </Route>

          {/* Redirect rute lama ke 5 menu inti */}
          <Route path="pricing" element={<Navigate to="/admin/transactions?tab=paket" replace />} />
          <Route
            path="financials"
            element={<Navigate to="/admin/transactions?tab=biaya-ai" replace />}
          />
          <Route
            path="knowledge/ingredients"
            element={<Navigate to="/admin/products?tab=bahan" replace />}
          />
          <Route
            path="knowledge-base"
            element={<Navigate to="/admin/products?tab=bahan" replace />}
          />
          <Route path="models" element={<Navigate to="/admin/settings?tab=model" replace />} />
          <Route path="prompts" element={<Navigate to="/admin/settings?tab=prompt" replace />} />
          <Route path="inbox" element={<Navigate to="/admin/settings?tab=pesan-cs" replace />} />

          {/* Rute modul lanjutan yang dipangkas kembali ke Ringkasan */}
          <Route path="missions" element={<Navigate to="/admin" replace />} />
          <Route path="knowledge/handbook" element={<Navigate to="/admin" replace />} />
          <Route path="handbook" element={<Navigate to="/admin" replace />} />
          <Route path="knowledge/formulas" element={<Navigate to="/admin" replace />} />
          <Route path="product-formulas" element={<Navigate to="/admin" replace />} />
          <Route path="logs" element={<Navigate to="/admin" replace />} />
          <Route path="market-intelligence" element={<Navigate to="/admin" replace />} />
          <Route path="audit-logs" element={<Navigate to="/admin" replace />} />
          <Route path="system-health" element={<Navigate to="/admin" replace />} />
          <Route path="training/datasets" element={<Navigate to="/admin" replace />} />

          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>
      </Route>
    </Routes>
  )
}
