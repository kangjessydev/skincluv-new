import { CheckCircle2, Clock, Inbox, MessageSquare, RefreshCw, Search } from 'lucide-react'
import { Alert, Badge, Button, Card, Input, Select, Skeleton, type BadgeVariant } from '@/components/ui'
import { useAdminContactInbox } from '@/hooks/useAdminContactInbox'
import {
  CONTACT_CATEGORY_LABELS,
  CONTACT_STATUS_META,
  formatInboxWibDate,
} from './contactInboxTypes'
import { ContactMessageDetailModal } from './ContactMessageDetailModal'

function mapStatusVariant(cls: string): BadgeVariant {
  if (cls.includes('teal')) return 'teal'
  if (cls.includes('gold')) return 'gold'
  if (cls.includes('blue') || cls.includes('info')) return 'info'
  if (cls.includes('purple')) return 'purple'
  return 'neutral'
}

export function AdminContactInboxPanel() {
  const inbox = useAdminContactInbox()

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-foreground">Pesan Masuk CS</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Kelola pesan dari formulir kontak publik, pantau kendala tagihan Tripay, dan catat
            tindak lanjut tim CS.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => void inbox.reload()}
          loading={inbox.isLoading}
          iconLeft={!inbox.isLoading ? <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> : undefined}
        >
          Segarkan
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card size="sm" className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Total Pesan</span>
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-brand-line/70 bg-brand-soft text-brand-foreground"
            >
              <Inbox className="h-4 w-4" />
            </span>
          </div>
          <div className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
            {inbox.stats.total}
          </div>
          <div className="text-xs text-muted-foreground">200 pesan terbaru</div>
        </Card>

        <Card size="sm" className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Menunggu</span>
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-gold-line bg-gold-soft text-gold"
            >
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <div className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
            {inbox.stats.open}
          </div>
          <div className="text-xs text-muted-foreground">Perlu ditindaklanjuti</div>
        </Card>

        <Card size="sm" className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Diproses</span>
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-info/25 bg-info-soft text-info"
            >
              <MessageSquare className="h-4 w-4" />
            </span>
          </div>
          <div className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
            {inbox.stats.inProgress}
          </div>
          <div className="text-xs text-muted-foreground">Sedang dalam pengecekan</div>
        </Card>

        <Card size="sm" className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Selesai</span>
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-purple/25 bg-purple-soft text-purple"
            >
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <div className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
            {inbox.stats.resolved}
          </div>
          <div className="text-xs text-muted-foreground">Kasus telah ditutup</div>
        </Card>
      </div>

      {inbox.errorMessage && <Alert variant="danger">{inbox.errorMessage}</Alert>}

      {inbox.feedback && (
        <Alert variant={inbox.feedback.type === 'success' ? 'success' : 'danger'}>
          {inbox.feedback.message}
        </Alert>
      )}

      <Card size="md" className="space-y-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <Input
            type="search"
            aria-label="Cari nama, email, atau pesan"
            placeholder="Cari nama, email, pesan…"
            value={inbox.searchQuery}
            onChange={(e) => inbox.setSearchQuery(e.target.value)}
            leadingIcon={<Search className="h-4 w-4" />}
          />

          <Select
            aria-label="Filter status pesan"
            value={inbox.statusFilter}
            onChange={(e) => inbox.setStatusFilter(e.target.value)}
          >
            <option value="all">Semua Status</option>
            <option value="open">Menunggu</option>
            <option value="in_progress">Sedang Diproses</option>
            <option value="resolved">Selesai</option>
          </Select>

          <Select
            aria-label="Filter kategori pesan"
            value={inbox.categoryFilter}
            onChange={(e) => inbox.setCategoryFilter(e.target.value)}
          >
            <option value="all">Semua Kategori</option>
            {Object.entries(CONTACT_CATEGORY_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </Select>
        </div>

        {inbox.isLoading ? (
          <div className="space-y-2.5">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-16 w-full rounded-xl" />
            <Skeleton className="h-16 w-full rounded-xl" />
          </div>
        ) : inbox.filteredMessages.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
            <Inbox className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
            <p className="text-sm text-muted-foreground">
              Belum ada pesan pelanggan yang cocok dengan filter saat ini.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {inbox.filteredMessages.map((row) => {
              const statusMeta = CONTACT_STATUS_META[row.status]
              const categoryLabel = CONTACT_CATEGORY_LABELS[row.category] ?? row.category
              return (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => inbox.setSelectedMessage(row)}
                  className="flex w-full cursor-pointer flex-col gap-3 rounded-xl border border-border bg-card p-3.5 text-left transition-colors hover:border-brand-line hover:bg-muted/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      aria-hidden="true"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-brand-line/70 bg-brand-soft text-brand-foreground"
                    >
                      <MessageSquare className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-foreground">{row.name}</span>
                        <span className="text-xs text-muted-foreground">{row.email}</span>
                      </div>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {row.message.length > 140 ? `${row.message.slice(0, 140)}…` : row.message}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-row items-center justify-between gap-2 sm:flex-col sm:items-end sm:gap-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge size="sm" variant="slate">
                        {categoryLabel}
                      </Badge>
                      <Badge size="sm" variant={mapStatusVariant(statusMeta.badgeClass)}>
                        {statusMeta.label}
                      </Badge>
                    </div>
                    <span className="text-[11px] text-muted-foreground tabular-nums">
                      {formatInboxWibDate(row.created_at)} WIB
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </Card>

      <ContactMessageDetailModal
        message={inbox.selectedMessage}
        isSaving={inbox.isSaving}
        onClose={() => inbox.setSelectedMessage(null)}
        onSave={inbox.updateMessage}
      />
    </div>
  )
}
