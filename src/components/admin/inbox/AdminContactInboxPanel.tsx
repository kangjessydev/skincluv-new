import { CheckCircle2, Clock, Inbox, MessageSquare, RefreshCw, Search } from 'lucide-react'
import { Alert, Badge, Button, Input, Select } from '@/components/ui'
import { useAdminContactInbox } from '@/hooks/useAdminContactInbox'
import {
  CONTACT_CATEGORY_LABELS,
  CONTACT_STATUS_META,
  formatInboxWibDate,
} from './contactInboxTypes'
import { ContactMessageDetailModal } from './ContactMessageDetailModal'

export function AdminContactInboxPanel() {
  const inbox = useAdminContactInbox()

  return (
    <div className="cluv-flex-col cluv-gap-4">
      <div className="cluv-flex cluv-items-center cluv-justify-between cluv-gap-3 cluv-flex-wrap">
        <div>
          <h2 className="cluv-title-card cluv-m-0">Pesan Masuk CS</h2>
          <p className="cluv-caption cluv-text-muted cluv-m-0">
            Kelola pesan dari formulir kontak publik, pantau kendala tagihan Tripay, dan catat
            tindak lanjut tim CS.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => void inbox.reload()}
          loading={inbox.isLoading}
          iconLeft={!inbox.isLoading ? <RefreshCw size={14} aria-hidden="true" /> : undefined}
        >
          Segarkan
        </Button>
      </div>

      <div className="cluv-stat-grid cols-4">
        <div className="cluv-stat-card">
          <div className="cluv-stat-header">
            <span className="cluv-stat-label">Total Pesan</span>
            <span className="cluv-stat-icon is-teal" aria-hidden="true">
              <Inbox size={18} />
            </span>
          </div>
          <div className="cluv-stat-val cluv-tabular-nums">{inbox.stats.total}</div>
          <div className="cluv-stat-meta">200 pesan terbaru</div>
        </div>

        <div className="cluv-stat-card">
          <div className="cluv-stat-header">
            <span className="cluv-stat-label">Menunggu</span>
            <span className="cluv-stat-icon is-gold" aria-hidden="true">
              <Clock size={18} />
            </span>
          </div>
          <div className="cluv-stat-val cluv-tabular-nums">{inbox.stats.open}</div>
          <div className="cluv-stat-meta">Perlu ditindaklanjuti</div>
        </div>

        <div className="cluv-stat-card">
          <div className="cluv-stat-header">
            <span className="cluv-stat-label">Diproses</span>
            <span className="cluv-stat-icon is-blue" aria-hidden="true">
              <MessageSquare size={18} />
            </span>
          </div>
          <div className="cluv-stat-val cluv-tabular-nums">{inbox.stats.inProgress}</div>
          <div className="cluv-stat-meta">Sedang dalam pengecekan</div>
        </div>

        <div className="cluv-stat-card">
          <div className="cluv-stat-header">
            <span className="cluv-stat-label">Selesai</span>
            <span className="cluv-stat-icon is-purple" aria-hidden="true">
              <CheckCircle2 size={18} />
            </span>
          </div>
          <div className="cluv-stat-val cluv-tabular-nums">{inbox.stats.resolved}</div>
          <div className="cluv-stat-meta">Kasus telah ditutup</div>
        </div>
      </div>

      {inbox.errorMessage && <Alert variant="danger">{inbox.errorMessage}</Alert>}

      {inbox.feedback && (
        <Alert variant={inbox.feedback.type === 'success' ? 'success' : 'danger'}>
          {inbox.feedback.message}
        </Alert>
      )}

      <div className="cluv-card cluv-flex-col cluv-gap-4">
        <div className="admin-grid-3col">
          <div className="cluv-input-wrap has-leading-icon">
            <Search size={16} className="cluv-input-icon is-leading" aria-hidden="true" />
            <Input
              type="search"
              aria-label="Cari nama, email, atau pesan"
              placeholder="Cari nama, email, pesan…"
              value={inbox.searchQuery}
              onChange={(e) => inbox.setSearchQuery(e.target.value)}
            />
          </div>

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
          <div className="cluv-flex-col cluv-gap-3">
            <div className="cluv-skeleton is-title" />
            <div className="cluv-skeleton is-text" />
            <div className="cluv-skeleton is-text" />
          </div>
        ) : inbox.filteredMessages.length === 0 ? (
          <div className="cluv-text-center cluv-py-6">
            <Inbox size={32} className="cluv-text-muted cluv-mx-auto cluv-mb-2" aria-hidden="true" />
            <p className="cluv-body cluv-text-muted cluv-m-0">
              Belum ada pesan pelanggan yang cocok dengan filter saat ini.
            </p>
          </div>
        ) : (
          <div className="cluv-flex-col cluv-gap-3">
            {inbox.filteredMessages.map((row) => {
              const statusMeta = CONTACT_STATUS_META[row.status]
              const categoryLabel = CONTACT_CATEGORY_LABELS[row.category] ?? row.category
              return (
                <button
                  key={row.id}
                  type="button"
                  className="cluv-card-strip is-neutral is-interactive cluv-text-left"
                  onClick={() => inbox.setSelectedMessage(row)}
                >
                  <div className="cluv-card-strip-main">
                    <div className="cluv-card-icon-wrap is-sm is-teal" aria-hidden="true">
                      <MessageSquare size={16} />
                    </div>
                    <div className="cluv-card-strip-body">
                      <div className="cluv-flex-row cluv-items-center cluv-flex-wrap cluv-gap-2">
                        <span className="cluv-card-strip-title">{row.name}</span>
                        <span className="cluv-caption cluv-text-muted">{row.email}</span>
                      </div>
                      <p className="cluv-card-strip-desc">
                        {row.message.length > 140 ? `${row.message.slice(0, 140)}…` : row.message}
                      </p>
                    </div>
                  </div>
                  <div className="cluv-flex-col cluv-items-end cluv-gap-1 cluv-flex-shrink-0">
                    <div className="cluv-flex-row cluv-gap-1">
                      <Badge className="is-sm is-slate">{categoryLabel}</Badge>
                      <Badge className={`is-sm ${statusMeta.badgeClass}`}>{statusMeta.label}</Badge>
                    </div>
                    <span className="cluv-micro cluv-text-muted cluv-tabular-nums">
                      {formatInboxWibDate(row.created_at)} WIB
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>

      <ContactMessageDetailModal
        message={inbox.selectedMessage}
        isSaving={inbox.isSaving}
        onClose={() => inbox.setSelectedMessage(null)}
        onSave={inbox.updateMessage}
      />
    </div>
  )
}
