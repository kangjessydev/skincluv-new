import { useState } from 'react'
import { ChevronDown, ChevronUp, Layers } from 'lucide-react'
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
      <th className="admin-pricing-col-lg">Fitur AI</th>
      {tiers.map((t) => (
        <th key={t.id} className="admin-matrix-tier-head">
          <span className="admin-matrix-tier-name">{t.name}</span>
          <span className="admin-matrix-tier-price cluv-tabular-nums">
            {t.price_idr === 0 ? 'Gratis' : formatIdrCurrency(t.price_idr)}
          </span>
        </th>
      ))}
    </tr>
  )

  const renderFeatureRow = (f: AdminFeature, isUniversalRow: boolean) => {
    const isGatekeeper = f.slug === 'face_validation'
    return (
      <tr key={f.id} className={isUniversalRow ? 'admin-matrix-universal-row' : undefined}>
        <td>
          <div className="admin-pricing-name">{f.name}</div>
          <code className="admin-pricing-slug">{f.slug}</code>
          {isUniversalRow && (
            <div className="cluv-mt-1">
              <span className="cluv-badge is-teal is-sm">
                Kuota Utama Aktif (Runtime Engine — Invarian 1)
              </span>
            </div>
          )}
        </td>

        {tiers.map((t) => {
          if (isGatekeeper) {
            return (
              <td key={t.id} className="admin-pricing-cell-center">
                <span className="cluv-badge is-neutral is-sm">0-Credit Gratis</span>
              </td>
            )
          }

          const q = quotaMap[`${t.id}_${f.id}`]
          const currentVal = q?.monthly_limit ?? 0
          const isUnlimited = currentVal === -1

          return (
            <td key={t.id} className="admin-pricing-cell-center">
              <div className="admin-pricing-quota-wrap">
                <InlineCommitInput
                  type="number"
                  min={-1}
                  step={1}
                  value={currentVal}
                  ariaLabel={`Kuota bulanan ${f.name} untuk paket ${t.name}`}
                  className="is-number is-w-quota"
                  onCommit={async (raw) => {
                    const val = Number.parseInt(raw, 10)
                    if (Number.isNaN(val)) return false
                    return onCommitQuotaLimit(t.id, f.id, val)
                  }}
                />
                {isUnlimited ? (
                  <span className="admin-matrix-unlimited-tag">Unlimited</span>
                ) : (
                  <span className="admin-pricing-unit">req</span>
                )}
              </div>
            </td>
          )
        })}
      </tr>
    )
  }

  return (
    <section className="cluv-card admin-pricing-card" aria-label="Matriks kuota bulanan AI">
      <div className="admin-pricing-card-header">
        <div className="cluv-card-icon-wrap is-teal" aria-hidden="true">
          <Layers size={18} />
        </div>
        <div>
          <h2 className="admin-pricing-card-title">
            Matriks Kuota Bulanan (Batas Panggilan AI / Bulan)
          </h2>
          <p className="admin-pricing-card-desc">
            Runtime subscriber aktif membaca kuota jangkar <strong>universal_ai</strong> (Invarian
            1). Ketik nilai lalu tekan Enter atau keluar kolom (blur) untuk menyimpan ke{' '}
            <code>quota_configs</code>.
          </p>
        </div>
      </div>

      <div className="admin-matrix-legend">
        <strong>Panduan Nilai Kuota:</strong>
        <span className="admin-matrix-unlimited-tag">-1 = Unlimited (Tanpa Batas Bulanan)</span>
        <span className="cluv-badge is-neutral is-sm">0 = Nonaktif / Pakai Saldo AI Credits</span>
        <span>&gt;= 1 = Batas panggilan bulanan per siklus</span>
      </div>

      <div className="admin-table-container">
        <table className="admin-table">
          <thead>{renderTierHeaders()}</thead>
          <tbody>
            {universalFeature ? (
              renderFeatureRow(universalFeature, true)
            ) : (
              <tr>
                <td colSpan={Math.max(2, tiers.length + 1)} className="admin-empty-cell">
                  Fitur jangkar <code>universal_ai</code> tidak ditemukan.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {legacyFeatures.length > 0 && (
        <div className="admin-matrix-legacy-wrap">
          <button
            type="button"
            aria-expanded={showLegacyRows}
            onClick={() => setShowLegacyRows((prev) => !prev)}
            className="cluv-btn is-outline is-sm admin-matrix-legacy-toggle"
          >
            {showLegacyRows ? (
              <ChevronUp size={14} aria-hidden="true" />
            ) : (
              <ChevronDown size={14} aria-hidden="true" />
            )}
            <span>
              Konfigurasi Per-Fitur Legacy ({legacyFeatures.length} fitur — Tidak Dipakai Runtime
              Universal AI)
            </span>
          </button>

          {showLegacyRows && (
            <>
              <p className="admin-matrix-legacy-note">
                Catatan Arsitektur (Invarian 1): Pemotongan kuota subscriber berbayar dilakukan secara
                terpusat pada <code>universal_ai</code>. Baris di bawah hanya disimpan untuk arsip
                dan kompatibilitas skema historis.
              </p>
              <div className="admin-table-container">
                <table className="admin-table">
                  <thead>{renderTierHeaders()}</thead>
                  <tbody>{legacyFeatures.map((f) => renderFeatureRow(f, false))}</tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  )
}
