// src/utils/coinLedgerHelpers.ts
// Klasifikasi mutasi AI Credits berdasarkan tanda amount (anti pembalikan admin_adjustment negatif) & judul akurat.

export interface CoinTransactionRow {
  id: string
  amount: number
  type: string
  notes: string | null
  created_at: string
}

export type CoinFilter = 'ALL' | 'CREDIT' | 'DEBIT'
export type CoinDirection = 'credit' | 'debit' | 'neutral'

export function getCoinDirection(amount: number): CoinDirection {
  if (!Number.isFinite(amount) || amount === 0) return 'neutral'
  return amount > 0 ? 'credit' : 'debit'
}

export function formatSignedCredits(amount: number): string {
  if (!Number.isFinite(amount) || amount === 0) return '0'
  if (amount > 0) return `+${amount.toLocaleString('id-ID')}`
  return `-${Math.abs(amount).toLocaleString('id-ID')}`
}

export function getCoinTypeLabel(type: string, direction: CoinDirection): string {
  switch (type) {
    case 'mission_reward':
      return 'Hadiah Misi'
    case 'ai_usage':
      return direction === 'credit' ? 'Pengembalian AI Credits' : 'Penggunaan AI'
    case 'admin_adjustment':
      return 'Penyesuaian Admin'
    default:
      return type || 'Mutasi'
  }
}

export function getCoinActionTitle(item: CoinTransactionRow): string {
  const lower = (item.notes || '').toLowerCase().trim()
  const dir = getCoinDirection(item.amount)

  if (item.type === 'mission_reward') {
    if (lower.includes('welcome') || lower.includes('selamat datang')) return 'Bonus Selamat Datang'
    if (lower.includes('daily') || lower.includes('login') || lower.includes('check-in')) {
      return 'Hadiah Misi Check-in Harian'
    }
    if (lower.includes('profil') || lower.includes('profile')) return 'Hadiah Misi Profil Lengkap'
    if (lower.includes('wajah') || lower.includes('face')) return 'Hadiah Misi Analisis Wajah'
    if (lower.includes('komposisi') || lower.includes('ingredient')) {
      return 'Hadiah Misi Analisis Komposisi'
    }
    if (lower.includes('chat') || lower.includes('skinsistant')) return 'Hadiah Misi Konsultasi AI'
    return 'Hadiah Aktivitas Harian (Arsip)'
  }

  if (lower.includes('refund') || lower.includes('pengembalian')) {
    if (lower.includes('provider') || lower.includes('error') || lower.includes('ai')) {
      return 'Pengembalian AI Credits (Gangguan Sistem)'
    }
    return 'Pengembalian AI Credits'
  }

  if (item.type === 'admin_adjustment') {
    if (dir === 'debit') return 'Penyesuaian Pengurangan Admin'
    if (dir === 'credit') return 'Penyesuaian Penambahan Admin'
    return 'Penyesuaian Admin'
  }

  if (lower.includes('face') || lower.includes('wajah')) return 'Analisis Kulit AI'
  if (lower.includes('ingredient') || lower.includes('komposisi')) return 'Analisis Komposisi'
  if (lower.includes('chat') || lower.includes('skinsistant')) return 'Konsultasi Skinsistant AI'
  if (lower.includes('ai feature usage')) return 'Penggunaan Fitur AI'

  return item.notes?.trim() || 'Penggunaan Fitur AI'
}
