// src/components/dashboard/BrandWidgetQrModal.tsx
// Client-side SVG/PNG QR Code preview & download modal (lazy uqr, safe React SVG JSX).

import { useEffect, useState } from 'react'
import { Check, Copy, Download, QrCode } from 'lucide-react'
import { Alert, Button, Modal, Skeleton } from '@/components/ui'
import {
  downloadQrPng,
  downloadQrSvg,
  generateQrMatrix,
  type QrMatrixData,
} from '@/utils/qrCodeGenerator'
import { copyTextSafely } from '@/utils/tripayHelpers'

interface BrandWidgetQrModalProps {
  open: boolean
  brandName: string
  brandSlug: string
  publicUrl: string
  onClose: () => void
}

export function BrandWidgetQrModal({
  open,
  brandName,
  brandSlug,
  publicUrl,
  onClose,
}: BrandWidgetQrModalProps) {
  const [matrix, setMatrix] = useState<QrMatrixData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [exportingPng, setExportingPng] = useState(false)

  useEffect(() => {
    if (!open || !publicUrl) return
    let active = true
    setLoading(true)
    setError(null)
    void generateQrMatrix(publicUrl)
      .then((res) => {
        if (active) setMatrix(res)
      })
      .catch((err) => {
        console.error('[BrandWidgetQrModal] Failed to generate QR:', err)
        if (active) setError('Gagal membuat QR Code. Muat ulang halaman lalu coba lagi.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [open, publicUrl])

  const handleCopy = async () => {
    const ok = await copyTextSafely(publicUrl)
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    }
  }

  const handleDownloadPng = async () => {
    if (!matrix) return
    setExportingPng(true)
    try {
      await downloadQrPng(matrix, brandSlug, 1024)
    } finally {
      setExportingPng(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        <span className="inline-flex items-center gap-2">
          <QrCode className="h-[18px] w-[18px] text-primary" aria-hidden="true" />
          <span>QR Code Widget {brandName}</span>
        </span>
      }
      description="Unduh untuk dicetak pada kartu terima kasih / sisipan paket. 100% dibuat lokal di browser Anda."
      footer={
        <div className="flex w-full flex-wrap items-center justify-end gap-2">
          <Button variant="secondary" size="sm" onClick={onClose}>
            Tutup
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={!matrix}
            iconLeft={<Download className="h-3.5 w-3.5" aria-hidden="true" />}
            onClick={() => {
              if (matrix) downloadQrSvg(matrix, brandSlug)
            }}
          >
            Unduh SVG
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={!matrix || exportingPng}
            loading={exportingPng}
            iconLeft={!exportingPng ? <Download className="h-3.5 w-3.5" aria-hidden="true" /> : undefined}
            onClick={() => void handleDownloadPng()}
          >
            Unduh PNG (1024px)
          </Button>
        </div>
      }
    >
      <div className="flex flex-col items-center gap-4">
        {loading ? (
          <Skeleton className="h-56 w-56 rounded-2xl" />
        ) : error ? (
          <Alert variant="danger" compact>
            {error}
          </Alert>
        ) : matrix ? (
          <div className="rounded-2xl border border-border bg-white p-4 shadow-xs">
            <svg
              viewBox={`0 0 ${matrix.size} ${matrix.size}`}
              className="h-52 w-52"
              role="img"
              aria-label={`QR Code menuju ${publicUrl}`}
              shapeRendering="crispEdges"
            >
              <rect width="100%" height="100%" className="fill-white" />
              <g className="fill-black">
                {matrix.modules.map((row, y) =>
                  row.map((cell, x) =>
                    cell ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} /> : null
                  )
                )}
              </g>
            </svg>
          </div>
        ) : null}

        <div className="flex w-full items-center gap-2 rounded-xl border border-border bg-muted/40 px-3 py-2">
          <code className="min-w-0 flex-1 truncate font-mono text-xs text-foreground">
            {publicUrl}
          </code>
          <Button
            variant="outline"
            size="sm"
            iconLeft={
              copied ? (
                <Check className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )
            }
            onClick={() => void handleCopy()}
          >
            {copied ? 'Disalin' : 'Salin'}
          </Button>
        </div>

        <Alert variant="warning" compact title="Pengingat Invarian 28">
          Pasang QR/tautan hanya pada sisipan paket fisik, Bio IG/TikTok, Lynk.id, Desty Page, atau
          auto-reply WhatsApp CS — <strong>jangan</strong> di Chat Shopee maupun layar LIVE TikTok.
        </Alert>
      </div>
    </Modal>
  )
}
