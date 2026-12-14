import { AlertCircle, CheckCircle2, Clock, X } from 'lucide-react'
import type { ModelTestResult } from './types'

interface ModelTestResultBannerProps {
  testResult: ModelTestResult | null
  onDismiss: () => void
}

export function ModelTestResultBanner({ testResult, onDismiss }: ModelTestResultBannerProps) {
  if (!testResult) return null

  const isFast = testResult.latency_ms !== undefined && testResult.latency_ms < 600

  return (
    <section
      className={`admin-models-test-banner ${testResult.success ? 'is-success' : 'is-error'}`}
      aria-live="polite"
      aria-label="Hasil tes koneksi model"
    >
      <button
        type="button"
        onClick={onDismiss}
        className="admin-models-test-close-btn"
        aria-label="Tutup hasil tes koneksi"
        title="Tutup notifikasi"
      >
        <X size={16} aria-hidden="true" />
      </button>

      <div className="admin-models-test-content">
        {testResult.success ? (
          <CheckCircle2
            size={22}
            className="admin-models-test-icon is-success"
            aria-hidden="true"
          />
        ) : (
          <AlertCircle
            size={22}
            className="admin-models-test-icon is-error"
            aria-hidden="true"
          />
        )}

        <div className="admin-models-test-body">
          <div className="admin-models-test-meta">
            <span
              className={`admin-models-test-heading ${testResult.success ? 'is-success' : 'is-error'}`}
            >
              {testResult.success ? 'Tes Koneksi Model AI Berhasil!' : 'Tes Koneksi Gagal!'}
            </span>

            {testResult.latency_ms !== undefined && (
              <span
                className={`admin-models-latency-pill cluv-tabular-nums ${
                  isFast ? 'is-fast' : 'is-slow'
                }`}
              >
                <Clock size={12} aria-hidden="true" />
                {testResult.latency_ms} ms
              </span>
            )}

            {testResult.tokens_used !== undefined && (
              <span className="admin-models-tokens-pill cluv-tabular-nums">
                {testResult.tokens_used} tokens
              </span>
            )}
          </div>

          {testResult.success ? (
            <div className="admin-models-test-success-wrap">
              <p className="admin-models-test-msg">
                Model <strong>{testResult.model_name}</strong> via{' '}
                <strong>{testResult.provider?.toUpperCase()}</strong> merespons dengan sukses:
              </p>
              <blockquote className="admin-models-test-quote">
                &ldquo;{testResult.output}&rdquo;
              </blockquote>
            </div>
          ) : (
            <div className="admin-models-test-err-wrap">
              <p className="admin-models-test-err">{testResult.error}</p>
              <p className="admin-models-test-tip">
                Tips: Pastikan nama model valid untuk provider tersebut dan API Key di Vault masih
                aktif.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
