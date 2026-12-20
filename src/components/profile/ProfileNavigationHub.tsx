// src/components/profile/ProfileNavigationHub.tsx
// Hub navigasi sub-halaman Profil, Privasi UU PDP & Riwayat Akun (Mobile Menu Rows + Desktop Hub Cards).

import { Link } from 'react-router-dom'
import {
  Activity,
  ArrowRight,
  ChevronRight,
  History,
  LogOut,
  Receipt,
  ShieldCheck,
} from 'lucide-react'
import { Badge, Button } from '@/components/ui'
import { AdminPortalLink } from '@/components/layout/AdminPortalLink'

interface ProfileNavigationHubProps {
  skinTypeLabel: string
  concernsCount: number
  canAccessAdmin: boolean
  signingOut: boolean
  onSignOut: () => void
}

export function ProfileNavigationHub({
  skinTypeLabel,
  concernsCount,
  canAccessAdmin,
  signingOut,
  onSignOut,
}: ProfileNavigationHubProps) {
  return (
    <>
      {/* Mobile Grouped Menu Rows */}
      <div className="cluv-hide-desktop cluv-flex-col cluv-gap-4">
        <div className="cluv-menu-group">
          <Link to="/profile/skin" className="cluv-menu-row">
            <div className="cluv-menu-row-main">
              <div className="cluv-menu-row-icon is-teal">
                <Activity size={18} />
              </div>
              <span className="cluv-menu-row-title">Profil &amp; Preferensi Kulit</span>
            </div>
            <div className="cluv-menu-row-trailing">
              <span className="cluv-menu-row-status">{skinTypeLabel}</span>
              <ChevronRight size={18} className="cluv-menu-row-chevron" />
            </div>
          </Link>

          <Link to="/privacy-center" className="cluv-menu-row">
            <div className="cluv-menu-row-main">
              <div className="cluv-menu-row-icon is-gold">
                <ShieldCheck size={18} />
              </div>
              <span className="cluv-menu-row-title">Pusat Privasi &amp; Data</span>
            </div>
            <div className="cluv-menu-row-trailing">
              <span className="cluv-menu-row-status">UU PDP</span>
              <ChevronRight size={18} className="cluv-menu-row-chevron" />
            </div>
          </Link>
        </div>

        <div className="cluv-menu-group">
          <Link to="/transactions" className="cluv-menu-row">
            <div className="cluv-menu-row-main">
              <div className="cluv-menu-row-icon is-blue">
                <Receipt size={18} />
              </div>
              <span className="cluv-menu-row-title">Riwayat Tagihan</span>
            </div>
            <div className="cluv-menu-row-trailing">
              <ChevronRight size={18} className="cluv-menu-row-chevron" />
            </div>
          </Link>

          <Link to="/coin-history" className="cluv-menu-row">
            <div className="cluv-menu-row-main">
              <div className="cluv-menu-row-icon is-amber">
                <History size={18} />
              </div>
              <span className="cluv-menu-row-title">Mutasi AI Credits</span>
            </div>
            <div className="cluv-menu-row-trailing">
              <ChevronRight size={18} className="cluv-menu-row-chevron" />
            </div>
          </Link>

          {canAccessAdmin && (
            <AdminPortalLink className="cluv-menu-row">
              <div className="cluv-menu-row-main">
                <div className="cluv-menu-row-icon is-rose">
                  <ShieldCheck size={18} />
                </div>
                <span className="cluv-menu-row-title">Admin Control Center</span>
              </div>
              <div className="cluv-menu-row-trailing">
                <ChevronRight size={18} className="cluv-menu-row-chevron" />
              </div>
            </AdminPortalLink>
          )}

          <button
            type="button"
            onClick={onSignOut}
            disabled={signingOut}
            className="cluv-menu-row is-danger"
          >
            <div className="cluv-menu-row-main">
              <div className="cluv-menu-row-icon is-rose">
                <LogOut size={18} />
              </div>
              <span className="cluv-menu-row-title">
                {signingOut ? 'Keluar dari akun...' : 'Keluar dari Akun'}
              </span>
            </div>
            <div className="cluv-menu-row-trailing">
              <ChevronRight size={18} className="cluv-menu-row-chevron" />
            </div>
          </button>
        </div>
      </div>

      {/* Desktop Hub Cards */}
      <div className="cluv-hide-mobile cluv-flex-col cluv-gap-5">
        <div className="cluv-card cluv-flex-col cluv-gap-4">
          <div className="cluv-flex-row cluv-items-start cluv-gap-3">
            <div className="cluv-card-icon-wrap is-sm is-teal">
              <Activity size={20} />
            </div>
            <div className="cluv-flex-col cluv-gap-1 cluv-flex-1">
              <h3 className="cluv-title-card">Profil &amp; Preferensi Kulit</h3>
              <p className="cluv-caption cluv-text-muted">
                Atur tipe kulit wajah, target perawatan harian, dan bahan yang ingin kamu hindari
                untuk memandu analisis personal Skinsistant AI.
              </p>
            </div>
          </div>

          <div className="cluv-flex-row cluv-gap-2 cluv-flex-wrap">
            <Badge variant="slate">
              Tipe Kulit: <strong className="cluv-ml-1">{skinTypeLabel}</strong>
            </Badge>
            <Badge variant="slate">
              Target &amp; Sensitivitas:{' '}
              <strong className="cluv-ml-1 cluv-tabular-nums">{concernsCount} Dipilih</strong>
            </Badge>
          </div>

          <Button
            variant="outline"
            size="sm"
            block
            iconRight={<ArrowRight size={15} />}
            to="/profile/skin"
            className="cluv-justify-between"
          >
            Kelola Profil &amp; Preferensi Kulit
          </Button>
        </div>

        <div className="cluv-card cluv-flex-col cluv-gap-4">
          <div className="cluv-flex-row cluv-items-start cluv-gap-3">
            <div className="cluv-card-icon-wrap is-sm is-gold">
              <ShieldCheck size={20} />
            </div>
            <div className="cluv-flex-col cluv-gap-1 cluv-flex-1">
              <h3 className="cluv-title-card">Pusat Privasi &amp; Hak Hapus Data</h3>
              <p className="cluv-caption cluv-text-muted">
                Kendali privasi data biometrik, izin memori percakapan Skinsistant AI, dan hak
                penghapusan akun permanen (UU PDP No. 27/2022).
              </p>
            </div>
          </div>

          <div className="cluv-flex-row cluv-gap-2 cluv-flex-wrap">
            <Badge variant="teal">
              Perlindungan: <strong className="cluv-ml-1">UU PDP No. 27/2022</strong>
            </Badge>
            <Badge variant="slate">
              Biometrik: <strong className="cluv-ml-1">Terkontrol</strong>
            </Badge>
          </div>

          <Button
            variant="outline"
            size="sm"
            block
            iconRight={<ArrowRight size={15} />}
            to="/privacy-center"
            className="cluv-justify-between"
          >
            Buka Pusat Privasi &amp; Data
          </Button>
        </div>

        <div className="cluv-card">
          <h3 className="cluv-caption cluv-font-bold cluv-text-muted cluv-mb-3">
            RIWAYAT AKTIVITAS &amp; PEMBAYARAN
          </h3>
          <div className="cluv-flex-col cluv-gap-2.5">
            <Link to="/transactions" className="cluv-card-strip is-neutral is-interactive">
              <div className="cluv-card-strip-main">
                <div className="cluv-card-icon-wrap is-sm">
                  <Receipt size={16} />
                </div>
                <div className="cluv-card-strip-body">
                  <h4 className="cluv-card-strip-title">Riwayat Tagihan</h4>
                  <p className="cluv-caption cluv-text-muted">Status pembayaran paket akses</p>
                </div>
              </div>
              <ArrowRight size={16} className="cluv-text-muted" />
            </Link>

            <Link to="/coin-history" className="cluv-card-strip is-neutral is-interactive">
              <div className="cluv-card-strip-main">
                <div className="cluv-card-icon-wrap is-sm is-gold">
                  <History size={16} />
                </div>
                <div className="cluv-card-strip-body">
                  <h4 className="cluv-card-strip-title">Mutasi AI Credits</h4>
                  <p className="cluv-caption cluv-text-muted">Riwayat debit dan perolehan credits</p>
                </div>
              </div>
              <ArrowRight size={16} className="cluv-text-muted" />
            </Link>

            {canAccessAdmin && (
              <AdminPortalLink className="cluv-card-strip is-neutral is-interactive">
                <div className="cluv-card-strip-main">
                  <div className="cluv-card-icon-wrap is-sm is-rose">
                    <ShieldCheck size={16} />
                  </div>
                  <div className="cluv-card-strip-body">
                    <h4 className="cluv-card-strip-title">Admin Control Center</h4>
                    <p className="cluv-caption cluv-text-muted">Panel manajemen sistem Skincluv</p>
                  </div>
                </div>
                <ArrowRight size={16} className="cluv-text-muted" />
              </AdminPortalLink>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
