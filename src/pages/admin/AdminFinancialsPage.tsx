import { useEffect, useState } from 'react'
import { RefreshCw, TrendingUp } from 'lucide-react'
import { Alert } from '@/components/ui'
import { useSubscriptionTiers } from '@/hooks/useSubscriptionTiers'
import { useAdminFinancials } from '@/hooks/useAdminFinancials'
import type {
  DepositFormState,
  ProviderDepositRecord,
  VendorFormState,
} from '@/components/admin/financials/types'
import { FinancialPeriodBar } from '@/components/admin/financials/FinancialPeriodBar'
import { FinancialKpiGrid } from '@/components/admin/financials/FinancialKpiGrid'
import { DualTrackAccountingCard } from '@/components/admin/financials/DualTrackAccountingCard'
import { FinancialTrendChart } from '@/components/admin/financials/FinancialTrendChart'
import { ProviderRunwaySection } from '@/components/admin/financials/ProviderRunwaySection'
import { DepositHistoryTable } from '@/components/admin/financials/DepositHistoryTable'
import { FeatureEconomicsTable } from '@/components/admin/financials/FeatureEconomicsTable'
import { PromoFloorSimulator } from '@/components/admin/financials/PromoFloorSimulator'
import { DepositFormModal } from '@/components/admin/financials/DepositFormModal'
import { VendorRegisterModal } from '@/components/admin/financials/VendorRegisterModal'
import { DeleteDepositModal } from '@/components/admin/financials/DeleteDepositModal'
import '@/styles/admin-financials.css'

export type { FinancialPeriod } from '@/components/admin/financials/types'

export default function AdminFinancialsPage() {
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

  const [showDepositModal, setShowDepositModal] = useState(false)
  const [editingDeposit, setEditingDeposit] = useState<ProviderDepositRecord | null>(null)
  const [isSavingDeposit, setIsSavingDeposit] = useState(false)

  const [showVendorModal, setShowVendorModal] = useState(false)
  const [isSavingVendor, setIsSavingVendor] = useState(false)

  const [depositToDelete, setDepositToDelete] = useState<ProviderDepositRecord | null>(null)
  const [isDeletingDeposit, setIsDeletingDeposit] = useState(false)

  useEffect(() => {
    if (!depositToDelete && !showVendorModal && !showDepositModal) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (depositToDelete) {
        if (!isDeletingDeposit) setDepositToDelete(null)
      } else if (showVendorModal) {
        if (!isSavingVendor) setShowVendorModal(false)
      } else if (showDepositModal) {
        if (!isSavingDeposit) {
          setShowDepositModal(false)
          setEditingDeposit(null)
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [
    depositToDelete,
    isDeletingDeposit,
    showVendorModal,
    isSavingVendor,
    showDepositModal,
    isSavingDeposit,
  ])

  const openCreateDeposit = () => {
    setEditingDeposit(null)
    setShowDepositModal(true)
  }

  const openEditDeposit = (deposit: ProviderDepositRecord) => {
    setEditingDeposit(deposit)
    setShowDepositModal(true)
  }

  const closeDepositModal = () => {
    setShowDepositModal(false)
    setEditingDeposit(null)
  }

  const submitDeposit = async (editingId: string | null, form: DepositFormState) => {
    setIsSavingDeposit(true)
    const res = await handleSaveDeposit(editingId, form)
    setIsSavingDeposit(false)
    if (res.ok) closeDepositModal()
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
    <div className="admin-page-container admin-financials-page">
      <div className="admin-page-header">
        <div className="admin-page-header-title">
          <div className="cluv-flex cluv-items-center cluv-gap-2 cluv-mb-1">
            <span className="cluv-badge is-sm is-teal">
              <TrendingUp size={12} aria-hidden="true" /> Analitik Bisnis
            </span>
            <span className="cluv-badge is-sm is-purple">Unit Economics</span>
          </div>
          <h1 className="cluv-title-section cluv-m-0">
            AI Unit Economics &amp; Multi-Provider Accounting
          </h1>
          <p className="cluv-subtitle cluv-mt-1">
            Bandingkan penjualan Paket Akses dengan biaya token API riil, lacak deposit kas ke
            Google Gemini/Groq/DeepSeek/Tavily, serta pantau runway.
          </p>
        </div>

        <div className="admin-page-header-actions">
          <button
            type="button"
            className="cluv-btn is-outline is-sm"
            onClick={() => void loadAll()}
            disabled={isLoading}
            title="Segarkan Data Finansial"
          >
            <RefreshCw size={15} className={isLoading ? 'cluv-animate-spin' : ''} aria-hidden="true" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {errorMessage && (
        <div className="cluv-mb-4">
          <Alert variant="danger" title="Gagal Memuat Ringkasan Finansial">
            {errorMessage}
          </Alert>
        </div>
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
        onClose={() => setShowVendorModal(false)}
        onSubmit={submitVendor}
      />

      <DeleteDepositModal
        deposit={depositToDelete}
        isDeleting={isDeletingDeposit}
        onClose={() => setDepositToDelete(null)}
        onConfirm={confirmDelete}
      />

      {feedback && (
        <div className="fin-toast-wrap" role="status" aria-live="polite">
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
