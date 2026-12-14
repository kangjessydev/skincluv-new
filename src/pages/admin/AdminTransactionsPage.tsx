import { useCallback, useEffect, useState } from 'react'
import { CreditCard, Plus, RefreshCw } from 'lucide-react'
import { Alert } from '@/components/ui'
import { useSubscriptionTiers } from '@/hooks/useSubscriptionTiers'
import { INVOICES_PAGE_SIZE, useAdminTransactions } from '@/hooks/useAdminTransactions'
import type { ActionNotice, AdminInvoiceRecord } from '@/components/admin/transactions/types'
import { AdminTransactionsKpiGrid } from '@/components/admin/transactions/AdminTransactionsKpiGrid'
import { AdminTransactionsFilterBar } from '@/components/admin/transactions/AdminTransactionsFilterBar'
import { AdminTransactionsTable } from '@/components/admin/transactions/AdminTransactionsTable'
import { InvoiceDetailModal } from '@/components/admin/transactions/InvoiceDetailModal'
import { CreateManualPassModal } from '@/components/admin/transactions/CreateManualPassModal'
import '@/styles/admin-transactions.css'

export default function AdminTransactionsPage() {
  const { tiers: paidTiers, loading: tiersLoading } = useSubscriptionTiers({ paidOnly: true })
  const {
    filteredInvoices,
    stats,
    totalInvoicesCount,
    hasMoreInvoices,
    setInvoicesLimit,
    isLoading,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    planFilter,
    setPlanFilter,
    errorMessage,
    pageFeedback,
    setPageFeedback,
    loadInvoices,
    syncTripayInvoice,
    manualSettleInvoice,
    createManualPass,
  } = useAdminTransactions()

  const [selectedInvoice, setSelectedInvoice] = useState<AdminInvoiceRecord | null>(null)
  const [actionNotice, setActionNotice] = useState<ActionNotice | null>(null)
  const [showSettleConfirm, setShowSettleConfirm] = useState(false)
  const [settleNotes, setSettleNotes] = useState('')
  const [isSyncingTripay, setIsSyncingTripay] = useState(false)
  const [isSubmittingSettle, setIsSubmittingSettle] = useState(false)

  const [showCreatePassModal, setShowCreatePassModal] = useState(false)
  const [isCreatingPass, setIsCreatingPass] = useState(false)

  const closeInvoiceDetail = useCallback(() => {
    setSelectedInvoice(null)
    setShowSettleConfirm(false)
    setSettleNotes('')
    setActionNotice(null)
  }, [])

  const openInvoiceDetail = useCallback((inv: AdminInvoiceRecord) => {
    setShowSettleConfirm(false)
    setSettleNotes('')
    setActionNotice(null)
    setSelectedInvoice(inv)
  }, [])

  useEffect(() => {
    if (!selectedInvoice && !showCreatePassModal) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (selectedInvoice && !isSyncingTripay && !isSubmittingSettle) {
        closeInvoiceDetail()
      } else if (showCreatePassModal && !isCreatingPass) {
        setShowCreatePassModal(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [
    selectedInvoice,
    showCreatePassModal,
    isSyncingTripay,
    isSubmittingSettle,
    isCreatingPass,
    closeInvoiceDetail,
  ])

  const handleSyncSelectedInvoice = async () => {
    if (!selectedInvoice) return
    setIsSyncingTripay(true)
    setActionNotice(null)
    const res = await syncTripayInvoice(selectedInvoice)
    setActionNotice(res.notice)
    if (res.updatedStatus) {
      setSelectedInvoice((prev) =>
        prev
          ? {
              ...prev,
              status: res.updatedStatus ?? prev.status,
              settlement_type: res.updatedSettlementType ?? prev.settlement_type,
            }
          : null
      )
    }
    setIsSyncingTripay(false)
  }

  const handleManualSettleSubmit = async () => {
    if (!selectedInvoice) return
    setIsSubmittingSettle(true)
    const res = await manualSettleInvoice(selectedInvoice.merchant_ref, settleNotes)
    setActionNotice(res.notice)
    if (res.ok) {
      setShowSettleConfirm(false)
      setSettleNotes('')
      setSelectedInvoice((prev) =>
        prev
          ? {
              ...prev,
              status: 'PAID',
              settlement_type: 'ADMIN_MANUAL',
              admin_notes: res.settledNotes ?? prev.admin_notes,
            }
          : null
      )
    }
    setIsSubmittingSettle(false)
  }

  const handleCreatePassSubmit = async (userId: string, planSlug: string, notes: string) => {
    setIsCreatingPass(true)
    const res = await createManualPass(userId, planSlug, notes)
    setIsCreatingPass(false)
    if (res.ok) {
      setShowCreatePassModal(false)
    }
    return res
  }

  return (
    <div className="admin-page-container">
      <div className="admin-page-header">
        <div className="admin-page-header-title">
          <div className="cluv-flex cluv-items-center cluv-gap-2 cluv-mb-1">
            <span className="cluv-badge is-sm is-teal">
              <CreditCard size={12} /> Keuangan &amp; Pembayaran
            </span>
            <span className="cluv-badge is-sm is-purple">Tripay Gateway</span>
          </div>
          <h1 className="cluv-title-section cluv-m-0">Riwayat Tagihan &amp; Pembayaran</h1>
          <p className="admin-page-subtitle">
            Pantau invoice Tripay, status pembayaran pengguna, dan sinkronisasi settlement.
          </p>
        </div>

        <div className="admin-page-header-actions">
          <button
            type="button"
            className="cluv-btn is-primary is-sm"
            onClick={() => {
              setPageFeedback(null)
              setShowCreatePassModal(true)
            }}
          >
            <Plus size={15} />
            <span>Aktivasi Pass Manual</span>
          </button>
          <button
            type="button"
            className="cluv-btn is-outline is-sm"
            onClick={() => void loadInvoices()}
            disabled={isLoading}
          >
            <RefreshCw size={15} className={isLoading ? 'cluv-animate-spin' : ''} />
            <span>Segarkan</span>
          </button>
        </div>
      </div>

      {pageFeedback && (
        <Alert
          variant={pageFeedback.type === 'success' ? 'success' : 'danger'}
          onClose={() => setPageFeedback(null)}
        >
          {pageFeedback.message}
        </Alert>
      )}

      {errorMessage && (
        <Alert variant="danger" onClose={() => void loadInvoices()}>
          {errorMessage}
        </Alert>
      )}

      <AdminTransactionsKpiGrid stats={stats} hasMoreInvoices={hasMoreInvoices} />

      <AdminTransactionsFilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        planFilter={planFilter}
        onPlanFilterChange={setPlanFilter}
        paidTiers={paidTiers}
        stats={stats}
      />

      <AdminTransactionsTable
        invoices={filteredInvoices}
        loadedCount={stats.loadedCount}
        totalCount={totalInvoicesCount}
        hasMoreInvoices={hasMoreInvoices}
        isLoading={isLoading}
        onLoadMore={() => setInvoicesLimit((prev) => prev + INVOICES_PAGE_SIZE)}
        onSelectInvoice={openInvoiceDetail}
      />

      <InvoiceDetailModal
        invoice={selectedInvoice}
        actionNotice={actionNotice}
        showSettleConfirm={showSettleConfirm}
        settleNotes={settleNotes}
        isSyncingTripay={isSyncingTripay}
        isSubmittingSettle={isSubmittingSettle}
        onClose={closeInvoiceDetail}
        onSyncTripay={() => void handleSyncSelectedInvoice()}
        onToggleSettleConfirm={() => {
          setShowSettleConfirm((prev) => !prev)
          setActionNotice(null)
        }}
        onSettleNotesChange={setSettleNotes}
        onCancelSettleConfirm={() => {
          setShowSettleConfirm(false)
          setSettleNotes('')
        }}
        onSubmitManualSettle={() => void handleManualSettleSubmit()}
      />

      <CreateManualPassModal
        isOpen={showCreatePassModal}
        paidTiers={paidTiers}
        tiersLoading={tiersLoading}
        isSubmitting={isCreatingPass}
        onClose={() => setShowCreatePassModal(false)}
        onSubmit={handleCreatePassSubmit}
      />
    </div>
  )
}
