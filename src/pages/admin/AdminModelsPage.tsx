import { Cpu, RefreshCw } from 'lucide-react'
import { Alert } from '@/components/ui'
import { useAdminModels } from '@/hooks/useAdminModels'
import { ModelTestResultBanner } from '@/components/admin/models/ModelTestResultBanner'
import { ModelConfigsTable } from '@/components/admin/models/ModelConfigsTable'
import { ModelConfigForm } from '@/components/admin/models/ModelConfigForm'
import '@/styles/admin-models.css'

export default function AdminModelsPage() {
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
    <div className="admin-page-container admin-models-page">
      <div className="admin-page-header">
        <div className="admin-page-header-title">
          <div className="cluv-badge is-teal is-sm admin-models-top-badge">
            <Cpu size={12} aria-hidden="true" /> Infrastruktur &amp; Vault AI
          </div>
          <h1 className="cluv-title-section cluv-m-0">Model &amp; API Key</h1>
          <p className="cluv-subtitle cluv-mt-1">
            Atur AI Provider terdukung, parameter model per fitur (Invarian 2 &amp; 3), dan secret
            terenkripsi di Supabase Vault.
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
          <Alert variant="danger" title="Gagal Memuat Konfigurasi Model">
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
