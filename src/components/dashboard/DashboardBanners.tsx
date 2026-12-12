// src/components/dashboard/DashboardBanners.tsx
// Top status alerts: subscription expiry, Capacitor-gated APK banner & dashboard RPC error retry.

import { Capacitor } from '@capacitor/core'
import { AlertTriangle, Clock, Smartphone } from 'lucide-react'
import { Alert, Button } from '@/components/ui'
import { writeDismissedAppBanner } from '@/utils/dashboardHelpers'

export interface DashboardBannersProps {
  hasActivePaidPass: boolean
  daysRemaining: number
  expiresAt?: string | null
  showExpiryBanner: boolean
  onDismissExpiryBanner: () => void
  showAppBanner: boolean
  onDismissAppBanner: () => void
  dashboardError: string | null
  onRetryDashboard: () => void
}

export function DashboardBanners({
  hasActivePaidPass,
  daysRemaining,
  expiresAt,
  showExpiryBanner,
  onDismissExpiryBanner,
  showAppBanner,
  onDismissAppBanner,
  dashboardError,
  onRetryDashboard,
}: DashboardBannersProps) {
  const showExpiryAlert =
    showExpiryBanner && hasActivePaidPass && daysRemaining > 0 && daysRemaining <= 3

  const isNativePlatform = Capacitor.isNativePlatform()
  const showNativePromo = !isNativePlatform && showAppBanner

  const formattedExpiry = expiresAt
    ? new Date(expiresAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
    : 'segera'

  return (
    <>
      {dashboardError && (
        <Alert
          variant="danger"
          icon={<AlertTriangle size={18} />}
          title="Gagal Memuat Ringkasan Dashboard"
          action={
            <Button variant="outline" size="sm" onClick={onRetryDashboard}>
              Coba Lagi
            </Button>
          }
        >
          {dashboardError}
        </Alert>
      )}

      {showExpiryAlert && (
        <Alert
          variant="warning"
          icon={daysRemaining === 1 ? <AlertTriangle size={18} /> : <Clock size={18} />}
          title="Masa Aktif Paket Segera Berakhir"
          action={
            <Button variant="primary" size="sm" to="/paket">
              Perpanjang
            </Button>
          }
          onClose={onDismissExpiryBanner}
        >
          Paket Akses kamu tersisa <strong>{daysRemaining} hari</strong> ({formattedExpiry}).
        </Alert>
      )}

      {showNativePromo && (
        <Alert
          variant="info"
          icon={<Smartphone size={18} />}
          title="Aplikasi Android Skincluv Sudah Tersedia"
          action={
            <Button variant="primary" size="sm" to="/download">
              Unduh APK
            </Button>
          }
          onClose={() => {
            writeDismissedAppBanner()
            onDismissAppBanner()
          }}
        >
          Akses kamera langsung tanpa lag, bebas klik izin browser berulang, dan hemat kuota data.
        </Alert>
      )}
    </>
  )
}
