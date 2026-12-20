// src/pages/app/NotificationsPage.tsx
// Halaman Notifikasi Pengguna — Focused Canvas, PageHeader, native <button> & Safe Redirect.

import { useNavigate } from 'react-router-dom'
import { Bell, CheckCheck } from 'lucide-react'
import { Alert, Badge, Button, EmptyState, PageHeader } from '@/components/ui'
import { useNotifications, type NotificationItem } from '@/hooks/useNotifications'
import { isSafeInternalPath } from '@/hooks/notificationBuilders'

export default function NotificationsPage() {
  const navigate = useNavigate()
  const {
    notifications,
    readIds,
    unreadCount,
    loading,
    error,
    markAsRead,
    markAllAsRead,
    refreshNotifications,
  } = useNotifications()

  const handleItemClick = (item: NotificationItem) => {
    markAsRead(item.id)
    navigate(isSafeInternalPath(item.actionUrl) ? item.actionUrl : '/dashboard')
  }

  return (
    <div className="cluv-canvas-focused cluv-animate-fade">
      <PageHeader
        hideTitleOnMobile
        title="Notifikasi"
        subtitle="Pembaruan status transaksi, pengingat misi harian, dan wawasan AI terkini."
        badge={
          unreadCount > 0 ? (
            <Badge variant="teal" size="sm" className="cluv-tabular-nums">
              {unreadCount} Baru
            </Badge>
          ) : undefined
        }
        actions={
          unreadCount > 0 ? (
            <Button
              variant="outline"
              size="sm"
              iconLeft={<CheckCheck size={14} aria-hidden="true" />}
              onClick={markAllAsRead}
            >
              Tandai Semua Dibaca
            </Button>
          ) : undefined
        }
      />

      {error && notifications.length > 0 && (
        <Alert
          variant="warning"
          compact
          className="cluv-mb-3"
          action={
            <Button variant="outline" size="sm" onClick={() => void refreshNotifications()}>
              Muat Ulang
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      {loading ? (
        <div className="cluv-card cluv-text-center cluv-py-8 cluv-flex-col cluv-items-center cluv-gap-2">
          <div className="cluv-spinner" />
          <span className="cluv-caption cluv-text-muted">Memuat notifikasi terbaru…</span>
        </div>
      ) : error && notifications.length === 0 ? (
        <Alert
          variant="danger"
          title="Gagal memuat notifikasi"
          action={
            <Button variant="outline" size="sm" onClick={() => void refreshNotifications()}>
              Coba Lagi
            </Button>
          }
        >
          {error}
        </Alert>
      ) : notifications.length === 0 ? (
        <div className="cluv-card">
          <EmptyState
            icon={Bell}
            title="Belum Ada Notifikasi"
            description="Semua pembaruan aktivitas dan transaksi kamu akan muncul di sini."
            size="sm"
          />
        </div>
      ) : (
        <div className="cluv-feed-card">
          {notifications.map((item) => {
            const isUnread = !readIds.includes(item.id)
            const IconComponent = item.icon

            return (
              <button
                key={item.id}
                type="button"
                className={`cluv-notif-item ${isUnread ? 'is-unread' : ''}`}
                onClick={() => handleItemClick(item)}
              >
                <div className={`cluv-notif-icon-wrap ${item.color}`}>
                  <IconComponent size={18} strokeWidth={2.2} aria-hidden="true" />
                </div>

                <div className="cluv-notif-content">
                  <div className="cluv-notif-header-row">
                    <div className="cluv-notif-title-wrap">
                      {item.badgeText && (
                        <Badge variant={item.badgeVariant || 'slate'} size="sm">
                          {item.badgeText}
                        </Badge>
                      )}
                      <span className="cluv-notif-title">{item.title}</span>
                    </div>

                    <div className="cluv-notif-meta-wrap">
                      <span className="cluv-notif-time cluv-tabular-nums">{item.timeAgo}</span>
                      {isUnread && (
                        <span className="cluv-notif-dot" aria-label="Belum dibaca" />
                      )}
                    </div>
                  </div>

                  <span className="cluv-notif-body">{item.body}</span>
                </div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
