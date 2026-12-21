import { RefreshCw } from 'lucide-react'
import { Alert, Button } from '@/components/ui'
import { useAdminPrompts } from '@/hooks/useAdminPrompts'
import { PromptFeatureSidebar } from './PromptFeatureSidebar'
import { PromptEditorPanel } from './PromptEditorPanel'

export function AdminPromptsPanel() {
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
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-foreground">Instruksi &amp; Prompt AI</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Kelola instruksi sistem untuk tiap fitur AI. Versi baru langsung aktif menggantikan
            versi sebelumnya secara otomatis.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => void loadData()}
          loading={isLoading}
          iconLeft={!isLoading ? <RefreshCw size={14} aria-hidden="true" /> : undefined}
        >
          Segarkan
        </Button>
      </div>

      {errorMessage && (
        <Alert variant="danger" title="Gagal Memuat System Prompt">
          {errorMessage}
        </Alert>
      )}

      {feedback && (
        <div role="status" aria-live="polite">
          <Alert
            variant={feedback.type === 'success' ? 'success' : 'danger'}
            compact
            onClose={() => setFeedback(null)}
          >
            {feedback.message}
          </Alert>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start">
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
