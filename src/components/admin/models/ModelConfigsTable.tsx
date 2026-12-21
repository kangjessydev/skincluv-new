import { useMemo } from 'react'
import { Cpu, Zap } from 'lucide-react'
import { Badge, Button, Card, DataTable, type BadgeVariant, type DataTableColumn } from '@/components/ui'
import { cn } from '@/lib/utils'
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

function getProviderVariant(provider: string): BadgeVariant {
  if (provider === 'google') return 'info'
  if (provider === 'anthropic') return 'purple'
  if (provider === 'groq') return 'gold'
  return 'neutral'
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
  const columns = useMemo<readonly DataTableColumn<ModelConfigRecord>[]>(
    () => [
      {
        key: 'feature',
        header: 'Fitur',
        render: (c) => {
          const feature = features.find((f) => f.id === c.feature_id)
          return (
            <div className={cn('space-y-0.5', !c.is_active && 'opacity-70')}>
              <div className="font-semibold text-foreground">{feature?.name ?? c.feature_id}</div>
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                {feature?.slug ?? '-'}
              </code>
            </div>
          )
        },
      },
      {
        key: 'provider',
        header: 'Provider',
        render: (c) => {
          const supported = isSupportedProvider(c.provider)
          return (
            <div className="space-y-1">
              <Badge size="sm" variant={getProviderVariant(c.provider)}>
                {c.provider}
              </Badge>
              {!supported && (
                <div>
                  <Badge size="sm" variant="rose">
                    Legacy (Diblokir)
                  </Badge>
                </div>
              )}
            </div>
          )
        },
      },
      {
        key: 'model',
        header: 'Model & Parameter',
        render: (c) => {
          const params = c.parameters
          return (
            <div className="space-y-1">
              <div className="font-mono text-xs font-semibold text-foreground">{c.model_name}</div>
              <div className="flex flex-wrap items-center gap-1.5">
                {c.provider === 'google' &&
                  (params?.thinking_budget === 0 ? (
                    <Badge size="sm" variant="teal">
                      Thinking: 0 (Cepat)
                    </Badge>
                  ) : params?.thinking_budget !== undefined ? (
                    <Badge size="sm" variant="gold">
                      Thinking: {String(params.thinking_budget)}
                    </Badge>
                  ) : (
                    <Badge size="sm" variant="info">
                      Reasoning Penuh
                    </Badge>
                  ))}
                {params && (
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {params.temperature !== undefined ? `temp=${params.temperature}` : ''}
                    {params.max_tokens !== undefined ? ` max=${params.max_tokens}` : ''}
                    {params.seed !== undefined ? ` seed=${params.seed}` : ''}
                  </span>
                )}
              </div>
            </div>
          )
        },
      },
      {
        key: 'api_key',
        header: 'Kunci API',
        render: (c) => (
          <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-foreground">
            {c.api_key_secret}
          </code>
        ),
      },
      {
        key: 'test',
        header: 'Uji Coba',
        align: 'center',
        className: 'whitespace-nowrap',
        render: (c) => {
          const supported = isSupportedProvider(c.provider)
          const isTestingThis = testingConfigId === c.id
          return (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onTestConnection(c)}
              disabled={isTestingThis || !supported}
              loading={isTestingThis}
              title={
                supported
                  ? 'Tes koneksi model menggunakan Kunci API tersimpan'
                  : 'Provider tidak didukung runtime aktif'
              }
              iconLeft={!isTestingThis ? <Zap className="h-3.5 w-3.5 text-gold" aria-hidden="true" /> : undefined}
            >
              {isTestingThis ? 'Menguji...' : 'Tes Koneksi'}
            </Button>
          )
        },
      },
      {
        key: 'status',
        header: 'Status',
        align: 'center',
        className: 'whitespace-nowrap',
        render: (c) => {
          const supported = isSupportedProvider(c.provider)
          return c.is_active ? (
            <Badge variant="teal" size="sm">
              Aktif
            </Badge>
          ) : (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onActivateConfig(c)}
              disabled={isSaving || !supported}
              title={supported ? 'Aktifkan konfigurasi ini' : 'Provider diblokir sistem'}
            >
              Aktifkan
            </Button>
          )
        },
      },
    ],
    [features, testingConfigId, isSaving, onTestConnection, onActivateConfig]
  )

  return (
    <Card size="none" className="overflow-hidden" aria-label="Konfigurasi model aktif dan tersimpan">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-3.5">
        <div className="flex items-center gap-2">
          <Cpu className="h-[18px] w-[18px] text-primary" aria-hidden="true" />
          <h2 className="text-sm font-bold text-foreground sm:text-base">
            Konfigurasi Model Aktif &amp; Tersimpan
          </h2>
        </div>
        <Badge size="sm" variant="neutral" className="tabular-nums">
          {configs.length} entri konfigurasi
        </Badge>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-border bg-muted/35 px-5 py-2.5 text-xs text-muted-foreground">
        <strong className="text-foreground">Urutan Cadangan Gemini:</strong>
        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-foreground">
          {GEMINI_FLASH_FALLBACKS.map((model, idx) => (
            <span key={model} className="inline-flex items-center gap-1">
              {idx > 0 && <span className="text-muted-foreground">&rarr;</span>}
              <span className="rounded bg-card px-1.5 py-0.5 border border-border">{model}</span>
            </span>
          ))}
        </div>
      </div>

      <div className="p-4">
        <DataTable
          caption="Konfigurasi model AI"
          columns={columns}
          data={configs}
          rowKey={(c) => c.id}
          loading={isLoading && configs.length === 0}
          emptyState="Belum ada konfigurasi model tersimpan."
          mobileCardRender={(c) => {
            const feature = features.find((f) => f.id === c.feature_id)
            const supported = isSupportedProvider(c.provider)
            const isTestingThis = testingConfigId === c.id
            return (
              <div className={cn('space-y-3', !c.is_active && 'opacity-80')}>
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="text-sm font-bold text-foreground">
                      {feature?.name ?? c.feature_id}
                    </div>
                    <div className="font-mono text-xs text-muted-foreground">{c.model_name}</div>
                  </div>
                  <Badge size="sm" variant={getProviderVariant(c.provider)}>
                    {c.provider}
                  </Badge>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px]">
                    {c.api_key_secret}
                  </code>
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isTestingThis || !supported}
                      loading={isTestingThis}
                      onClick={() => onTestConnection(c)}
                    >
                      Tes
                    </Button>
                    {c.is_active ? (
                      <Badge variant="teal" size="sm">
                        Aktif
                      </Badge>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={isSaving || !supported}
                        onClick={() => onActivateConfig(c)}
                      >
                        Aktifkan
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            )
          }}
        />
      </div>
    </Card>
  )
}
