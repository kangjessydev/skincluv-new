import { RefreshCw } from 'lucide-react'
import { Alert, Button } from '@/components/ui'
import { useAdminModels } from '@/hooks/useAdminModels'
import { ModelTestResultBanner } from './ModelTestResultBanner'
import { ModelConfigsTable } from './ModelConfigsTable'
import { ModelConfigForm } from './ModelConfigForm'

export function AdminModelsPanel() {
  const {
    features,
    configurableFeatures,
    configs,
    isLoading,
    isSaving,
    testingConfigId,
    isTestingForm,
    testResult,
    setTestResult,
    errorMessage,
    feedback,
    setFeedback,
    loadData,
    runTestConnection,
    handleActivate,
    handleSave,
  } = useAdminModels()

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-foreground">Model AI &amp; Kunci API</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Atur provider AI, parameter model per fitur, dan Kunci API terenkripsi di server.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => void loadData()}
          loading={isLoading}
          iconLeft={!isLoading ? <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> : undefined}
        >
          Segarkan
        </Button>
      </div>

      {errorMessage && (
        <Alert variant="danger" title="Gagal Memuat Konfigurasi Model">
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

      <ModelTestResultBanner testResult={testResult} onDismiss={() => setTestResult(null)} />

      <ModelConfigsTable
        features={features}
        configs={configs}
        isLoading={isLoading}
        isSaving={isSaving}
        testingConfigId={testingConfigId}
        onTestConnection={(c) =>
          void runTestConnection({
            provider: c.provider,
            modelName: c.model_name,
            secretName: c.api_key_secret,
            configId: c.id,
          })
        }
        onActivateConfig={(c) => void handleActivate(c)}
      />

      <ModelConfigForm
        features={configurableFeatures}
        configs={configs}
        isSaving={isSaving}
        isTestingForm={isTestingForm}
        onSave={handleSave}
        onTestForm={(form) =>
          void runTestConnection({
            provider: form.provider,
            modelName: form.modelName,
            secretName: form.secretName,
            secretValue: form.secretValue,
          })
        }
      />
    </div>
  )
}
