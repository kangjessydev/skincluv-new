// src/pages/public/BrandWidgetPage.tsx
// Ultra-lightweight multi-tenant Hosted Link-in-Bio Widget `/w/:brandSlug` (100% Rp 0 AI).

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AlertTriangle, ExternalLink, Info, MessageCircle, RefreshCw, ShieldCheck, Store } from 'lucide-react'
import InChatConflictMatrixCard from '@/components/widget/InChatConflictMatrixCard'
import InChatProductComparisonCard from '@/components/widget/InChatProductComparisonCard'
import InChatRoutineCard from '@/components/widget/InChatRoutineCard'
import { InAppBrowserBanner } from '@/components/layout/InAppBrowserBanner'
import { Alert, Badge, Button, Card, SkeletonCard } from '@/components/ui'
import { BrandWidgetProfileSelector } from '@/components/widget/BrandWidgetProfileSelector'
import {
  fetchPublicBrandWidget,
  type PublicBrandWidgetBundle,
} from '@/lib/brandWidgetApi'
import { cn } from '@/lib/utils'
import {
  evaluateBrandWidgetCatalog,
  type WidgetVisitorSelection,
} from '@/utils/brandWidgetEngine'
import { getAccentTokenMeta, toStrictHttpsUrl } from '@/utils/brandWidgetValidation'
import { COMPLIANCE_DISCLAIMER_TEXT } from '@/utils/complianceDisclaimer'

export default function BrandWidgetPage() {
  const { brandSlug = '' } = useParams<{ brandSlug: string }>()
  const [bundle, setBundle] = useState<PublicBrandWidgetBundle | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [demoNotice, setDemoNotice] = useState<string | null>(null)
  const [hasInteracted, setHasInteracted] = useState(false)
  const resultsAnchorRef = useRef<HTMLDivElement>(null)
  const [selection, setSelection] = useState<WidgetVisitorSelection>({
    skinType: 'combination',
    conditions: [],
    homeActives: [],
  })

  const handleSelectionChange = (next: WidgetVisitorSelection) => {
    setSelection(next)
    setHasInteracted(true)
  }

  const handleJumpToResults = () => {
    resultsAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const loadWidget = useCallback(async () => {
    setLoading(true)
    setError(null)
    setDemoNotice(null)
    try {
      const widgetRes = await fetchPublicBrandWidget(brandSlug)
      setBundle(widgetRes)
    } catch (err) {
      console.error('[BrandWidgetPage] loadWidget error:', err)
      setError('Gagal memuat halaman brand saat ini. Silakan coba beberapa saat lagi.')
    } finally {
      setLoading(false)
    }
  }, [brandSlug])

  useEffect(() => {
    void loadWidget()
  }, [loadWidget])

  const matchResult = useMemo(() => {
    if (!bundle) return null
    return evaluateBrandWidgetCatalog(
      bundle.widget.brand_name,
      bundle.products,
      selection,
      bundle.referenceData
    )
  }, [bundle, selection])

  if (loading) {
    return (
      <main className="mx-auto min-h-dvh w-full max-w-2xl space-y-4 px-4 py-6">
        <SkeletonCard height={120} />
        <SkeletonCard height={180} />
        <SkeletonCard height={220} />
      </main>
    )
  }

  if (error) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center px-4 py-10">
        <Alert variant="danger" title="Halaman gagal dimuat">
          <div className="space-y-3">
            <p>{error}</p>
            <Button
              variant="outline"
              size="sm"
              iconLeft={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={() => void loadWidget()}
            >
              Muat Ulang
            </Button>
          </div>
        </Alert>
      </main>
    )
  }

  if (!bundle) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center px-4 py-10">
        <Card className="space-y-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary text-muted-foreground">
            <Store className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h1 className="font-display text-xl font-extrabold text-foreground">
              Halaman Toko Tidak Ditemukan
            </h1>
            <p className="text-sm text-muted-foreground">
              Link konsultasi <strong>{brandSlug}</strong> belum ditayangkan atau sedang tidak
              aktif.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Button variant="primary" size="sm" to="/w/demo-glowlab">
              Lihat Contoh Toko
            </Button>
            <Button variant="outline" size="sm" to="/">
              Cek Skrip &amp; Bahan Gratis
            </Button>
          </div>
        </Card>
      </main>
    )
  }

  const { widget, products, rulesVerifiedFromDb } = bundle
  const accent = getAccentTokenMeta(widget.accent_token)
  const safeLogoUrl = toStrictHttpsUrl(widget.logo_url)
  const safeWaUrl = toStrictHttpsUrl(widget.wa_cs_url)
  const isDemo = Boolean(widget.is_system_demo)

  const handleDemoAction = (targetLabel: string) => {
    setDemoNotice(
      `Contoh Toko (${targetLabel}): Di Link Konsultasi Toko aslimu, tombol ini langsung mengarah ke Shopee, TikTok Shop, atau WhatsApp resmi milik brand.`
    )
  }

  return (
    <div className="min-h-dvh bg-background">
      <InAppBrowserBanner />
      <main className="mx-auto w-full max-w-2xl space-y-4 px-4 py-5 sm:py-7">
        <header className={cn('rounded-2xl border p-4 sm:p-5', accent.headerClass)}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              {safeLogoUrl ? (
                <img
                  src={safeLogoUrl}
                  alt={widget.brand_name}
                  className="h-12 w-12 shrink-0 rounded-xl border border-border bg-card object-cover"
                />
              ) : (
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-foreground">
                  <Store className="h-6 w-6" aria-hidden="true" />
                </span>
              )}
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant={isDemo ? 'gold' : accent.badgeVariant} size="sm">
                    {isDemo ? 'Contoh Toko' : 'Link Konsultasi Toko'}
                  </Badge>
                  <Badge variant="secondary" size="sm" className="tabular-nums">
                    {products.length} Produk
                  </Badge>
                </div>
                <h1 className="line-clamp-2 break-words font-display text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
                  {widget.brand_name}
                </h1>
                <p className="text-xs text-muted-foreground">
                  Cek kecocokan produk &amp; bentrok bahan langsung tanpa perlu daftar akun.
                </p>
              </div>
            </div>

            {safeWaUrl &&
              (isDemo ? (
                <button
                  type="button"
                  onClick={() => handleDemoAction('Tanya CS WA')}
                  className={cn(
                    'inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition-colors',
                    accent.buttonClass
                  )}
                >
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Tanya CS WA (Demo)</span>
                </button>
              ) : (
                <a
                  href={safeWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    'inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition-colors',
                    accent.buttonClass
                  )}
                >
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Tanya CS WA</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              ))}
          </div>
        </header>

        {isDemo && (
          <Alert variant="info" compact icon={<Info className="h-4 w-4" aria-hidden="true" />}>
            {demoNotice ??
              'Ini contoh Link Konsultasi Toko Skincluv. Semua cek kecocokan bahan berjalan instan — tombol beli & CS WA pada contoh ini hanya simulasi.'}
          </Alert>
        )}

        {!rulesVerifiedFromDb && (
          <Alert
            variant="warning"
            compact
            icon={<AlertTriangle className="h-4 w-4" aria-hidden="true" />}
          >
            Menampilkan panduan dasar — beberapa detail sedang dimuat.
          </Alert>
        )}

        <BrandWidgetProfileSelector
          value={selection}
          onChange={handleSelectionChange}
          hasInteracted={hasInteracted}
          onJumpToResults={handleJumpToResults}
        />

        <div ref={resultsAnchorRef} className="scroll-mt-4 space-y-4">
          {matchResult?.conflictPayload ? (
            <InChatConflictMatrixCard
              payload={matchResult.conflictPayload}
              isDbVerified={rulesVerifiedFromDb}
            />
          ) : (
            <Alert variant="success" compact icon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}>
              Aman! Tidak ada bentrok bahan atau catatan khusus dari pilihanmu. Tetap coba sedikit
              di area kecil dulu sebelum dipakai rutin ya.
            </Alert>
          )}

          {matchResult?.routinePayload && <InChatRoutineCard payload={matchResult.routinePayload} />}

          {matchResult?.comparisonPayload ? (
            <InChatProductComparisonCard
              payload={matchResult.comparisonPayload}
              onDemoLinkClick={isDemo ? (name) => handleDemoAction(name) : undefined}
            />
          ) : (
            <Card size="sm" className="py-6 text-center text-sm text-muted-foreground">
              Brand ini belum menambahkan produk aktif ke katalog tokonya.
            </Card>
          )}
        </div>

        <footer className="space-y-2 border-t border-border pt-4 pb-6 text-center text-[11px] leading-relaxed text-muted-foreground">
          <p>{COMPLIANCE_DISCLAIMER_TEXT}</p>
          <p>
            Ditenagai oleh{' '}
            <Link to="/" className="font-semibold text-primary hover:underline">
              Skincluv
            </Link>{' '}
            ·{' '}
            <Link to="/paket" className="font-semibold text-primary hover:underline">
              Buat Link Toko untuk Brand Anda
            </Link>
          </p>
        </footer>
      </main>
    </div>
  )
}
