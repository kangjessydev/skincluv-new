// src/components/chat/ChatMemoryModal.tsx
// Accessible UU PDP Privacy & Memory dialog built on unified <Modal size="lg" />.

import { Brain, CheckCircle2, Loader2, ShieldCheck, Sparkles, Trash2 } from 'lucide-react'
import { Badge, Button, Card, Modal } from '@/components/ui'
import { cn } from '@/lib/utils'
import type { ClinicalMemory } from '@/pages/app/chatbotTypes'

interface ChatMemoryModalProps {
  isOpen: boolean
  onClose: () => void
  memoryConsent: boolean | null
  onToggleMemoryConsent: (next: boolean) => void
  scanMasterConsent: boolean | null
  scanFaceConsent: boolean
  scanProductConsent: boolean
  onUpdateScanConsent: (master: boolean, face?: boolean, product?: boolean) => void
  clinicalMemories: ClinicalMemory[]
  isLoadingMemories: boolean
  onDeleteSingleMemory: (id: string) => void
  onRequestClearMemories: () => void
}

function getMemoryBadgeVariant(type: ClinicalMemory['memory_type']) {
  if (type === 'allergy' || type === 'sensitivity') return 'destructive' as const
  if (type === 'treatment_reaction') return 'gold' as const
  if (type === 'skin_trend') return 'info' as const
  return 'brand' as const
}

export default function ChatMemoryModal({
  isOpen,
  onClose,
  memoryConsent,
  onToggleMemoryConsent,
  scanMasterConsent,
  scanFaceConsent,
  scanProductConsent,
  onUpdateScanConsent,
  clinicalMemories,
  isLoadingMemories,
  onDeleteSingleMemory,
  onRequestClearMemories,
}: ChatMemoryModalProps) {
  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      size="lg"
      title={
        <span className="flex items-center gap-2">
          <ShieldCheck className="h-4.5 w-4.5 shrink-0 text-primary" aria-hidden="true" />
          <span>Memori Percakapan &amp; Hak Privasi</span>
        </span>
      }
    >
      <div className="flex flex-col gap-4">
        <Card variant="tinted" size="sm" className="space-y-2.5">
          <Badge variant="brand" size="sm" icon={<ShieldCheck className="h-3 w-3" aria-hidden="true" />}>
            Sesuai UU Perlindungan Data Pribadi
          </Badge>
          <p className="text-xs leading-relaxed text-foreground/85 sm:text-sm">
            <strong className="font-semibold text-foreground">
              Prinsip Minimisasi Data &amp; Isolasi Pribadi:
            </strong>{' '}
            AI hanya mengingat informasi esensial (seperti sensitivitas bahan atau preferensi
            kosmetik) yang Anda diskusikan agar edukasi berikutnya selalu aman dan relevan. Memori
            ini 100% terisolasi untuk akun Anda dan tidak dapat dibaca admin ataupun pihak ketiga.
          </p>
          <div className="flex flex-wrap gap-3 text-xs font-medium text-brand-foreground">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Hak Akses &amp; Hapus Data Pribadi
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Isolasi Sandboxing Terenkripsi
            </span>
          </div>
        </Card>

        <Card size="sm" className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm font-medium text-foreground">
            <span>Status Memori Percakapan: </span>
            <span className={cn('font-bold', memoryConsent ? 'text-primary' : 'text-destructive')}>
              {memoryConsent ? 'Aktif' : 'Nonaktif'}
            </span>
          </div>
          <Button
            size="sm"
            variant={memoryConsent ? 'danger-outline' : 'primary'}
            onClick={() => onToggleMemoryConsent(!memoryConsent)}
          >
            {memoryConsent ? 'Nonaktifkan' : 'Aktifkan'}
          </Button>
        </Card>

        <Card size="sm" className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-bold text-foreground">
              <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Riwayat Scan AI</span>
            </div>
            <Button
              size="sm"
              variant={scanMasterConsent ? 'primary' : 'danger-outline'}
              onClick={() => onUpdateScanConsent(!scanMasterConsent)}
            >
              {scanMasterConsent ? 'Aktif' : 'Nonaktif'}
            </Button>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Izinkan Skinsistant membaca riwayat pemetaan kondisi kulit dan komposisi produk untuk
            rekomendasi yang lebih tepat sasaran. Sesuai prinsip UU PDP, riwayat hanya dirujuk saat
            relevan dengan pertanyaan Anda.
          </p>

          {scanMasterConsent && (
            <div className="flex flex-col gap-2 border-t border-border/70 pt-3">
              <label className="flex min-h-10 cursor-pointer items-center justify-between gap-3 rounded-lg bg-muted/45 px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-muted/75">
                <span>Rekam Jejak Pemetaan Kondisi Kulit Terakhir</span>
                <input
                  type="checkbox"
                  checked={scanFaceConsent}
                  onChange={(e) =>
                    onUpdateScanConsent(true, e.target.checked, scanProductConsent)
                  }
                  className="h-4 w-4 shrink-0 rounded border-border accent-primary"
                />
              </label>
              <label className="flex min-h-10 cursor-pointer items-center justify-between gap-3 rounded-lg bg-muted/45 px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-muted/75">
                <span>Rekam Jejak Analisis Komposisi Produk</span>
                <input
                  type="checkbox"
                  checked={scanProductConsent}
                  onChange={(e) =>
                    onUpdateScanConsent(true, scanFaceConsent, e.target.checked)
                  }
                  className="h-4 w-4 shrink-0 rounded border-border accent-primary"
                />
              </label>
            </div>
          )}
        </Card>

        <div className="flex items-center justify-between gap-2 pt-1">
          <h4 className="text-sm font-bold text-foreground tabular-nums">
            Fakta yang Diingat ({clinicalMemories.length})
          </h4>
          {clinicalMemories.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onRequestClearMemories}
              className="text-destructive hover:bg-danger-soft hover:text-destructive"
            >
              Hapus Semua
            </Button>
          )}
        </div>

        {isLoadingMemories ? (
          <div className="flex items-center justify-center py-8 text-primary">
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
          </div>
        ) : clinicalMemories.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/30 px-4 py-8 text-center">
            <Brain className="mb-2 h-7 w-7 text-muted-foreground" aria-hidden="true" />
            <p className="text-sm font-semibold text-foreground">
              Belum ada preferensi &amp; catatan tersimpan.
            </p>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
              Saat Anda menyebut sensitivitas atau bahan yang kurang cocok bagi kulit, AI akan
              otomatis mengingatnya.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {clinicalMemories.map((mem) => (
              <Card key={mem.id} size="sm" className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant={getMemoryBadgeVariant(mem.memory_type)} size="sm">
                    {mem.memory_type.replace('_', ' ').toUpperCase()}
                  </Badge>
                  <button
                    type="button"
                    onClick={() => onDeleteSingleMemory(mem.id)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-danger-soft hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
                    aria-label={`Hapus catatan ${mem.entity}`}
                    title="Hapus catatan preferensi ini"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
                <div className="text-sm font-bold text-foreground">{mem.entity}</div>
                <div className="text-xs leading-relaxed text-muted-foreground">
                  {mem.clinical_fact}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </Modal>
  )
}
