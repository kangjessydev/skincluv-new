import { useEffect, useMemo, useState } from 'react'
import { Eye, EyeOff, RefreshCw } from 'lucide-react'
import { Alert, Button } from '@/components/ui'
import { useAdminPrompts } from '@/hooks/useAdminPrompts'
import { isFrozenFeature } from '@/components/admin/models/types'
import { PromptFeatureSidebar } from './PromptFeatureSidebar'
import { PromptEditorPanel } from './PromptEditorPanel'

export function AdminPromptsPanel() {
  const [showFrozen, setShowFrozen] = useState(false)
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

  const visibleFeatures = useMemo(
    () => (showFrozen ? features : features.filter((f) => !isFrozenFeature(f.slug))),
    [showFrozen, features]
  )
  const frozenCount = features.length - visibleFeatures.length

  useEffect(() => {
    if (visibleFeatures.length === 0) return
    if (!selectedFeatureId || !visibleFeatures.some((f) => f.id === selectedFeatureId)) {
      selectFeature(visibleFeatures[0].id)
    }
  }, [visibleFeatures, selectedFeatureId, selectFeature])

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

        <div className="flex flex-wrap items-center gap-2">
          {frozenCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              aria-pressed={showFrozen}
              onClick={() => setShowFrozen((prev) => !prev)}
              iconLeft={
                showFrozen ? (
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                )
              }
            >
              {showFrozen ? 'Sembunyikan Fitur Dibekukan' : `Arsip Dibekukan (${frozenCount})`}
            </Button>
          )}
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
          features={visibleFeatures}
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
