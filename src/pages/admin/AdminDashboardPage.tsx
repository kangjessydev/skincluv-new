import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen, Cpu, Layers, RefreshCw, ShieldCheck, Users } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { getAdminPermissions } from '@/utils/adminPermissions'
import { useAdminDashboardSummary } from '@/hooks/useAdminDashboardSummary'
import { AdminKpiGrid } from '@/components/admin/dashboard/AdminKpiGrid'
import { Badge, Button, PageHeader } from '@/components/ui'
import type { ServiceDisplayStatus } from '@/components/admin/health/types'

function getServiceBadgeClass(status: ServiceDisplayStatus): string {
  switch (status) {
    case 'operational':
      return 'is-teal'
    case 'down':
      return 'is-rose'
    case 'testing':
      return 'is-slate'
    default:
      return 'is-gold'
  }
}

function getServiceStatusLabel(status: ServiceDisplayStatus): string {
  switch (status) {
    case 'operational':
      return 'Aktif'
    case 'degraded':
      return 'Terbatas'
    case 'down':
      return 'Gangguan'
    case 'testing':
      return 'Mengecek'
    default:
      return 'Belum Diatur'
  }
}

export default function AdminDashboardPage() {
  const { userRoles, isAdmin } = useAuthStore()
  const permissions = useMemo(() => getAdminPermissions(userRoles, isAdmin), [userRoles, isAdmin])
  const summary = useAdminDashboardSummary(permissions)

  const quickActions = useMemo(() => {
    const items: Array<{ to: string; label: string; badge: string; show: boolean }> = [
      { to: '/admin/users', label: 'Lihat Pengguna & Saldo Credits', badge: 'Pengguna', show: permissions.canSeeUsers },
      { to: '/admin/transactions?tab=tagihan', label: 'Cek Tagihan & Aktifkan Paket', badge: 'Tagihan', show: permissions.canSeeBusiness },
      { to: '/admin/transactions?tab=paket', label: 'Atur Harga & Paket Akses', badge: 'Paket', show: permissions.canSeeBusiness },
      { to: '/admin/products?tab=produk', label: 'Kelola Katalog Produk', badge: 'Produk', show: permissions.canSeeConfig },
      { to: '/admin/products?tab=bahan', label: 'Kamus Bahan AI', badge: 'Bahan', show: permissions.canSeeAiBrain },
      { to: '/admin/settings?tab=model', label: 'Model AI & API Key', badge: 'AI', show: permissions.canSeeConfig },
      { to: '/admin/settings?tab=pesan-cs', label: 'Baca Pesan Masuk CS', badge: 'CS', show: permissions.canSeeUsers },
    ]
    return items.filter((item) => item.show)
  }, [permissions.canSeeUsers, permissions.canSeeBusiness, permissions.canSeeConfig, permissions.canSeeAiBrain])

  return (
    <div className="admin-page-container cluv-animate-fade">
      <PageHeader
        title="Ringkasan Admin"
        subtitle="Pantau pengguna, transaksi, biaya AI, dan status layanan utama dalam satu layar."
        badge={
          <Badge className={`is-sm ${permissions.roleBadgeInfo.className}`}>
            {permissions.roleBadgeInfo.label}
          </Badge>
        }
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => void summary.refresh()}
            loading={summary.isLoading}
            iconLeft={!summary.isLoading ? <RefreshCw size={14} aria-hidden="true" /> : undefined}
          >
            Segarkan
          </Button>
        }
      />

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
                <Cpu size={18} aria-hidden="true" />
              </div>
            </div>
            <div className="cluv-bento-header-titles">
              <h2 className="cluv-title-card cluv-m-0">Akses Cepat</h2>
              <p className="cluv-caption cluv-text-muted cluv-m-0">
                Pintasan menuju tugas operasional yang paling sering dibuka.
              </p>
            </div>
          </div>

          <div className="cluv-bento-body">
            <div className="cluv-action-tile-group">
              {quickActions.map((item) => (
                <Link key={item.to} to={item.to} className="cluv-action-tile">
                  <span className="admin-tile-label">{item.label}</span>
                  <span className="cluv-flex cluv-items-center cluv-gap-2">
                    <Badge className="is-sm is-slate">{item.badge}</Badge>
                    <ArrowRight size={15} aria-hidden="true" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="cluv-bento-card" aria-label="Status layanan utama">
          <div className="cluv-bento-header is-inline">
            <div className="cluv-bento-header-icon">
              <div className="cluv-card-icon-wrap is-purple">
                <ShieldCheck size={18} aria-hidden="true" />
              </div>
            </div>
            <div className="cluv-bento-header-titles">
              <h2 className="cluv-title-card cluv-m-0">Status Layanan</h2>
              <p className="cluv-caption cluv-text-muted cluv-m-0">
                {permissions.isSuper
                  ? 'Kondisi terbaru database, penyimpanan, AI, pencarian, dan pembayaran.'
                  : 'Cakupan menu yang tersedia untuk peran Anda saat ini.'}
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
                    <Badge key={svc.id} className={getServiceBadgeClass(svc.status)}>
                      {svc.name}: {getServiceStatusLabel(svc.status)}
                    </Badge>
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
                  Anda masuk sebagai <strong>{permissions.roleBadgeInfo.label}</strong>.
                  {permissions.canSeeConfig &&
                    summary.activeProductsCount !== null &&
                    ` Saat ini ada ${summary.activeProductsCount} produk aktif di katalog.`}
                </p>
                <div className="admin-health-pills">
                  {permissions.canSeeUsers && (
                    <Link to="/admin/users" className="cluv-badge is-teal admin-kpi-link">
                      <Users size={12} aria-hidden="true" /> Pengguna
                    </Link>
                  )}
                  {permissions.canSeeBusiness && (
                    <Link to="/admin/transactions?tab=paket" className="cluv-badge is-gold admin-kpi-link">
                      <Layers size={12} aria-hidden="true" /> Paket Akses
                    </Link>
                  )}
                  {permissions.canSeeAiBrain && (
                    <Link to="/admin/products?tab=bahan" className="cluv-badge is-teal admin-kpi-link">
                      <BookOpen size={12} aria-hidden="true" /> Kamus Bahan
                    </Link>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
