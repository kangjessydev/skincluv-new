import { useId } from 'react'
import { History, Sparkles } from 'lucide-react'
import { Badge, Button, Card, Field, Input, Textarea } from '@/components/ui'
import { cn } from '@/lib/utils'
import { formatWibBriefDate } from '@/utils/ledgerFormatters'
import type { PromptFeatureItem, PromptVersionRecord } from './types'

interface PromptEditorPanelProps {
  selectedFeature: PromptFeatureItem | null
  currentActivePrompt: PromptVersionRecord | null
  selectedHistory: PromptVersionRecord[]
  draftPrompt: string
  onDraftPromptChange: (val: string) => void
  draftNotes: string
  onDraftNotesChange: (val: string) => void
  isLoading: boolean
  isSaving: boolean
  onSavePrompt: () => void
  onActivateVersion: (versionId: string, versionNum: number) => void
  onCopyToEditor: (ver: PromptVersionRecord) => void
}

export function PromptEditorPanel({
  selectedFeature,
  currentActivePrompt,
  selectedHistory,
  draftPrompt,
  onDraftPromptChange,
  draftNotes,
  onDraftNotesChange,
  isLoading,
  isSaving,
  onSavePrompt,
  onActivateVersion,
  onCopyToEditor,
}: PromptEditorPanelProps) {
  const promptTextareaId = useId()
  const notesInputId = useId()

  if (!selectedFeature) {
    return (
      <Card size="lg" className="text-center text-sm text-muted-foreground">
        {isLoading
          ? 'Memuat daftar fitur AI...'
          : 'Pilih fitur di panel kiri untuk melihat dan menyunting instruksi sistem.'}
      </Card>
    )
  }

  return (
    <Card
      size="md"
      className="space-y-5"
      aria-label={`Editor prompt ${selectedFeature.name}`}
    >
      <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-base font-bold text-foreground sm:text-lg">
            {selectedFeature.name}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Slug:{' '}
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] font-semibold text-foreground">
              {selectedFeature.slug}
            </code>
            {selectedFeature.description && ` — ${selectedFeature.description}`}
          </p>
        </div>

        {currentActivePrompt && (
          <div className="flex shrink-0 flex-col items-start gap-1 sm:items-end">
            <Badge
              variant="teal"
              size="sm"
              className="tabular-nums"
              icon={<Sparkles className="h-3 w-3" aria-hidden="true" />}
            >
              Aktif: v{currentActivePrompt.version}
            </Badge>
            <span className="text-[11px] text-muted-foreground tabular-nums">
              {formatWibBriefDate(currentActivePrompt.created_at)}
            </span>
          </div>
        )}
      </div>

      <Field
        id={promptTextareaId}
        label="Instruksi Sistem"
        labelAction={
          <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
            {draftPrompt.trim().length.toLocaleString('id-ID')} karakter
          </span>
        }
      >
        <Textarea
          id={promptTextareaId}
          value={draftPrompt}
          onChange={(e) => onDraftPromptChange(e.target.value)}
          rows={15}
          className="min-h-[300px] font-mono text-xs leading-relaxed"
          placeholder="Ketik instruksi sistem untuk fitur AI ini..."
        />
      </Field>

      <Field id={notesInputId} label="Catatan Versi (Opsional)">
        <Input
          id={notesInputId}
          type="text"
          placeholder="Contoh: Kalibrasi panjang jawaban, perketat format output"
          value={draftNotes}
          onChange={(e) => onDraftNotesChange(e.target.value)}
        />
      </Field>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="primary"
          size="sm"
          onClick={onSavePrompt}
          loading={isSaving}
          disabled={draftPrompt.trim().length < 10}
        >
          {isSaving ? 'Menyimpan ke Database...' : 'Simpan & Aktifkan Versi Baru'}
        </Button>

        <span className="text-xs text-muted-foreground">
          Versi baru otomatis diberi nomor berurutan oleh database dan langsung diaktifkan.
        </span>
      </div>

      {selectedHistory.length > 0 && (
        <div className="space-y-3 border-t border-border pt-4">
          <div className="flex items-center gap-2 text-sm font-bold text-foreground">
            <History className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>Riwayat Versi ({selectedHistory.length})</span>
          </div>

          <div className="flex flex-col gap-2">
            {selectedHistory.map((ver) => (
              <div
                key={ver.id}
                className={cn(
                  'flex flex-col gap-2 rounded-xl border p-3 sm:flex-row sm:items-center sm:justify-between',
                  ver.is_active
                    ? 'border-brand-line bg-brand-soft/45'
                    : 'border-border bg-card'
                )}
              >
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-foreground tabular-nums">
                    v{ver.version}
                  </span>
                  {ver.is_active && (
                    <Badge variant="teal" size="sm">
                      Sedang Aktif
                    </Badge>
                  )}
                  <span className="truncate text-xs text-muted-foreground">
                    {ver.notes || 'Tanpa catatan'}
                  </span>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <span className="text-[11px] text-muted-foreground tabular-nums">
                    {formatWibBriefDate(ver.created_at)}
                  </span>

                  {!ver.is_active && (
                    <div className="flex flex-row items-center gap-1.5 whitespace-nowrap">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onActivateVersion(ver.id, ver.version)}
                        disabled={isSaving}
                      >
                        Aktifkan Langsung
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onCopyToEditor(ver)}
                      >
                        Salin ke Editor
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  )
}
