// src/pages/app/BrandStorePage.tsx
// Dedicated management page for Link Konsultasi Toko (`/dashboard/toko`).

import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { BrandWidgetManagerPanel } from '@/components/dashboard/BrandWidgetManagerPanel'

export default function BrandStorePage() {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 px-4 pt-4 pb-8 lg:space-y-6 lg:px-8 lg:py-8">
      <div className="space-y-2">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Kembali ke Beranda</span>
        </Link>
        <div>
          <h1 className="font-display text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
            Link Konsultasi Toko
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            Buat 1 link katalog skincare untuk bio IG, TikTok, WA CS, dan kartu ucapan paket.
          </p>
        </div>
      </div>

      <BrandWidgetManagerPanel />
    </div>
  )
}
