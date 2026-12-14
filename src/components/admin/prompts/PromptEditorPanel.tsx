import { useId } from 'react'
import { History, Sparkles } from 'lucide-react'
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
      <div className="admin-prompts-editor-panel">
        <div className="admin-prompts-empty-state">
          {isLoading
            ? 'Memuat daftar fitur AI...'
            : 'Pilih fitur di panel kiri untuk melihat dan menyunting system prompt.'}
        </div>
      </div>
    )
  }

  return (
    <section className="admin-prompts-editor-panel" aria-label={`Editor prompt ${selectedFeature.name}`}>
      <div className="admin-prompts-editor-header">
        <div>
          <h2 className="admin-prompts-selected-title">{selectedFeature.name}</h2>
          <p className="admin-prompts-selected-slug">
            Slug: <code className="admin-prompts-slug-badge">{selectedFeature.slug}</code>
            {selectedFeature.description && ` — ${selectedFeature.description}`}
          </p>
        </div>

        {currentActivePrompt && (
          <div className="admin-prompts-active-meta">
            <span className="admin-prompts-active-tag cluv-tabular-nums">
              <Sparkles size={13} aria-hidden="true" />
              Aktif: v{currentActivePrompt.version}
            </span>
            <div className="admin-prompts-active-date cluv-tabular-nums">
              {formatWibBriefDate(currentActivePrompt.created_at)}
            </div>
          </div>
        )}
      </div>

      <div className="admin-prompts-field">
        <div className="admin-prompts-textarea-head">
          <label htmlFor={promptTextareaId} className="admin-field-label cluv-m-0">
            System Prompt
          </label>
          <span className="admin-prompts-textarea-meta cluv-tabular-nums">
            {draftPrompt.trim().length.toLocaleString('id-ID')} karakter
          </span>
        </div>
        <textarea
          id={promptTextareaId}
          value={draftPrompt}
          onChange={(e) => onDraftPromptChange(e.target.value)}
          rows={15}
          className="admin-prompts-textarea"
          placeholder="Ketik system prompt untuk fitur AI ini..."
        />
      </div>

      <div className="admin-prompts-field">
        <label htmlFor={notesInputId} className="admin-field-label">
          Catatan Versi (Opsional)
        </label>
        <input
          id={notesInputId}
          type="text"
          placeholder="Contoh: Kalibrasi panjang jawaban, perketat format output"
          value={draftNotes}
          onChange={(e) => onDraftNotesChange(e.target.value)}
          className="admin-input admin-prompts-notes-input"
        />
      </div>

      <div className="admin-prompts-actions">
        <button
          type="button"
          onClick={onSavePrompt}
          disabled={isSaving || draftPrompt.trim().length < 10}
          className="cluv-btn is-primary is-sm"
        >
          {isSaving ? 'Menyimpan ke Database...' : 'Simpan & Aktifkan Versi Baru'}
        </button>

        <span className="admin-prompts-save-hint">
          Versi baru otomatis diberi nomor berurutan oleh database dan langsung diaktifkan.
        </span>
      </div>

      {selectedHistory.length > 0 && (
        <div className="admin-prompts-history-section">
          <div className="admin-prompts-history-title">
            <History size={16} className="cluv-text-teal" aria-hidden="true" />
            <span>Riwayat Versi ({selectedHistory.length})</span>
          </div>

          <div>
            {selectedHistory.map((ver) => (
              <div
                key={ver.id}
                className={`admin-prompts-history-card ${ver.is_active ? 'is-active' : ''}`}
              >
                <div className="admin-prompts-history-left">
                  <span className="admin-prompts-history-ver cluv-tabular-nums">
                    v{ver.version}
                  </span>
                  {ver.is_active && (
                    <span className="cluv-badge is-teal is-sm">Sedang Aktif</span>
                  )}
                  <span className="admin-prompts-history-note">
                    {ver.notes || 'Tanpa catatan'}
                  </span>
                </div>

                <div className="admin-prompts-history-right">
                  <span className="admin-prompts-history-date cluv-tabular-nums">
                    {formatWibBriefDate(ver.created_at)}
                  </span>

                  {!ver.is_active && (
                    <div className="admin-prompts-history-btns">
                      <button
                        type="button"
                        onClick={() => onActivateVersion(ver.id, ver.version)}
                        disabled={isSaving}
                        className="cluv-btn is-outline is-sm admin-btn-compact"
                      >
                        Aktifkan Langsung
                      </button>
                      <button
                        type="button"
                        onClick={() => onCopyToEditor(ver)}
                        className="cluv-btn is-outline is-sm admin-btn-compact"
                      >
                        Salin ke Editor
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
