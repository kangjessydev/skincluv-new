import { AlertCircle, CheckCircle2, Clock, X } from 'lucide-react'
import { Badge } from '@/components/ui'
import { cn } from '@/lib/utils'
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
      aria-live="polite"
      aria-label="Hasil tes koneksi model"
      className={cn(
        'relative rounded-2xl border p-4 pr-12',
        testResult.success
          ? 'border-brand-line bg-brand-soft/70'
          : 'border-destructive/30 bg-danger-soft'
      )}
    >
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Tutup hasil tes koneksi"
        title="Tutup notifikasi"
        className="absolute top-3 right-3 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground hover:bg-foreground/10 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>

      <div className="flex items-start gap-3">
        {testResult.success ? (
          <CheckCircle2
            className="mt-0.5 h-5 w-5 shrink-0 text-brand-foreground"
            aria-hidden="true"
          />
        ) : (
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" aria-hidden="true" />
        )}

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                'text-sm font-bold',
                testResult.success ? 'text-brand-foreground' : 'text-destructive'
              )}
            >
              {testResult.success ? 'Tes Koneksi Model AI Berhasil!' : 'Tes Koneksi Gagal!'}
            </span>

            {testResult.latency_ms !== undefined && (
              <Badge
                size="sm"
                variant={isFast ? 'teal' : 'gold'}
                className="tabular-nums"
                icon={<Clock className="h-3 w-3" aria-hidden="true" />}
              >
                {testResult.latency_ms} ms
              </Badge>
            )}

            {testResult.tokens_used !== undefined && (
              <Badge size="sm" variant="neutral" className="tabular-nums">
                {testResult.tokens_used} tokens
              </Badge>
            )}
          </div>

          {testResult.success ? (
            <div className="space-y-1.5 text-xs text-foreground">
              <p>
                Model <strong>{testResult.model_name}</strong> via{' '}
                <strong>{testResult.provider?.toUpperCase()}</strong> merespons dengan sukses:
              </p>
              <blockquote className="rounded-lg border border-brand-line/70 bg-card px-3 py-2 italic text-foreground">
                &ldquo;{testResult.output}&rdquo;
              </blockquote>
            </div>
          ) : (
            <div className="space-y-1 text-xs">
              <p className="font-medium text-destructive">{testResult.error}</p>
              <p className="text-muted-foreground">
                Tips: Pastikan nama model valid untuk provider tersebut dan Kunci API di server
                masih aktif.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
