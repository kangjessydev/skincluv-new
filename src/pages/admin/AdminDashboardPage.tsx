import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Cpu,
  FileText,
  Layers,
  RefreshCw,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { getAdminPermissions } from '@/utils/adminPermissions'
import { useAdminDashboardSummary } from '@/hooks/useAdminDashboardSummary'
import { AdminKpiGrid } from '@/components/admin/dashboard/AdminKpiGrid'
import { buildAdminOverviewSections } from '@/components/admin/dashboard/adminOverviewSections'
import { AdminOverviewSection } from '@/components/admin/dashboard/AdminOverviewSection'
import { ADVANCED_ADMIN_NAV_ITEMS, filterAdminNavByPermissions } from '@/components/admin/adminNavConfig'
import type { ServiceDisplayStatus } from '@/components/admin/health/types'

function getServiceBadgeClass(status: ServiceDisplayStatus): string {
  if (status === 'operational') return 'is-teal'
  if (status === 'down') return 'is-rose'
  if (status === 'testing') return 'is-slate'
  return 'is-gold'
}

export default function AdminDashboardPage() {
  const { userRoles, isAdmin } = useAuthStore()
  const [showAllModules, setShowAllModules] = useState(false)

  const permissions = useMemo(() => getAdminPermissions(userRoles, isAdmin), [userRoles, isAdmin])
  const sections = useMemo(() => buildAdminOverviewSections(permissions), [permissions])
  const visibleAdvancedCount = useMemo(
    () => filterAdminNavByPermissions(ADVANCED_ADMIN_NAV_ITEMS, permissions).length,
    [permissions]
  )
  const summary = useAdminDashboardSummary(permissions)

  const quickActions = useMemo(() => {
    const items: Array<{ to: string; label: string; badge: string; show: boolean }> = [
      { to: '/admin/users', label: 'Manajemen Pengguna & Credits', badge: 'CRM', show: permissions.canSeeUsers },
      { to: '/admin/inbox', label: 'Kotak Masuk Pesan CS', badge: 'CS', show: permissions.canSeeUsers },
      { to: '/admin/transactions', label: 'Tagihan Tripay & Pass Manual', badge: 'Kas', show: permissions.canSeeBusiness },
      { to: '/admin/products', label: 'Katalog Produk Terkurasi & Affiliate', badge: 'Katalog', show: permissions.canSeeConfig },
      { to: '/admin/models', label: 'Model Gemini & Secret Vault', badge: 'AI', show: permissions.canSeeConfig },
      { to: '/admin/prompts', label: 'Prompt & Fitur Skinsistant', badge: 'Prompt', show: permissions.canSeeConfig },
    ]
    return items.filter((item) => item.show)
  }, [permissions.canSeeUsers, permissions.canSeeBusiness, permissions.canSeeConfig])

  return (
    <div className="admin-page-container cluv-animate-fade">
      <div className="admin-page-header">
        <div className="admin-page-header-title">
          <div className="cluv-flex cluv-items-center cluv-gap-2 cluv-mb-1">
            <span className="cluv-badge is-sm is-teal">Control Center</span>
            <span className={`cluv-badge is-sm ${permissions.roleBadgeInfo.className}`}>
              {permissions.roleBadgeInfo.label}
            </span>
          </div>
          <h1 className="cluv-title-section cluv-m-0">Ringkasan Admin</h1>
          <p className="cluv-subtitle cluv-mt-1">
            Pantau metrik pengguna, omzet tagihan, pemakaian AI, dan kesehatan layanan dari satu layar.
          </p>
        </div>

        <div className="admin-page-header-actions">
          <button
            type="button"
            onClick={() => void summary.refresh()}
            disabled={summary.isLoading}
            className="cluv-btn is-outline is-sm"
          >
            <RefreshCw size={14} className={summary.isLoading ? 'cluv-animate-spin' : ''} />
            <span>Segarkan</span>
          </button>
        </div>
      </div>

      <AdminKpiGrid
        permissions={permissions}
        isLoading={summary.isLoading}
        usersSummary={summary.usersSummary}
        financeSummary={summary.financeSummary}
        healthSummary={summary.healthSummary}
        activeProductsCount={summary.activeProductsCount}
        errors={summary.errors}
      />

      <div className="cluv-bento-grid is-equal">
        <section className="cluv-bento-card" aria-label="Akses cepat harian">
          <div className="cluv-bento-header is-inline">
            <div className="cluv-bento-header-icon">
              <div className="cluv-card-icon-wrap is-teal">
                <Cpu size={18} />
              </div>
            </div>
            <div className="cluv-bento-header-titles">
              <h2 className="cluv-title-card cluv-m-0">Akses Cepat Harian</h2>
              <p className="cluv-caption cluv-text-muted cluv-m-0">
                Jalan pintas tugas inti operasional Skincluv.
              </p>
            </div>
          </div>

          <div className="cluv-bento-body">
            <div className="cluv-action-tile-group">
              {quickActions.map((item) => (
                <Link key={item.to} to={item.to} className="cluv-action-tile">
                  <span className="admin-tile-label">{item.label}</span>
                  <span className="cluv-flex cluv-items-center cluv-gap-2">
                    <span className="cluv-badge is-sm is-slate">{item.badge}</span>
                    <ArrowRight size={15} />
                  </span>
                </Link>
              ))}
              {permissions.canSeeAiBrain && quickActions.length < 4 && (
                <Link to="/admin/knowledge/ingredients" className="cluv-action-tile">
                  <span className="admin-tile-label">Kamus Bahan AI &amp; Formula</span>
                  <ArrowRight size={15} />
                </Link>
              )}
            </div>
          </div>
        </section>

        <section className="cluv-bento-card" aria-label="Status layanan dan modul lanjutan">
          <div className="cluv-bento-header is-inline">
            <div className="cluv-bento-header-icon">
              <div className="cluv-card-icon-wrap is-purple">
                <ShieldCheck size={18} />
              </div>
            </div>
            <div className="cluv-bento-header-titles">
              <h2 className="cluv-title-card cluv-m-0">Status Layanan &amp; Modul Lanjutan</h2>
              <p className="cluv-caption cluv-text-muted cluv-m-0">
                {permissions.isSuper
                  ? 'Ringkasan probe Edge, Storage, AI, Search, dan Payment.'
                  : 'Lingkup akses dan katalog modul lanjutan sesuai peran Anda.'}
              </p>
            </div>
          </div>

          <div className="cluv-bento-body cluv-gap-3">
            {permissions.isSuper ? (
              summary.isLoading ? (
                <div className="cluv-skeleton is-text" />
              ) : summary.healthSummary && summary.healthSummary.services.length > 0 ? (
                <div className="admin-health-pills">
                  {summary.healthSummary.services.map((svc) => (
                    <span key={svc.id} className={`cluv-badge ${getServiceBadgeClass(svc.status)}`}>
                      {svc.name}: {svc.status === 'operational' ? 'Aktif' : svc.status}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="cluv-body cluv-text-muted cluv-m-0">
                  {summary.errors.health || 'Status layanan belum tersedia saat ini.'}
                </p>
              )
            ) : (
              <div className="cluv-flex-col cluv-gap-2">
                <p className="cluv-body cluv-text-muted cluv-m-0">
                  Akses Anda aktif untuk peran <strong>{permissions.roleBadgeInfo.label}</strong>.
                  {permissions.canSeeConfig &&
                    summary.activeProductsCount !== null &&
                    ` Tersedia ${summary.activeProductsCount} produk aktif di katalog rekomendasi.`}
                </p>
                <div className="admin-health-pills">
                  {permissions.canSeeUsers && (
                    <Link to="/admin/users" className="cluv-badge is-teal admin-kpi-link">
                      <Users size={12} /> Direktori Pengguna
                    </Link>
                  )}
                  {permissions.canSeeConfig && (
                    <Link to="/admin/prompts" className="cluv-badge is-teal admin-kpi-link">
                      <FileText size={12} /> Prompt AI
                    </Link>
                  )}
                  {permissions.canSeeBusiness && (
                    <Link to="/admin/pricing" className="cluv-badge is-gold admin-kpi-link">
                      <Layers size={12} /> Paket Akses
                    </Link>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="cluv-bento-footer">
            <span className="cluv-caption cluv-text-muted">
              {visibleAdvancedCount === 0
                ? 'Seluruh modul akses Anda sudah tampil di atas'
                : showAllModules
                  ? 'Menampilkan seluruh katalog modul'
                  : `${visibleAdvancedCount} modul lanjutan disembunyikan`}
            </span>
            {(visibleAdvancedCount > 0 || sections.length > 1) && (
              <button
                type="button"
                onClick={() => setShowAllModules((prev) => !prev)}
                className="cluv-btn is-outline is-sm"
              >
                <span>{showAllModules ? 'Tutup Modul Lanjutan' : 'Tampilkan Semua Modul Lanjutan'}</span>
                {showAllModules ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>
            )}
          </div>
        </section>
      </div>

      {showAllModules && (
        <div className="cluv-flex-col cluv-gap-5 cluv-animate-fade">
          {sections.map((section) => (
            <AdminOverviewSection key={section.id} section={section} />
          ))}
        </div>
      )}
    </div>
  )
}
