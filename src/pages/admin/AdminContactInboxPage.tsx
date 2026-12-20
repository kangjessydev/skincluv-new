// src/pages/admin/AdminContactInboxPage.tsx
// Granular RBAC (`users`) CS Inbox for reviewing & resolving public `/contact` submissions.

import { AlertCircle, CheckCircle2, Clock, Inbox, MessageSquare, RefreshCw, Search } from 'lucide-react'
import { useAdminContactInbox } from '@/hooks/useAdminContactInbox'
import {
  CONTACT_CATEGORY_LABELS,
  CONTACT_STATUS_META,
  formatInboxWibDate,
} from '@/components/admin/inbox/contactInboxTypes'
import { ContactMessageDetailModal } from '@/components/admin/inbox/ContactMessageDetailModal'

export default function AdminContactInboxPage() {
  const inbox = useAdminContactInbox()

  return (
    <div className="admin-page-container cluv-animate-fade">
      <div className="admin-page-header">
        <div className="admin-page-header-title">
          <div className="cluv-flex cluv-items-center cluv-gap-2 cluv-mb-1">
            <span className="cluv-badge is-sm is-teal">Customer Support</span>
          </div>
          <h1 className="cluv-title-section cluv-m-0">Kotak Masuk Sahabat CS</h1>
          <p className="cluv-subtitle cluv-mt-1">
            Kelola pesan dari formulir publik <code>/contact</code>, pantau kendala tagihan Tripay,
            dan catat tindak lanjut tim CS.
          </p>
        </div>

        <div className="admin-page-header-actions">
          <button
            type="button"
            className="cluv-btn is-primary is-sm"
            onClick={() => void inbox.reload()}
            disabled={inbox.isLoading}
          >
            <RefreshCw size={14} className={inbox.isLoading ? 'cluv-animate-spin' : ''} />
            <span>Segarkan</span>
          </button>
        </div>
      </div>

      <div className="cluv-stat-grid cols-4">
        <div className="cluv-stat-card">
          <div className="cluv-stat-header">
            <span className="cluv-stat-label">Total Pesan</span>
            <span className="cluv-stat-icon is-teal"><Inbox size={18} /></span>
          </div>
          <div className="cluv-stat-val cluv-tabular-nums">{inbox.stats.total}</div>
          <div className="cluv-stat-meta">200 pesan terbaru</div>
        </div>

        <div className="cluv-stat-card">
          <div className="cluv-stat-header">
            <span className="cluv-stat-label">Menunggu</span>
            <span className="cluv-stat-icon is-gold"><Clock size={18} /></span>
          </div>
          <div className="cluv-stat-val cluv-tabular-nums">{inbox.stats.open}</div>
          <div className="cluv-stat-meta">Perlu ditindaklanjuti</div>
        </div>

        <div className="cluv-stat-card">
          <div className="cluv-stat-header">
            <span className="cluv-stat-label">Diproses</span>
            <span className="cluv-stat-icon is-blue"><MessageSquare size={18} /></span>
          </div>
          <div className="cluv-stat-val cluv-tabular-nums">{inbox.stats.inProgress}</div>
          <div className="cluv-stat-meta">Sedang dalam pengecekan</div>
        </div>

        <div className="cluv-stat-card">
          <div className="cluv-stat-header">
            <span className="cluv-stat-label">Selesai</span>
            <span className="cluv-stat-icon is-purple"><CheckCircle2 size={18} /></span>
          </div>
          <div className="cluv-stat-val cluv-tabular-nums">{inbox.stats.resolved}</div>
          <div className="cluv-stat-meta">Kasus telah ditutup</div>
        </div>
      </div>

      {inbox.errorMessage && (
        <div className="cluv-alert is-danger" role="alert">
          <AlertCircle size={18} className="cluv-alert-icon" />
          <div className="cluv-alert-content">
            <span className="cluv-alert-message">{inbox.errorMessage}</span>
          </div>
        </div>
      )}

      {inbox.feedback && (
        <div
          className={`cluv-alert ${inbox.feedback.type === 'success' ? 'is-success' : 'is-danger'}`}
          role="status"
        >
          {inbox.feedback.type === 'success' ? (
            <CheckCircle2 size={18} className="cluv-alert-icon" />
          ) : (
            <AlertCircle size={18} className="cluv-alert-icon" />
          )}
          <div className="cluv-alert-content">
            <span className="cluv-alert-message">{inbox.feedback.message}</span>
          </div>
        </div>
      )}

      <div className="cluv-card cluv-flex-col cluv-gap-4">
        <div className="cluv-grid cols-3 cluv-gap-3">
          <div className="cluv-input-wrap has-leading-icon">
            <Search size={16} className="cluv-input-icon is-leading" />
            <input
              type="search"
              aria-label="Cari nama, email, atau isi pesan"
              className="cluv-input"
              placeholder="Cari nama, email, atau isi pesan..."
              value={inbox.searchQuery}
              onChange={(e) => inbox.setSearchQuery(e.target.value)}
            />
          </div>

          <select
            aria-label="Filter status pesan"
            className="cluv-select"
            value={inbox.statusFilter}
            onChange={(e) => inbox.setStatusFilter(e.target.value)}
          >
            <option value="all">Semua Status</option>
            <option value="open">Menunggu (Open)</option>
            <option value="in_progress">Sedang Diproses</option>
            <option value="resolved">Selesai</option>
          </select>

          <select
            aria-label="Filter kategori pesan"
            className="cluv-select"
            value={inbox.categoryFilter}
            onChange={(e) => inbox.setCategoryFilter(e.target.value)}
          >
            <option value="all">Semua Kategori</option>
            {Object.entries(CONTACT_CATEGORY_LABELS).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
        </div>

        {inbox.isLoading ? (
          <div className="cluv-flex-col cluv-gap-3">
            <div className="cluv-skeleton is-title" />
            <div className="cluv-skeleton is-text" />
            <div className="cluv-skeleton is-text" />
          </div>
        ) : inbox.filteredMessages.length === 0 ? (
          <div className="cluv-text-center cluv-py-6">
            <Inbox size={32} className="cluv-text-muted cluv-mx-auto cluv-mb-2" />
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
                    <div className="cluv-card-icon-wrap is-sm is-teal">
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
                      <span className="cluv-badge is-sm is-slate">{categoryLabel}</span>
                      <span className={`cluv-badge is-sm ${statusMeta.badgeClass}`}>
                        {statusMeta.label}
                      </span>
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
