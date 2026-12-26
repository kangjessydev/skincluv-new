import { useCallback, useState } from 'react'
import { Plus, RefreshCw } from 'lucide-react'
import { Alert, Button } from '@/components/ui'
import { useSubscriptionTiers } from '@/hooks/useSubscriptionTiers'
import { INVOICES_PAGE_SIZE, useAdminTransactions } from '@/hooks/useAdminTransactions'
import type { ActionNotice, AdminInvoiceRecord } from './types'
import { AdminTransactionsKpiGrid } from './AdminTransactionsKpiGrid'
import { AdminTransactionsFilterBar } from './AdminTransactionsFilterBar'
import { AdminTransactionsTable } from './AdminTransactionsTable'
import { InvoiceDetailModal } from './InvoiceDetailModal'
import { CreateManualPassModal } from './CreateManualPassModal'

export function AdminTransactionsPanel() {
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

  const handleCreatePassSubmit = async (
    userId: string,
    planSlug: string,
    notes: string,
    durationDays: number,
    isComped: boolean
  ) => {
    setIsCreatingPass(true)
    const res = await createManualPass(userId, planSlug, notes, durationDays, isComped)
    setIsCreatingPass(false)
    if (res.ok) {
      setShowCreatePassModal(false)
    }
    return res
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-foreground">Tagihan Tripay &amp; Pembayaran</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Pantau status faktur, sinkronkan pembayaran, atau aktifkan paket manual untuk transfer
            bank.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setPageFeedback(null)
              setShowCreatePassModal(true)
            }}
            iconLeft={<Plus size={15} aria-hidden="true" />}
          >
            Aktifkan Paket Manual
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadInvoices()}
            loading={isLoading}
            iconLeft={!isLoading ? <RefreshCw size={15} aria-hidden="true" /> : undefined}
          >
            Segarkan
          </Button>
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
        onClose={() => {
          if (!isCreatingPass) setShowCreatePassModal(false)
        }}
        onSubmit={handleCreatePassSubmit}
      />
    </div>
  )
}
