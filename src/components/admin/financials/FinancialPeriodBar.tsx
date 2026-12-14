import { useId } from 'react'
import { Calendar } from 'lucide-react'
import { Alert } from '@/components/ui'
import { formatIdrCurrency } from '@/utils/ledgerFormatters'
import type { FinancialPeriod, PeriodRange } from './types'

interface FinancialPeriodBarProps {
  period: FinancialPeriod
  onPeriodChange: (next: FinancialPeriod) => void
  customStartDate: string
  customEndDate: string
  onCustomStartChange: (val: string) => void
  onCustomEndChange: (val: string) => void
  periodRange: PeriodRange
  wacRateIdr: number
  wacRateSource: 'deposits' | 'fallback_default'
}

const PERIOD_TABS: ReadonlyArray<{ value: FinancialPeriod; label: string }> = [
  { value: 'MTD', label: 'Bulan Ini (MTD)' },
  { value: 'LAST_MONTH', label: 'Bulan Kemarin' },
  { value: 'LAST_30_DAYS', label: '30 Hari Terakhir' },
  { value: 'ALL_TIME', label: 'Sepanjang Waktu' },
  { value: 'CUSTOM', label: 'Kustom Tanggal' },
]

export function FinancialPeriodBar({
  period,
  onPeriodChange,
  customStartDate,
  customEndDate,
  onCustomStartChange,
  onCustomEndChange,
  periodRange,
  wacRateIdr,
  wacRateSource,
}: FinancialPeriodBarProps) {
  const startId = useId()
  const endId = useId()

  return (
    <section className="fin-period-bar" aria-label="Filter periode analisis finansial">
      <div className="fin-period-top">
        <div className="fin-period-left">
          <div className="fin-period-title">
            <Calendar size={16} className="cluv-text-teal" aria-hidden="true" />
            <span>Periode Analisis:</span>
          </div>
          <div className="fin-period-tabs" role="group" aria-label="Pilih rentang periode">
            {PERIOD_TABS.map((tab) => (
              <button
                key={tab.value}
                type="button"
                aria-pressed={period === tab.value}
                className={`fin-period-tab ${period === tab.value ? 'is-active' : ''}`}
                onClick={() => onPeriodChange(tab.value)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="fin-period-meta">
          <span className="fin-period-label">{periodRange.label}</span>
          {periodRange.comparisonLabel && (
            <span className="fin-period-comp">Pembanding: {periodRange.comparisonLabel}</span>
          )}
          <span
            className={`fin-wac-pill cluv-tabular-nums ${
              wacRateSource === 'deposits' ? 'is-deposit' : 'is-fallback'
            }`}
          >
            {wacRateSource === 'deposits'
              ? `Kurs WAC Deposit: ${formatIdrCurrency(Math.round(wacRateIdr))}/USD`
              : `Kurs Acuan Standar: ${formatIdrCurrency(Math.round(wacRateIdr))}/USD`}
          </span>
        </div>
      </div>

      {period === 'CUSTOM' && (
        <div className="fin-custom-dates">
          <div className="fin-date-field">
            <label htmlFor={startId}>Dari (WIB):</label>
            <input
              id={startId}
              type="date"
              className="fin-date-input"
              value={customStartDate}
              onChange={(e) => onCustomStartChange(e.target.value)}
            />
          </div>
          <div className="fin-date-field">
            <label htmlFor={endId}>Sampai (WIB):</label>
            <input
              id={endId}
              type="date"
              className="fin-date-input"
              value={customEndDate}
              onChange={(e) => onCustomEndChange(e.target.value)}
            />
          </div>
        </div>
      )}

      {!periodRange.isValidCustomRange && (
        <Alert variant="warning" compact title="Rentang Tanggal Tidak Valid">
          Tanggal mulai harus lebih awal atau sama dengan tanggal akhir dalam format YYYY-MM-DD.
        </Alert>
      )}
    </section>
  )
}
