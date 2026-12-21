import { Brain, Sparkles, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/shadcn'

interface ChatTopbarActionsProps {
  memoryCount: number
  hasResettableMessages: boolean
  onOpenMemory: () => void
  onRequestReset: () => void
}

export function ChatTopbarActions({
  memoryCount,
  hasResettableMessages,
  onOpenMemory,
  onRequestReset,
}: ChatTopbarActionsProps) {
  return (
    <>
      <button
        type="button"
        aria-label={`Memori (${memoryCount})`}
        title="Memori Percakapan (Sesuai UU Perlindungan Data Pribadi)"
        onClick={onOpenMemory}
        className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-card px-2.5 text-xs font-semibold text-foreground transition-colors hover:border-brand-line hover:bg-brand-soft/60 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
      >
        <Brain className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline">
          Memori (<span className="tabular-nums">{memoryCount}</span>)
        </span>
        <span className="tabular-nums sm:hidden" aria-hidden="true">
          {memoryCount}
        </span>
      </button>

      {hasResettableMessages && (
        <button
          type="button"
          aria-label="Reset Sesi"
          title="Kosongkan pesan dalam sesi ini"
          onClick={onRequestReset}
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-card px-2.5 text-xs font-semibold text-muted-foreground transition-colors hover:border-destructive/30 hover:bg-danger-soft hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
        >
          <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">Reset Sesi</span>
        </button>
      )}
    </>
  )
}

interface ChatConsentBannerProps {
  onAccept: () => void
  onSkip: () => void
}

export function ChatConsentBanner({ onAccept, onSkip }: ChatConsentBannerProps) {
  return (
    <div className="flex shrink-0 flex-col gap-3 border-b border-brand-line bg-brand-soft/90 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <div className="min-w-0 space-y-0.5">
        <div className="flex items-center gap-1.5 text-xs font-bold text-brand-foreground">
          <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Aktifkan Memori Skinsistant?</span>
        </div>
        <p className="text-xs leading-relaxed text-foreground/80">
          AI mengingat preferensi penting dari obrolan (bahan iritan, sensitivitas, tujuan
          perawatan). Sesuai UU PDP — kamu bebas melihat, mematikan, atau menghapusnya kapan saja.
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Button size="sm" onClick={onAccept}>
          Aktifkan
        </Button>
        <Button size="sm" variant="outline" onClick={onSkip}>
          Lewati
        </Button>
      </div>
    </div>
  )
}
