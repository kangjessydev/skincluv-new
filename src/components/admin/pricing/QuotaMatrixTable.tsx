import { useState } from 'react'
import { ChevronDown, ChevronUp, Layers } from 'lucide-react'
import { Badge, Button, Card } from '@/components/ui'
import { formatIdrCurrency } from '@/utils/ledgerFormatters'
import { InlineCommitInput } from './InlineCommitInput'
import type { AdminFeature, AdminTier, QuotaConfigRecord } from './types'

interface QuotaMatrixTableProps {
  tiers: AdminTier[]
  features: AdminFeature[]
  quotaMap: Record<string, QuotaConfigRecord>
  onCommitQuotaLimit: (tierId: string, featureId: string, newLimit: number) => Promise<boolean>
}

export function QuotaMatrixTable({
  tiers,
  features,
  quotaMap,
  onCommitQuotaLimit,
}: QuotaMatrixTableProps) {
  const [showLegacyRows, setShowLegacyRows] = useState(false)

  const universalFeature = features.find((f) => f.slug === 'universal_ai') || null
  const legacyFeatures = features.filter((f) => f.slug !== 'universal_ai')

  const renderTierHeaders = () => (
    <tr>
      <th className="min-w-[220px] px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-muted-foreground whitespace-nowrap">
        Fitur AI
      </th>
      {tiers.map((t) => (
        <th
          key={t.id}
          className="px-4 py-3 text-center text-xs font-bold text-foreground whitespace-nowrap"
        >
          <span className="block">{t.name}</span>
          <span className="mt-0.5 block text-[11px] font-medium text-muted-foreground tabular-nums">
            {t.price_idr === 0 ? 'Gratis' : formatIdrCurrency(t.price_idr)}
          </span>
        </th>
      ))}
    </tr>
  )

  const renderFeatureRow = (f: AdminFeature, isUniversalRow: boolean) => {
    const isGatekeeper = f.slug === 'face_validation'
    return (
      <tr
        key={f.id}
        className={isUniversalRow ? 'border-t border-border bg-brand-soft/30' : 'border-t border-border'}
      >
        <td className="px-4 py-3">
          <div className="text-sm font-semibold text-foreground">{f.name}</div>
          <code className="mt-0.5 inline-block rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
            {f.slug}
          </code>
          {isUniversalRow && (
            <div className="mt-1.5">
              <Badge variant="teal" size="sm">
                Kuota Utama Aktif (Sumber Hitungan Bulanan)
              </Badge>
            </div>
          )}
        </td>

        {tiers.map((t) => {
          if (isGatekeeper) {
            return (
              <td key={t.id} className="px-4 py-3 text-center">
                <Badge variant="neutral" size="sm">
                  0-Credit Gratis
                </Badge>
              </td>
            )
          }

          const q = quotaMap[`${t.id}_${f.id}`]
          const currentVal = q?.monthly_limit ?? 0
          const isUnlimited = currentVal === -1

          return (
            <td key={t.id} className="px-4 py-3 text-center">
              <div className="inline-flex items-center justify-center gap-1.5">
                <InlineCommitInput
                  type="number"
                  min={-1}
                  step={1}
                  value={currentVal}
                  ariaLabel={`Kuota bulanan ${f.name} untuk paket ${t.name}`}
                  className="w-20 font-bold"
                  onCommit={async (raw) => {
                    const val = Number.parseInt(raw, 10)
                    if (Number.isNaN(val)) return false
                    return onCommitQuotaLimit(t.id, f.id, val)
                  }}
                />
                {isUnlimited ? (
                  <Badge variant="teal" size="sm">
                    Unlimited
                  </Badge>
                ) : (
                  <span className="text-xs text-muted-foreground">req</span>
                )}
              </div>
            </td>
          )
        })}
      </tr>
    )
  }

  return (
    <Card size="none" className="overflow-hidden" aria-label="Matriks kuota bulanan AI">
      <div className="flex items-start gap-3 border-b border-border p-5">
        <span
          aria-hidden="true"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-brand-line/70 bg-brand-soft text-brand-foreground"
        >
          <Layers className="h-[18px] w-[18px]" />
        </span>
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-foreground sm:text-base">
            Matriks Kuota Bulanan (Batas Panggilan AI / Bulan)
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Kuota langganan aktif dihitung terpusat lewat{' '}
            <strong className="text-foreground">universal_ai</strong>. Ketik nilai lalu tekan Enter
            atau keluar kolom untuk menyimpan.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-border bg-muted/35 px-5 py-2.5 text-xs text-muted-foreground">
        <strong className="text-foreground">Panduan Nilai Kuota:</strong>
        <Badge variant="teal" size="sm">
          -1 = Unlimited (Tanpa Batas Bulanan)
        </Badge>
        <Badge variant="neutral" size="sm">
          0 = Nonaktif / Pakai Saldo AI Credits
        </Badge>
        <span>&gt;= 1 = Batas panggilan bulanan per siklus</span>
      </div>

      <div className="w-full overflow-x-auto">
        <table className="w-full border-collapse">
          <thead className="bg-muted/55">{renderTierHeaders()}</thead>
          <tbody>
            {universalFeature ? (
              renderFeatureRow(universalFeature, true)
            ) : (
              <tr className="border-t border-border">
                <td
                  colSpan={Math.max(2, tiers.length + 1)}
                  className="px-4 py-8 text-center text-sm text-muted-foreground"
                >
                  Fitur jangkar <code>universal_ai</code> tidak ditemukan.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {legacyFeatures.length > 0 && (
        <div className="border-t border-border p-4 space-y-3">
          <Button
            variant="outline"
            size="sm"
            aria-expanded={showLegacyRows}
            onClick={() => setShowLegacyRows((prev) => !prev)}
            iconLeft={
              showLegacyRows ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )
            }
          >
            Konfigurasi Per-Fitur Legacy ({legacyFeatures.length} fitur — Tidak Dipakai Runtime
            Universal AI)
          </Button>

          {showLegacyRows && (
            <div className="space-y-3">
              <p className="text-xs leading-relaxed text-muted-foreground">
                Catatan Sistem: Pemotongan kuota langganan dilakukan terpusat melalui{' '}
                <code className="rounded bg-muted px-1 py-0.5 font-mono text-[11px]">
                  universal_ai
                </code>
                . Baris di bawah hanya disimpan untuk arsip dan kompatibilitas riwayat.
              </p>
              <div className="w-full overflow-x-auto rounded-xl border border-border">
                <table className="w-full border-collapse">
                  <thead className="bg-muted/55">{renderTierHeaders()}</thead>
                  <tbody>{legacyFeatures.map((f) => renderFeatureRow(f, false))}</tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </Card>
  )
}
