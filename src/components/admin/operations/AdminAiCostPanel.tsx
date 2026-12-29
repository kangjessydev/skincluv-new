import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Activity, CreditCard, RefreshCw, TrendingUp, Wallet } from 'lucide-react'
import { Alert, Badge, Button, Card, DataTable, Skeleton, type DataTableColumn } from '@/components/ui'
import { DailyCircuitBreakerCard } from '@/components/admin/dashboard/DailyCircuitBreakerCard'
import { formatIdrCurrency } from '@/utils/ledgerFormatters'
import {
  buildAiCostPeriodRange,
  FALLBACK_USD_TO_IDR,
  fetchLeanAiCostSummary,
  formatUsd,
  type AiCostPeriodPreset,
  type LeanAiCostSummary,
  type LeanDailyCostRow,
  type LeanFeatureCostRow,
} from './aiCostService'

const PERIOD_OPTIONS: ReadonlyArray<{ value: AiCostPeriodPreset; label: string }> = [
  { value: '7D', label: '7 Hari' },
  { value: 'MTD', label: 'Bulan Ini' },
  { value: '30D', label: '30 Hari' },
]

const featureColumns: readonly DataTableColumn<LeanFeatureCostRow>[] = [
  {
    key: 'feature',
    header: 'Fitur Sintesis',
    render: (row) => (
      <div>
        <div className="font-semibold text-foreground">{row.label}</div>
        {row.note && <div className="text-xs text-muted-foreground">{row.note}</div>}
      </div>
    ),
  },
  {
    key: 'calls',
    header: 'Panggilan AI',
    align: 'right',
    numeric: true,
    render: (row) => row.calls.toLocaleString('id-ID'),
  },
  {
    key: 'tokens',
    header: 'Total Token',
    align: 'right',
    numeric: true,
    className: 'text-muted-foreground',
    render: (row) => row.totalTokens.toLocaleString('id-ID'),
  },
  {
    key: 'cost',
    header: 'Biaya Aktual',
    align: 'right',
    numeric: true,
    className: 'whitespace-nowrap',
    render: (row) => (
      <div>
        <div className="font-semibold text-foreground">{formatIdrCurrency(row.costIdr)}</div>
        <div className="text-[11px] text-muted-foreground">{formatUsd(row.costUsd, 4)}</div>
      </div>
    ),
  },
]

const dailyColumns: readonly DataTableColumn<LeanDailyCostRow>[] = [
  {
    key: 'date',
    header: 'Tanggal (WIB)',
    className: 'font-mono text-xs whitespace-nowrap',
    render: (row) => row.date,
  },
  {
    key: 'revenue',
    header: 'Omzet Bersih',
    align: 'right',
    numeric: true,
    className: 'font-semibold text-foreground whitespace-nowrap',
    render: (row) => formatIdrCurrency(row.revenueIdr),
  },
  {
    key: 'calls',
    header: 'Panggilan AI',
    align: 'right',
    numeric: true,
    render: (row) => row.calls.toLocaleString('id-ID'),
  },
  {
    key: 'cost',
    header: 'Biaya AI',
    align: 'right',
    numeric: true,
    className: 'whitespace-nowrap',
    render: (row) => (
      <span>
        {formatIdrCurrency(row.costIdr)}{' '}
        <span className="text-xs text-muted-foreground">({formatUsd(row.costUsd, 4)})</span>
      </span>
    ),
  },
]

export function AdminAiCostPanel() {
  const [preset, setPreset] = useState<AiCostPeriodPreset>('MTD')
  const [summary, setSummary] = useState<LeanAiCostSummary | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [refreshToken, setRefreshToken] = useState(0)
  const reqSeqRef = useRef(0)

  const range = useMemo(() => buildAiCostPeriodRange(preset), [preset])

  const loadData = useCallback(async () => {
    const seq = ++reqSeqRef.current
    setIsLoading(true)
    setErrorMsg(null)
    try {
      const data = await fetchLeanAiCostSummary(range)
      if (seq !== reqSeqRef.current) return
      setSummary(data)
    } catch (err) {
      if (seq !== reqSeqRef.current) return
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memuat ringkasan biaya AI.')
    } finally {
      if (seq === reqSeqRef.current) setIsLoading(false)
    }
  }, [range])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const handleRefresh = () => {
    setRefreshToken((prev) => prev + 1)
    void loadData()
  }

  const activeDailyRows = useMemo(() => {
    const rows = summary?.dailySeries ?? []
    const nonZero = rows.filter((r) => r.revenueIdr > 0 || r.calls > 0 || r.costUsd > 0)
    return (nonZero.length > 0 ? nonZero : rows).slice(0, 14)
  }, [summary])

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-foreground">Biaya AI &amp; Batas Harian</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Pantau circuit breaker harian WIB ($0.15 / 500 req) dan perbandingan omzet bersih vs
            biaya inferensi AI aktual.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-border bg-card p-1">
            {PERIOD_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setPreset(opt.value)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  preset === opt.value
                    ? 'bg-brand-soft text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <Button
            variant="outline"
            size="sm"
            loading={isLoading}
            onClick={handleRefresh}
            iconLeft={!isLoading ? <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> : undefined}
          >
            Segarkan
          </Button>
        </div>
      </div>

      <DailyCircuitBreakerCard refreshToken={refreshToken} />

      {errorMsg && <Alert variant="danger" compact>{errorMsg}</Alert>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card size="sm" className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
            <span>Omzet Bersih ({range.label})</span>
            <CreditCard className="h-4 w-4 text-gold" aria-hidden="true" />
          </div>
          {isLoading ? (
            <Skeleton className="h-8 w-28" />
          ) : (
            <div className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
              {formatIdrCurrency(summary?.revenueIdr ?? 0)}
            </div>
          )}
          <div className="text-xs text-muted-foreground tabular-nums">
            {(summary?.paidInvoicesCount ?? 0).toLocaleString('id-ID')} tagihan lunas (tanpa Partner
            gratis)
          </div>
        </Card>

        <Card size="sm" className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
            <span>Biaya AI Aktual</span>
            <TrendingUp className="h-4 w-4 text-purple" aria-hidden="true" />
          </div>
          {isLoading ? (
            <Skeleton className="h-8 w-28" />
          ) : (
            <div className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
              {formatIdrCurrency(summary?.costIdr ?? 0)}
            </div>
          )}
          <div className="text-xs text-muted-foreground tabular-nums">
            {formatUsd(summary?.costUsd ?? 0, 4)} ·{' '}
            {summary && !summary.isFallbackRate
              ? `kurs Rp ${summary.wacRateIdr.toLocaleString('id-ID')}/USD`
              : `Estimasi kurs Rp ${FALLBACK_USD_TO_IDR.toLocaleString('id-ID')}/USD`}
          </div>
        </Card>

        <Card size="sm" className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
            <span>Selisih Omzet − AI</span>
            <Wallet className="h-4 w-4 text-primary" aria-hidden="true" />
          </div>
          {isLoading ? (
            <Skeleton className="h-8 w-28" />
          ) : (
            <div className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
              {formatIdrCurrency(summary?.netAfterAiIdr ?? 0)}
            </div>
          )}
          <div className="text-xs text-muted-foreground">Omzet PAID dikurangi konsumsi AI</div>
        </Card>

        <Card size="sm" className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
            <span>Total Panggilan AI</span>
            <Activity className="h-4 w-4 text-info" aria-hidden="true" />
          </div>
          {isLoading ? (
            <Skeleton className="h-8 w-24" />
          ) : (
            <div className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
              {(summary?.totalCalls ?? 0).toLocaleString('id-ID')}
            </div>
          )}
          <div className="text-xs text-muted-foreground tabular-nums">
            {(summary?.totalTokens ?? 0).toLocaleString('id-ID')} token terpakai
          </div>
        </Card>
      </div>

      <Card size="none" className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-3.5">
          <h3 className="text-sm font-bold text-foreground">Rincian Pemakaian per Fitur</h3>
          <Badge size="sm" variant="teal">
            gemini-3.5-flash-lite
          </Badge>
        </div>
        <div className="p-4">
          <DataTable
            caption="Rincian biaya AI per fitur aktif"
            columns={featureColumns}
            data={summary?.featureRows ?? []}
            rowKey={(r) => r.slug}
            loading={isLoading}
            emptyState="Belum ada panggilan AI tercatat pada periode ini."
          />
        </div>
      </Card>

      <Card size="none" className="overflow-hidden">
        <div className="border-b border-border px-5 py-3.5">
          <h3 className="text-sm font-bold text-foreground">
            Ringkasan Harian (Omzet Bersih vs Biaya AI)
          </h3>
        </div>
        <div className="p-4">
          <DataTable
            caption="Ringkasan omzet dan biaya AI harian"
            columns={dailyColumns}
            data={activeDailyRows}
            rowKey={(r) => r.date}
            loading={isLoading}
            emptyState="Belum ada aktivitas transaksi atau AI pada periode ini."
          />
        </div>
      </Card>
    </div>
  )
}
