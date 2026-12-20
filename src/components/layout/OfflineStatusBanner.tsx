// src/components/layout/OfflineStatusBanner.tsx
// Banner status jaringan non-destruktif (anti-AI-slop-ui §8): tidak menghapus layar saat offline.

import { useEffect, useState } from 'react'
import { WifiOff } from 'lucide-react'

export default function OfflineStatusBanner() {
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  )

  useEffect(() => {
    const handleOnline = () => setIsOffline(false)
    const handleOffline = () => setIsOffline(true)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  if (!isOffline) return null

  return (
    <div className="cluv-offline-banner" role="status" aria-live="polite">
      <WifiOff size={15} className="cluv-offline-banner-icon" aria-hidden="true" />
      <span>Koneksi terputus. Data terakhir tetap ditampilkan hingga jaringan kembali.</span>
    </div>
  )
}
