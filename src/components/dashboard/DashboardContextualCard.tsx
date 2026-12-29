// src/components/dashboard/DashboardContextualCard.tsx
// Layer-3 contextual bottom card for `/dashboard`: Store status summary or Brand promo CTA.

import { useState } from 'react'
import { ArrowRight, Check, Copy, ExternalLink, QrCode, Store } from 'lucide-react'
import { Badge, Button, Card, Skeleton } from '@/components/ui'
import type { BrandWidget } from '@/types/database'
import { buildPublicWidgetUrl, MAX_WIDGET_SKUS } from '@/utils/brandWidgetValidation'
import { copyTextSafely } from '@/utils/tripayHelpers'
import { BrandWidgetQrModal } from './BrandWidgetQrModal'

interface DashboardContextualCardProps {
  loading: boolean
  isBrandSuite: boolean
  ownedWidget: BrandWidget | null
  productCount: number
}

export function DashboardContextualCard({
  loading,
  isBrandSuite,
  ownedWidget,
  productCount,
}: DashboardContextualCardProps) {
  const [copiedLink, setCopiedLink] = useState(false)
  const [qrOpen, setQrOpen] = useState(false)

  if (loading) {
    return <Skeleton className="h-28 w-full rounded-2xl" />
  }

  const showStoreStatusCard = isBrandSuite || Boolean(ownedWidget)
  const publicStoreUrl = ownedWidget ? buildPublicWidgetUrl(ownedWidget.brand_slug) : ''

  const handleCopyStoreUrl = async () => {
    if (!publicStoreUrl) return
    if (await copyTextSafely(publicStoreUrl)) {
      setCopiedLink(true)
      window.setTimeout(() => setCopiedLink(false), 2000)
    }
  }

  if (!showStoreStatusCard) {
    return (
      <Card className="flex flex-col gap-3 border-brand-line/70 bg-brand-soft/35 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-sm font-bold text-foreground sm:text-base">
            Punya brand skincare sendiri?
          </h2>
          <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
            Bikin Link Konsultasi Toko buat bio IG &amp; WA CS — bantu pembeli cek kecocokan bahan
            produkmu.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            to="/w/demo-glowlab"
            iconRight={<ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            Lihat Contoh Toko
          </Button>
          <Button variant="primary" size="sm" to="/paket">
            Lihat Paket
          </Button>
        </div>
      </Card>
    )
  }

  return (
    <>
      <Card className="space-y-3.5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gold-soft text-gold">
              <Store className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-foreground sm:text-base">
                {ownedWidget ? ownedWidget.brand_name : 'Siapkan Link Konsultasi Tokomu'}
              </h2>
              <p className="text-xs text-muted-foreground tabular-nums">
                {ownedWidget
                  ? `${productCount}/${MAX_WIDGET_SKUS} produk tersimpan`
                  : 'Belum ada link toko dibuat — mulai atur sekarang.'}
              </p>
            </div>
          </div>
          {ownedWidget && (
            <Badge variant={ownedWidget.is_published ? 'brand' : 'secondary'} size="sm">
              {ownedWidget.is_published ? 'Sudah Tayang' : 'Draf'}
            </Badge>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {ownedWidget && (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                iconLeft={
                  copiedLink ? (
                    <Check className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )
                }
                onClick={() => void handleCopyStoreUrl()}
              >
                {copiedLink ? 'Tersalin' : 'Salin Link'}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                iconLeft={<QrCode className="h-3.5 w-3.5" aria-hidden="true" />}
                onClick={() => setQrOpen(true)}
              >
                QR Code
              </Button>
            </>
          )}
          <Button
            variant="primary"
            size="sm"
            to="/dashboard/toko"
            iconRight={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            Kelola Toko
          </Button>
        </div>
      </Card>

      {ownedWidget && (
        <BrandWidgetQrModal
          open={qrOpen}
          brandName={ownedWidget.brand_name}
          brandSlug={ownedWidget.brand_slug}
          publicUrl={publicStoreUrl}
          onClose={() => setQrOpen(false)}
        />
      )}
    </>
  )
}
