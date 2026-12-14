import { CheckCircle2, Cpu } from 'lucide-react'
import { formatIdrCurrency } from '@/utils/ledgerFormatters'
import { computeFeatureProfitability } from './financialCalculations'
import type { FeatureBreakdownItem } from './types'

interface FeatureEconomicsTableProps {
  features: FeatureBreakdownItem[]
  wacRate: number
  periodLabel: string
}

export function FeatureEconomicsTable({
  features,
  wacRate,
  periodLabel,
}: FeatureEconomicsTableProps) {
  return (
    <section className="fin-section-card" aria-label="Ekonomi fitur AI">
      <div className="fin-section-head">
        <div>
          <h2 className="fin-section-title">
            <Cpu size={18} className="cluv-text-teal" aria-hidden="true" />
            <span>Ekonomi Fitur AI (Cost per Feature) &bull; {periodLabel}</span>
          </h2>
          <p className="fin-section-desc">
            Modal token riil per eksekusi fitur pada periode aktif (valuasi kurs WAC:{' '}
            {formatIdrCurrency(Math.round(wacRate))}/USD).
          </p>
        </div>
      </div>

      <div className="admin-table-card-body">
        <div className="admin-table-container">
          <table className="admin-table">
            <thead>
              <tr>
                <th>NAMA FITUR</th>
                <th>SLUG</th>
                <th>TOTAL CALL</th>
                <th>RATA-RATA &amp; RENTANG TOKEN</th>
                <th>BIAYA RIIL / CALL</th>
                <th>TARIF AI CREDITS</th>
                <th>STATUS UNIT</th>
              </tr>
            </thead>
            <tbody>
              {features.length === 0 ? (
                <tr>
                  <td colSpan={7} className="admin-empty-cell">
                    Belum ada data eksekusi AI yang tercatat pada periode ini.
                  </td>
                </tr>
              ) : (
                features.map((f) => {
                  const metrics = computeFeatureProfitability(f, wacRate)
                  return (
                    <tr key={f.feature_id || f.slug}>
                      <td>
                        <strong>{f.name}</strong>
                      </td>
                      <td>
                        <span className="admin-mono">{f.slug}</span>
                      </td>
                      <td className="cluv-tabular-nums">
                        <strong>{f.calls.toLocaleString('id-ID')}</strong> kali
                      </td>
                      <td className="cluv-tabular-nums">
                        <div>
                          <strong>{metrics.avgTokens.toLocaleString('id-ID')}</strong> tokens
                        </div>
                        {f.calls > 0 && (
                          <div className="admin-td-muted">
                            Rentang: {f.min_tokens.toLocaleString('id-ID')}–
                            {f.max_tokens.toLocaleString('id-ID')} (In: ~
                            {metrics.avgInput.toLocaleString('id-ID')} / Out: ~
                            {metrics.avgOutput.toLocaleString('id-ID')})
                          </div>
                        )}
                      </td>
                      <td className="cluv-tabular-nums">
                        <strong>Rp {metrics.avgCostIdr}</strong>
                      </td>
                      <td>
                        <span className="fin-credit-tag cluv-tabular-nums">
                          {f.credit_cost} AI Credits
                        </span>
                      </td>
                      <td>
                        <span className={`fin-profit-badge cluv-tabular-nums is-${metrics.statusTone}`}>
                          <CheckCircle2 size={12} aria-hidden="true" />
                          {metrics.statusLabel}
                        </span>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
