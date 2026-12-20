import { lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import AdminRoute from '@/components/admin/AdminRoute'

const AdminLayout = lazy(() => import('@/components/admin/AdminLayout'))
const AdminDashboardPage = lazy(() => import('@/pages/admin/AdminDashboardPage'))
const AdminPromptsPage = lazy(() => import('@/pages/admin/AdminPromptsPage'))
const AdminModelsPage = lazy(() => import('@/pages/admin/AdminModelsPage'))
const AdminMissionsPage = lazy(() => import('@/pages/admin/AdminMissionsPage'))
const AdminPricingPage = lazy(() => import('@/pages/admin/AdminPricingPage'))
const AdminProductsPage = lazy(() => import('@/pages/admin/AdminProductsPage'))
const AdminLogsPage = lazy(() => import('@/pages/admin/AdminLogsPage'))
const AdminKnowledgeBasePage = lazy(() => import('@/pages/admin/AdminKnowledgeBasePage'))
const AdminHandbookPage = lazy(() => import('@/pages/admin/AdminHandbookPage'))
const AdminProductFormulasPage = lazy(() => import('@/pages/admin/AdminProductFormulasPage'))
const AdminTrainingDatasetsPage = lazy(() => import('@/pages/admin/AdminTrainingDatasetsPage'))
const AdminTransactionsPage = lazy(() => import('@/pages/admin/AdminTransactionsPage'))
const AdminFinancialsPage = lazy(() => import('@/pages/admin/AdminFinancialsPage'))
const AdminUsersPage = lazy(() => import('@/pages/admin/AdminUsersPage'))
const AdminContactInboxPage = lazy(() => import('@/pages/admin/AdminContactInboxPage'))
const AdminMarketIntelligencePage = lazy(() => import('@/pages/admin/AdminMarketIntelligencePage'))
const AdminAuditLogsPage = lazy(() => import('@/pages/admin/AdminAuditLogsPage'))
const AdminSystemHealthPage = lazy(() => import('@/pages/admin/AdminSystemHealthPage'))

export default function AdminSubRouter() {
  return (
    <Routes>
      <Route element={<AdminRoute />}>
        <Route element={<AdminLayout />}>
          <Route index element={<AdminDashboardPage />} />

          {/* Bisnis & Transaksi */}
          <Route element={<AdminRoute roleGroup="business" unauthorizedRedirectTo="/admin" />}>
            <Route path="market-intelligence" element={<AdminMarketIntelligencePage />} />
            <Route path="transactions" element={<AdminTransactionsPage />} />
            <Route path="financials" element={<AdminFinancialsPage />} />
            <Route path="pricing" element={<AdminPricingPage />} />
          </Route>

          {/* Pengguna & CRM */}
          <Route element={<AdminRoute roleGroup="users" unauthorizedRedirectTo="/admin" />}>
            <Route path="users" element={<AdminUsersPage />} />
            <Route path="inbox" element={<AdminContactInboxPage />} />
          </Route>

          {/* Konfigurasi Sistem */}
          <Route element={<AdminRoute roleGroup="config" unauthorizedRedirectTo="/admin" />}>
            <Route path="prompts" element={<AdminPromptsPage />} />
            <Route path="models" element={<AdminModelsPage />} />
            <Route path="missions" element={<AdminMissionsPage />} />
            <Route path="products" element={<AdminProductsPage />} />
          </Route>

          {/* AI Knowledge Hub */}
          <Route element={<AdminRoute roleGroup="ai_hub" unauthorizedRedirectTo="/admin" />}>
            <Route path="knowledge/handbook" element={<AdminHandbookPage />} />
            <Route path="knowledge/ingredients" element={<AdminKnowledgeBasePage />} />
            <Route path="knowledge/formulas" element={<AdminProductFormulasPage />} />
            <Route path="handbook" element={<Navigate to="/admin/knowledge/handbook" replace />} />
            <Route
              path="knowledge-base"
              element={<Navigate to="/admin/knowledge/ingredients" replace />}
            />
            <Route
              path="product-formulas"
              element={<Navigate to="/admin/knowledge/formulas" replace />}
            />
            <Route path="logs" element={<AdminLogsPage />} />
          </Route>

          {/* Tata Kelola & Audit */}
          <Route element={<AdminRoute roleGroup="governance" unauthorizedRedirectTo="/admin" />}>
            <Route path="audit-logs" element={<AdminAuditLogsPage />} />
            <Route path="system-health" element={<AdminSystemHealthPage />} />
            <Route path="training/datasets" element={<AdminTrainingDatasetsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>
      </Route>
    </Routes>
  )
}
