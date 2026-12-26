import { useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { Alert, Button } from '@/components/ui'
import { useSubscriptionTiers } from '@/hooks/useSubscriptionTiers'
import { useAdminFinancials } from '@/hooks/useAdminFinancials'
import { DailyCircuitBreakerCard } from '@/components/admin/dashboard/DailyCircuitBreakerCard'
import type { DepositFormState, ProviderDepositRecord, VendorFormState } from './types'
import { FinancialPeriodBar } from './FinancialPeriodBar'
import { FinancialKpiGrid } from './FinancialKpiGrid'
import { DualTrackAccountingCard } from './DualTrackAccountingCard'
import { FinancialTrendChart } from './FinancialTrendChart'
import { ProviderRunwaySection } from './ProviderRunwaySection'
import { DepositHistoryTable } from './DepositHistoryTable'
import { FeatureEconomicsTable } from './FeatureEconomicsTable'
import { PromoFloorSimulator } from './PromoFloorSimulator'
import { DepositFormModal } from './DepositFormModal'
import { VendorRegisterModal } from './VendorRegisterModal'
import { DeleteDepositModal } from './DeleteDepositModal'

export function AdminFinancialsPanel() {
  const {
    period,
    setPeriod,
    customStartDate,
    setCustomStartDate,
    customEndDate,
    setCustomEndDate,
    periodRange,
    summary,
    financials,
    providerAnalytics,
    providers,
    deposits,
    totalDepositsCount,
    hasMoreDeposits,
    depositFilter,
    changeDepositFilter,
    isLoading,
    isDepositsLoading,
    errorMessage,
    feedback,
    setFeedback,
    loadAll,
    loadMoreDeposits,
    handleSaveDeposit,
    handleDeleteDeposit,
    handleRegisterVendor,
  } = useAdminFinancials()

  const { tiers, loading: tiersLoading } = useSubscriptionTiers({ paidOnly: true })

  const [breakerTick, setBreakerTick] = useState(0)
  const [showDepositModal, setShowDepositModal] = useState(false)
  const [editingDeposit, setEditingDeposit] = useState<ProviderDepositRecord | null>(null)
  const [isSavingDeposit, setIsSavingDeposit] = useState(false)

  const [showVendorModal, setShowVendorModal] = useState(false)
  const [isSavingVendor, setIsSavingVendor] = useState(false)

  const [depositToDelete, setDepositToDelete] = useState<ProviderDepositRecord | null>(null)
  const [isDeletingDeposit, setIsDeletingDeposit] = useState(false)

  const openCreateDeposit = () => {
    setEditingDeposit(null)
    setShowDepositModal(true)
  }

  const openEditDeposit = (deposit: ProviderDepositRecord) => {
    setEditingDeposit(deposit)
    setShowDepositModal(true)
  }

  const closeDepositModal = () => {
    if (isSavingDeposit) return
    setShowDepositModal(false)
    setEditingDeposit(null)
  }

  const submitDeposit = async (editingId: string | null, form: DepositFormState) => {
    setIsSavingDeposit(true)
    const res = await handleSaveDeposit(editingId, form)
    setIsSavingDeposit(false)
    if (res.ok) {
      setShowDepositModal(false)
      setEditingDeposit(null)
    }
    return res
  }

  const submitVendor = async (form: VendorFormState) => {
    setIsSavingVendor(true)
    const res = await handleRegisterVendor(form)
    setIsSavingVendor(false)
    if (res.ok) setShowVendorModal(false)
    return res
  }

  const confirmDelete = async () => {
    if (!depositToDelete) return
    setIsDeletingDeposit(true)
    const res = await handleDeleteDeposit(depositToDelete.id)
    setIsDeletingDeposit(false)
    if (res.ok) setDepositToDelete(null)
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-foreground">Biaya &amp; Saldo AI</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Bandingkan pendapatan Paket Akses dengan pemakaian token API riil serta pantau saldo
            deposit tiap vendor AI.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setBreakerTick((t) => t + 1)
            void loadAll()
          }}
          loading={isLoading}
          iconLeft={!isLoading ? <RefreshCw size={15} aria-hidden="true" /> : undefined}
        >
          Segarkan
        </Button>
      </div>

      <DailyCircuitBreakerCard refreshToken={breakerTick} />

      {errorMessage && (
        <Alert variant="danger" title="Gagal Memuat Biaya & Saldo AI">
          {errorMessage}
        </Alert>
      )}

      <FinancialPeriodBar
        period={period}
        onPeriodChange={setPeriod}
        customStartDate={customStartDate}
        customEndDate={customEndDate}
        onCustomStartChange={setCustomStartDate}
        onCustomEndChange={setCustomEndDate}
        periodRange={periodRange}
        wacRateIdr={summary.wac_rate_idr}
        wacRateSource={summary.wac_rate_source}
      />

      <FinancialKpiGrid financials={financials} />

      <DualTrackAccountingCard financials={financials} providerAnalytics={providerAnalytics} />

      <FinancialTrendChart dailySeries={summary.daily_series} wacRate={financials.wacRate} />

      <ProviderRunwaySection
        analytics={providerAnalytics}
        totalDepositsCount={totalDepositsCount}
        wacRate={financials.wacRate}
        onOpenVendorModal={() => setShowVendorModal(true)}
        onOpenCreateDeposit={openCreateDeposit}
      />

      <DepositHistoryTable
        deposits={deposits}
        totalDepositsCount={totalDepositsCount}
        hasMoreDeposits={hasMoreDeposits}
        isDepositsLoading={isDepositsLoading}
        providers={providers}
        depositFilter={depositFilter}
        onFilterChange={changeDepositFilter}
        onLoadMore={loadMoreDeposits}
        onEdit={openEditDeposit}
        onRequestDelete={setDepositToDelete}
      />

      <FeatureEconomicsTable
        features={summary.feature_breakdown}
        wacRate={financials.wacRate}
        periodLabel={periodRange.label}
      />

      <PromoFloorSimulator
        tiers={tiers}
        tiersLoading={tiersLoading}
        totalCostIdr={financials.totalCostIdr}
        paidInvoicesCount={financials.paidInvoicesCount}
      />

      <DepositFormModal
        isOpen={showDepositModal}
        editingDeposit={editingDeposit}
        providers={providers}
        wacRate={financials.wacRate}
        isSaving={isSavingDeposit}
        onClose={closeDepositModal}
        onSubmit={submitDeposit}
      />

      <VendorRegisterModal
        isOpen={showVendorModal}
        isSaving={isSavingVendor}
        onClose={() => {
          if (!isSavingVendor) setShowVendorModal(false)
        }}
        onSubmit={submitVendor}
      />

      <DeleteDepositModal
        deposit={depositToDelete}
        isDeleting={isDeletingDeposit}
        onClose={() => {
          if (!isDeletingDeposit) setDepositToDelete(null)
        }}
        onConfirm={() => void confirmDelete()}
      />

      {feedback && (
        <div
          className="fixed right-4 bottom-4 z-50 max-w-sm shadow-lg"
          role="status"
          aria-live="polite"
        >
          <Alert
            variant={feedback.type === 'success' ? 'success' : 'danger'}
            compact
            onClose={() => setFeedback(null)}
          >
            {feedback.message}
          </Alert>
        </div>
      )}
    </div>
  )
}
