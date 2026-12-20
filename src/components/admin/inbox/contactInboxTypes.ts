// src/components/admin/inbox/contactInboxTypes.ts
// Types, status/category metadata, KPI aggregation, and client filters for Admin CS Inbox.

export type ContactStatus = 'open' | 'in_progress' | 'resolved'

export interface ContactMessageRow {
  id: string
  user_id: string | null
  name: string
  email: string
  category: string
  message: string
  status: ContactStatus
  admin_notes: string | null
  created_at: string
  updated_at: string
}

export interface ContactInboxStats {
  total: number
  open: number
  inProgress: number
  resolved: number
}

export const CONTACT_CATEGORY_LABELS: Record<string, string> = {
  transaksi: 'Tagihan Tripay',
  refund: 'Refund Dana',
  kuota: 'Kuota & AI Credits',
  privasi: 'Privasi UU PDP',
  lainnya: 'Umum / Masukan',
}

export const CONTACT_STATUS_META: Record<ContactStatus, { label: string; badgeClass: string }> = {
  open: { label: 'Menunggu', badgeClass: 'is-gold' },
  in_progress: { label: 'Diproses', badgeClass: 'is-blue' },
  resolved: { label: 'Selesai', badgeClass: 'is-teal' },
}

export function normalizeContactStatus(raw: string): ContactStatus {
  if (raw === 'in_progress' || raw === 'resolved') return raw
  return 'open'
}

export function computeInboxStats(rows: readonly ContactMessageRow[]): ContactInboxStats {
  let open = 0
  let inProgress = 0
  let resolved = 0
  for (const row of rows) {
    if (row.status === 'resolved') resolved += 1
    else if (row.status === 'in_progress') inProgress += 1
    else open += 1
  }
  return { total: rows.length, open, inProgress, resolved }
}

export function filterContactMessages(
  rows: readonly ContactMessageRow[],
  filters: { status: string; category: string; query: string }
): ContactMessageRow[] {
  const q = filters.query.trim().toLowerCase()
  return rows.filter((row) => {
    if (filters.status !== 'all' && row.status !== filters.status) return false
    if (filters.category !== 'all' && row.category !== filters.category) return false
    if (!q) return true
    return (
      row.name.toLowerCase().includes(q) ||
      row.email.toLowerCase().includes(q) ||
      row.message.toLowerCase().includes(q) ||
      (row.admin_notes ?? '').toLowerCase().includes(q)
    )
  })
}

export function formatInboxWibDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Jakarta',
    }).format(new Date(iso))
  } catch {
    return iso
  }
}
