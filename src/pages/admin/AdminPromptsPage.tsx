import { RefreshCw, Sparkles } from 'lucide-react'
import { Alert } from '@/components/ui'
import { useAdminPrompts } from '@/hooks/useAdminPrompts'
import { PromptFeatureSidebar } from '@/components/admin/prompts/PromptFeatureSidebar'
import { PromptEditorPanel } from '@/components/admin/prompts/PromptEditorPanel'
import '@/styles/admin-prompts.css'

export default function AdminPromptsPage() {
  const {
    features,
    activePrompts,
    selectedFeatureId,
    selectedFeature,
    currentActivePrompt,
    selectedHistory,
    draftPrompt,
    setDraftPrompt,
    draftNotes,
    setDraftNotes,
    isLoading,
    isSaving,
    errorMessage,
    feedback,
    setFeedback,
    loadData,
    selectFeature,
    handleSavePrompt,
    handleDirectActivate,
  } = useAdminPrompts()

  return (
    <div className="admin-page-container admin-prompts-page">
      <div className="admin-page-header">
        <div className="admin-page-header-title">
          <div className="cluv-badge is-teal is-sm admin-prompts-top-badge">
            <Sparkles size={12} aria-hidden="true" /> AI Brain &amp; Prompts
          </div>
          <h1 className="cluv-title-section cluv-m-0">Prompt &amp; Fitur AI</h1>
          <p className="cluv-subtitle cluv-mt-1">
            Kelola system prompt per fitur AI aktif. Versi baru langsung aktif dan versi sebelumnya
            dinonaktifkan otomatis oleh database.
          </p>
        </div>

        <div className="admin-page-header-actions">
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={isLoading}
            className="cluv-btn is-outline is-sm"
          >
            <RefreshCw
              size={14}
              className={isLoading ? 'cluv-animate-spin' : ''}
              aria-hidden="true"
            />
            <span>Segarkan</span>
          </button>
        </div>
      </div>

      {errorMessage && (
        <div className="cluv-mb-4">
          <Alert variant="danger" title="Gagal Memuat System Prompt">
            {errorMessage}
          </Alert>
        </div>
      )}

      {feedback && (
        <div className="cluv-mb-4" role="status" aria-live="polite">
          <Alert
            variant={feedback.type === 'success' ? 'success' : 'danger'}
            compact
            onClose={() => setFeedback(null)}
          >
            {feedback.message}
          </Alert>
        </div>
      )}

      <div className="admin-prompts-layout">
        <PromptFeatureSidebar
          features={features}
          activePrompts={activePrompts}
          selectedFeatureId={selectedFeatureId}
          onSelectFeature={selectFeature}
        />

        <PromptEditorPanel
          selectedFeature={selectedFeature}
          currentActivePrompt={currentActivePrompt}
          selectedHistory={selectedHistory}
          draftPrompt={draftPrompt}
          onDraftPromptChange={setDraftPrompt}
          draftNotes={draftNotes}
          onDraftNotesChange={setDraftNotes}
          isLoading={isLoading}
          isSaving={isSaving}
          onSavePrompt={() => void handleSavePrompt()}
          onActivateVersion={(id, version) => void handleDirectActivate(id, version)}
          onCopyToEditor={(ver) => {
            setDraftPrompt(ver.system_prompt)
            setDraftNotes(`Restore dari versi v${ver.version}`)
          }}
        />
      </div>
    </div>
  )
}
