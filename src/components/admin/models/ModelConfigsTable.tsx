import { Cpu, Zap } from 'lucide-react'
import {
  GEMINI_FLASH_FALLBACKS,
  isSupportedProvider,
  type ModelConfigRecord,
  type ModelFeatureItem,
} from './types'

interface ModelConfigsTableProps {
  features: ModelFeatureItem[]
  configs: ModelConfigRecord[]
  isLoading: boolean
  isSaving: boolean
  testingConfigId: string | null
  onTestConnection: (config: ModelConfigRecord) => void
  onActivateConfig: (config: ModelConfigRecord) => void
}

function getProviderBadgeClass(provider: string): string {
  if (provider === 'google') return 'is-google'
  if (provider === 'anthropic') return 'is-anthropic'
  if (provider === 'groq') return 'is-groq'
  return 'is-legacy'
}

export function ModelConfigsTable({
  features,
  configs,
  isLoading,
  isSaving,
  testingConfigId,
  onTestConnection,
  onActivateConfig,
}: ModelConfigsTableProps) {
  return (
    <section
      className="cluv-card admin-models-card-flush"
      aria-label="Konfigurasi model aktif dan tersimpan"
    >
      <div className="admin-models-table-head">
        <div className="admin-models-table-head-left">
          <Cpu size={18} className="cluv-text-teal" aria-hidden="true" />
          <h2 className="admin-models-card-title">Konfigurasi Model Aktif &amp; Tersimpan</h2>
        </div>
        <span className="cluv-badge is-sm is-neutral cluv-tabular-nums">
          {configs.length} entri konfigurasi
        </span>
      </div>

      {/* Gemini Runtime Failover Chain ([ADM-17]) */}
      <div className="admin-models-fallback-strip">
        <strong>Urutan Failover Gemini Runtime:</strong>
        <div className="admin-models-fallback-chain">
          {GEMINI_FLASH_FALLBACKS.map((model, idx) => (
            <span key={model} className="admin-models-fallback-step">
              {idx > 0 ? '-> ' : ''}
              {model}
            </span>
          ))}
        </div>
      </div>

      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th>FITUR</th>
              <th>PROVIDER</th>
              <th>MODEL &amp; PARAMETER</th>
              <th>SECRET VAULT</th>
              <th className="admin-th-center">UJI COBA</th>
              <th className="admin-th-center">STATUS</th>
            </tr>
          </thead>
          <tbody>
            {configs.map((c) => {
              const feature = features.find((f) => f.id === c.feature_id)
              const supported = isSupportedProvider(c.provider)
              const isTestingThis = testingConfigId === c.id
              const params = c.parameters

              return (
                <tr
                  key={c.id}
                  className={!c.is_active ? 'admin-models-row-inactive' : undefined}
                >
                  <td>
                    <div className="admin-models-feature-name">
                      {feature?.name ?? c.feature_id}
                    </div>
                    <code className="admin-models-feature-slug">{feature?.slug ?? '-'}</code>
                  </td>

                  <td>
                    <span className={`admin-models-provider-badge ${getProviderBadgeClass(c.provider)}`}>
                      {c.provider}
                    </span>
                    {!supported && (
                      <div className="cluv-mt-1">
                        <span className="cluv-badge is-rose is-sm">Legacy (Diblokir)</span>
                      </div>
                    )}
                  </td>

                  <td>
                    <div className="admin-models-model-name">{c.model_name}</div>
                    <div className="admin-models-param-row">
                      {c.provider === 'google' && (
                        <>
                          {params?.thinking_budget === 0 ? (
                            <span className="admin-models-thinking-tag is-zero">
                              Thinking: 0 (Fast)
                            </span>
                          ) : params?.thinking_budget !== undefined ? (
                            <span className="admin-models-thinking-tag is-budget">
                              Thinking: {String(params.thinking_budget)}
                            </span>
                          ) : (
                            <span className="admin-models-thinking-tag is-default">
                              Full Reasoning
                            </span>
                          )}
                        </>
                      )}
                      {params && (
                        <span className="admin-models-param-meta">
                          {params.temperature !== undefined ? `temp=${params.temperature}` : ''}
                          {params.max_tokens !== undefined ? ` max=${params.max_tokens}` : ''}
                          {params.seed !== undefined ? ` seed=${params.seed}` : ''}
                        </span>
                      )}
                    </div>
                  </td>

                  <td>
                    <code className="admin-models-secret-code">{c.api_key_secret}</code>
                  </td>

                  <td className="admin-td-center">
                    <button
                      type="button"
                      onClick={() => onTestConnection(c)}
                      disabled={isTestingThis || !supported}
                      className="cluv-btn is-outline is-sm admin-btn-compact"
                      title={
                        supported
                          ? 'Tes koneksi live model menggunakan secret di Vault'
                          : 'Provider tidak didukung runtime aktif'
                      }
                    >
                      <Zap size={13} className="cluv-text-gold" aria-hidden="true" />
                      <span>{isTestingThis ? 'Menguji...' : 'Tes Koneksi'}</span>
                    </button>
                  </td>

                  <td className="admin-td-center">
                    {c.is_active ? (
                      <span className="cluv-badge is-teal is-sm">Aktif</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onActivateConfig(c)}
                        disabled={isSaving || !supported}
                        className="cluv-btn is-outline is-sm admin-btn-compact"
                        title={
                          supported
                            ? 'Aktifkan konfigurasi ini'
                            : 'Provider diblokir constraint database'
                        }
                      >
                        Aktifkan
                      </button>
                    )}
                  </td>
                </tr>
              )
            })}

            {configs.length === 0 && !isLoading && (
              <tr>
                <td colSpan={6} className="admin-empty-cell">
                  Belum ada konfigurasi model tersimpan.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}
