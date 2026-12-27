// src/components/layout/AuthLayout.tsx
// Split-Screen Editorial Auth Layout — Tailwind CSS v4

import { Link, Outlet } from 'react-router-dom'
import { ShieldCheck, Sparkles } from 'lucide-react'
import { Badge, Card } from '@/components/ui'
import { InAppBrowserBanner } from '@/components/layout/InAppBrowserBanner'
import { isAdminOnlySurface } from '@/utils/appSurface'

export default function AuthLayout() {
  const isAdminSurface = isAdminOnlySurface()
  const brandHref = isAdminSurface ? '/admin' : '/'
  const badgeLabel = isAdminSurface ? 'Skincluv Admin Console' : 'Skincluv Sintesis'
  const headlineCopy = isAdminSurface
    ? 'Panel operasional internal untuk tata kelola aturan kepatuhan, pemantauan kuota AI, Hosted Widget, dan audit tagihan Tripay.'
    : '“Pre-check naskah promosi dan komposisi INCI lebih cepat sebelum tayang di LIVE atau etalase marketplace.”'
  const subBadgeCopy = isAdminSurface
    ? 'Akses Terbatas • RBAC & Audit Log'
    : 'Login OTP Email 6 Digit • Ramah WebView'
  const footerNote = isAdminSurface
    ? 'Portal Internal Operasional Skincluv • Isolasi RBAC & Audit Trail Aktif'
    : 'Referensi regulasi PerBPOM & TikTok Shop AHR • Dilindungi UU PDP No. 27/2022'

  return (
    <div className="flex min-h-dvh w-full flex-col bg-background text-foreground">
      <InAppBrowserBanner />
      <div className="grid flex-1 w-full lg:grid-cols-2">
        {/* Desktop Editorial Visual Showcase */}
        <aside className="relative hidden overflow-hidden bg-foreground lg:flex lg:flex-col lg:justify-between lg:p-10 xl:p-12">
          <img
            src="/images/skincare-routine-warmth.webp"
            alt={isAdminSurface ? 'Skincluv Admin Console' : 'Workspace Skincluv Sintesis'}
            width={800}
            height={1000}
            className="absolute inset-0 h-full w-full object-cover opacity-55"
            decoding="async"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-foreground/95 via-foreground/55 to-foreground/45"
            aria-hidden="true"
          />

          <div className="relative z-10 flex h-full flex-col justify-between">
            <div>
              <Link
                to={brandHref}
                title={isAdminSurface ? 'Skincluv Admin Console' : 'Kembali ke Beranda Skincluv'}
                className="inline-flex items-center gap-2.5 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
                  <Sparkles className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                <span className="font-display text-lg font-extrabold tracking-tight text-primary-foreground">
                  {isAdminSurface ? 'SKINCLUV ADMIN' : 'SKINCLUV'}
                </span>
              </Link>
            </div>

            <div className="max-w-md space-y-4 rounded-2xl border border-primary-foreground/15 bg-card/12 p-6 backdrop-blur-md">
              <Badge variant="brand" dot pulse className="border-primary-foreground/25 bg-card/90">
                {badgeLabel}
              </Badge>
              <p className="font-display text-xl font-bold leading-snug text-primary-foreground">
                {headlineCopy}
              </p>
              <div className="flex items-center gap-2">
                <Badge
                  variant="teal"
                  icon={<ShieldCheck className="h-3 w-3" aria-hidden="true" />}
                  className="border-primary-foreground/20 bg-card/90"
                >
                  {subBadgeCopy}
                </Badge>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-primary-foreground/75">{footerNote}</p>
          </div>
        </aside>

        {/* Auth Main Pane */}
        <main className="flex min-h-dvh flex-col bg-background lg:items-center lg:justify-center lg:p-8 xl:p-12">
          {/* Mobile Canopy Header */}
          <div className="relative overflow-hidden bg-foreground px-5 pb-10 pt-7 lg:hidden">
            <img
              src="/images/skincare-routine-warmth.webp"
              alt={isAdminSurface ? 'Skincluv Admin Console' : 'Workspace Skincluv Sintesis'}
              width={800}
              height={360}
              className="absolute inset-0 h-full w-full object-cover opacity-50"
              decoding="async"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-foreground/95 via-foreground/55 to-foreground/45"
              aria-hidden="true"
            />
            <div className="relative z-10 flex flex-col items-start gap-3">
              <Link
                to={brandHref}
                title={isAdminSurface ? 'Skincluv Admin Console' : 'Skincluv Beranda'}
                className="inline-flex items-center gap-2.5 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span className="flex h-8.5 w-8.5 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="font-display text-base font-extrabold tracking-tight text-primary-foreground">
                  {isAdminSurface ? 'SKINCLUV ADMIN' : 'SKINCLUV'}
                </span>
              </Link>
              <Badge variant="brand" dot pulse size="sm" className="border-primary-foreground/20 bg-card/90">
                {badgeLabel}
              </Badge>
            </div>
          </div>

          {/* Centered Form Card */}
          <div className="relative z-10 -mt-5 flex flex-1 flex-col px-4 pb-8 sm:px-6 lg:mt-0 lg:w-full lg:max-w-md lg:flex-none lg:px-0 lg:pb-0">
            <Card className="w-full rounded-2xl border-border/80 p-5 shadow-sm sm:p-7">
              <Outlet />
            </Card>
          </div>
        </main>
      </div>
    </div>
  )
}
