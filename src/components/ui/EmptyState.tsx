// src/components/ui/EmptyState.tsx
// Reusable empty state placeholder — RFC 019 T4 (100% Cluv styling)
// Digunakan saat data kosong, bukan sebagai error state

import { type ElementType } from 'react'
import { ScanFace, PackageSearch, MessageSquare, History } from 'lucide-react'
import '@/styles/ui-components.css'

interface EmptyStateProps {
  /** Icon dari lucide-react atau custom SVG */
  icon?: ElementType
  /** Judul singkat (apa yang kosong) */
  title: string
  /** Deskripsi optional — satu kalimat mengajak action */
  description?: string
  /** Tombol aksi primary */
  action?: {
    label: string
    onClick: () => void
  }
  /** Aksi sekunder (link teks) */
  secondaryAction?: {
    label: string
    onClick: () => void
  }
  /** Visual size */
  size?: 'sm' | 'md' | 'lg'
}

const ICON_SIZE_BY_VARIANT = {
  sm: 36,
  md: 44,
  lg: 52,
} as const

export function EmptyState({
  icon: Icon = PackageSearch,
  title,
  description,
  action,
  secondaryAction,
  size = 'md',
}: EmptyStateProps) {
  return (
    <div className={`cluv-empty-state is-${size}`}>
      <div className="cluv-empty-state-icon">
        <Icon size={ICON_SIZE_BY_VARIANT[size]} strokeWidth={1.5} />
      </div>

      <div className="cluv-empty-state-text">
        <p className="cluv-empty-state-title">{title}</p>
        {description && <p className="cluv-empty-state-desc">{description}</p>}
      </div>

      {(action || secondaryAction) && (
        <div className="cluv-empty-state-actions">
          {action && (
            <button type="button" onClick={action.onClick} className="cluv-btn is-primary is-md">
              {action.label}
            </button>
          )}
          {secondaryAction && (
            <button type="button" onClick={secondaryAction.onClick} className="cluv-btn is-ghost is-sm">
              {secondaryAction.label}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

// ---- Preset Empty States untuk konteks Skincluv ----

export function EmptyFaceScan({ onScan }: { onScan: () => void }) {
  return (
    <EmptyState
      icon={ScanFace}
      title="Belum ada analisis kulit"
      description="Lakukan Analisis Kulit AI pertamamu untuk melihat kondisi kulit secara mendalam."
      action={{ label: 'Mulai Analisis Kulit', onClick: onScan }}
    />
  )
}

export function EmptyIngredientScan({ onScan }: { onScan: () => void }) {
  return (
    <EmptyState
      icon={PackageSearch}
      title="Belum ada scan produk"
      description="Scan komposisi produk skincare kamu untuk cek keamanan bahannya."
      action={{ label: 'Scan Produk Sekarang', onClick: onScan }}
    />
  )
}

export function EmptyChatHistory({ onChat }: { onChat: () => void }) {
  return (
    <EmptyState
      icon={MessageSquare}
      title="Mulai percakapan"
      description="Tanya Skinsistant AI tentang kulitmu, rekomendasi rutinitas, atau produk."
      action={{ label: 'Mulai Konsultasi', onClick: onChat }}
    />
  )
}

export function EmptyScanHistory({ onScan }: { onScan: () => void }) {
  return (
    <EmptyState
      icon={History}
      title="Riwayat masih kosong"
      description="Riwayat analisis kulitmu akan muncul di sini setelah kamu melakukan scan pertama."
      action={{ label: 'Lakukan Analisis Pertama', onClick: onScan }}
    />
  )
}
