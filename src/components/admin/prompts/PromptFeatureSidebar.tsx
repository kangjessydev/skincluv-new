import { Badge, Card } from '@/components/ui'
import { cn } from '@/lib/utils'
import type { PromptFeatureItem, PromptVersionRecord } from './types'

interface PromptFeatureSidebarProps {
  features: PromptFeatureItem[]
  activePrompts: Record<string, PromptVersionRecord>
  selectedFeatureId: string | null
  onSelectFeature: (featureId: string) => void
}

export function PromptFeatureSidebar({
  features,
  activePrompts,
  selectedFeatureId,
  onSelectFeature,
}: PromptFeatureSidebarProps) {
  return (
    <Card
      size="none"
      className="overflow-hidden"
      role="complementary"
      aria-label="Daftar fitur AI terkonfigurasi"
    >
      <div className="border-b border-border bg-muted/45 px-4 py-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
        Daftar Fitur AI ({features.length})
      </div>

      <div className="flex flex-col divide-y divide-border/70">
        {features.map((f) => {
          const isSelected = selectedFeatureId === f.id
          const activeVer = activePrompts[f.id]

          return (
            <button
              key={f.id}
              type="button"
              aria-current={isSelected ? 'true' : undefined}
              onClick={() => onSelectFeature(f.id)}
              className={cn(
                'flex w-full cursor-pointer flex-col gap-1 px-4 py-3 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
                isSelected ? 'bg-brand-soft/70' : 'bg-card hover:bg-muted/50'
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    'truncate text-sm font-semibold',
                    isSelected ? 'text-brand-foreground' : 'text-foreground'
                  )}
                >
                  {f.name}
                </span>
                {activeVer && (
                  <Badge size="sm" variant={isSelected ? 'teal' : 'neutral'} className="tabular-nums">
                    v{activeVer.version}
                  </Badge>
                )}
              </div>
              <span className="truncate font-mono text-[11px] text-muted-foreground">{f.slug}</span>
            </button>
          )
        })}
      </div>
    </Card>
  )
}
