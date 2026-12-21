import { RefreshCw } from 'lucide-react'
import { Alert, Button } from '@/components/ui'
import { useAdminModels } from '@/hooks/useAdminModels'
import { ModelTestResultBanner } from './ModelTestResultBanner'
import { ModelConfigsTable } from './ModelConfigsTable'
import { ModelConfigForm } from './ModelConfigForm'
import '@/styles/admin-models.css'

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
    <div className="admin-models-page cluv-flex-col cluv-gap-4">
      <div className="cluv-flex cluv-items-center cluv-justify-between cluv-gap-3 cluv-flex-wrap">
        <div>
          <h2 className="cluv-title-card cluv-m-0">Model AI &amp; API Key</h2>
          <p className="cluv-caption cluv-text-muted cluv-m-0">
            Atur provider AI, parameter model per fitur, dan API key terenkripsi di Supabase Vault.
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
