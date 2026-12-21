import { useId } from 'react'
import { Calendar } from 'lucide-react'
import { Alert, Badge, Card, Input } from '@/components/ui'
import { cn } from '@/lib/utils'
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
    <Card size="sm" className="space-y-3" aria-label="Filter periode analisis finansial">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
            <Calendar className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>Periode Analisis:</span>
          </div>
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Pilih rentang periode"
          >
            {PERIOD_TABS.map((tab) => {
              const active = period === tab.value
              return (
                <button
                  key={tab.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onPeriodChange(tab.value)}
                  className={cn(
                    'inline-flex h-8 shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg border px-2.5 text-xs font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    active
                      ? 'border-brand-line bg-brand-soft text-brand-foreground'
                      : 'border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-foreground">{periodRange.label}</span>
          {periodRange.comparisonLabel && (
            <span className="text-muted-foreground">
              Pembanding: {periodRange.comparisonLabel}
            </span>
          )}
          <Badge
            size="sm"
            variant={wacRateSource === 'deposits' ? 'teal' : 'gold'}
            className="tabular-nums"
          >
            {wacRateSource === 'deposits'
              ? `Kurs WAC Deposit: ${formatIdrCurrency(Math.round(wacRateIdr))}/USD`
              : `Kurs Acuan Standar: ${formatIdrCurrency(Math.round(wacRateIdr))}/USD`}
          </Badge>
        </div>
      </div>

      {period === 'CUSTOM' && (
        <div className="flex flex-wrap items-center gap-3 border-t border-border pt-3">
          <div className="flex items-center gap-2">
            <label htmlFor={startId} className="text-xs font-semibold text-muted-foreground">
              Dari (WIB):
            </label>
            <Input
              id={startId}
              type="date"
              value={customStartDate}
              onChange={(e) => onCustomStartChange(e.target.value)}
              className="h-9 w-auto text-xs"
            />
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor={endId} className="text-xs font-semibold text-muted-foreground">
              Sampai (WIB):
            </label>
            <Input
              id={endId}
              type="date"
              value={customEndDate}
              onChange={(e) => onCustomEndChange(e.target.value)}
              className="h-9 w-auto text-xs"
            />
          </div>
        </div>
      )}

      {!periodRange.isValidCustomRange && (
        <Alert variant="warning" compact title="Rentang Tanggal Tidak Valid">
          Tanggal mulai harus lebih awal atau sama dengan tanggal akhir dalam format YYYY-MM-DD.
        </Alert>
      )}
    </Card>
  )
}
