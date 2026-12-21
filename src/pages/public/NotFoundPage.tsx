// src/pages/public/NotFoundPage.tsx
// Halaman 404 (Not Found) Ramah Pengguna — Tailwind CSS v4 + unified @/components/ui

import { Link } from 'react-router-dom'
import { HelpCircle, Home, Search } from 'lucide-react'
import { Button, Card } from '@/components/ui'

export default function NotFoundPage() {
  return (
    <div className="flex min-h-[70dvh] items-center justify-center bg-background px-4 py-12 sm:px-6">
      <Card className="w-full max-w-lg p-6 text-center sm:p-8">
        <div className="flex flex-col items-center py-2">
          <div className="relative mb-4 flex items-center justify-center">
            <span className="font-display text-7xl font-black tracking-tight text-brand-line tabular-nums sm:text-8xl">
              404
            </span>
            <span className="absolute flex h-14 w-14 items-center justify-center rounded-2xl border border-brand-line bg-card text-primary shadow-sm">
              <Search className="h-7 w-7" aria-hidden="true" />
            </span>
          </div>

          <h1 className="mb-2 font-display text-2xl font-extrabold tracking-tight text-foreground">
            Halaman Tidak Ditemukan
          </h1>
          <p className="mb-6 max-w-sm text-sm leading-relaxed text-muted-foreground">
            Maaf, tautan yang kamu tuju mungkin salah ketik, telah dipindahkan, atau masa berlakunya
            telah berakhir.
          </p>

          <div className="mb-6 flex w-full flex-col justify-center gap-2.5 sm:w-auto sm:flex-row">
            <Button
              variant="primary"
              size="md"
              to="/"
              iconLeft={<Home className="h-4 w-4" aria-hidden="true" />}
            >
              Kembali ke Beranda
            </Button>
            <Button
              variant="secondary"
              size="md"
              to="/faq"
              iconLeft={<HelpCircle className="h-4 w-4" aria-hidden="true" />}
            >
              Pusat Bantuan &amp; FAQ
            </Button>
          </div>
        </div>

        <div className="border-t border-border pt-4">
          <span className="mb-2.5 block text-xs font-bold text-muted-foreground">
            Tautan Cepat yang Mungkin Kamu Cari:
          </span>
          <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5 text-xs font-semibold">
            <Link to="/paket" className="text-primary hover:underline">
              Paket Akses
            </Link>
            <span className="text-muted-foreground" aria-hidden="true">
              •
            </span>
            <Link to="/" className="text-primary hover:underline">
              Beranda Skincluv
            </Link>
            <span className="text-muted-foreground" aria-hidden="true">
              •
            </span>
            <Link to="/contact" className="text-primary hover:underline">
              Kontak Dukungan
            </Link>
            <span className="text-muted-foreground" aria-hidden="true">
              •
            </span>
            <Link to="/terms" className="text-primary hover:underline">
              Syarat Layanan
            </Link>
            <span className="text-muted-foreground" aria-hidden="true">
              •
            </span>
            <Link to="/medical-disclaimer" className="text-primary hover:underline">
              Penyangkalan Medis
            </Link>
          </div>
        </div>
      </Card>
    </div>
  )
}
