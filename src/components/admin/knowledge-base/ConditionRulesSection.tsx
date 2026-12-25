import { useCallback, useMemo } from 'react'
import { Edit2, Eye, EyeOff, Search, Trash2, X } from 'lucide-react'
import { Badge, Button, Card, DataTable, Input, Select, type BadgeVariant, type DataTableColumn } from '@/components/ui'
import { cn } from '@/lib/utils'
import { getRuleSeverityMeta, type ConditionRule } from './types'

interface ConditionRulesSectionProps {
  rules: ConditionRule[]
  isLoading: boolean
  togglingRuleId: string | null
  searchQuery: string
  onSearchChange: (value: string) => void
  severityFilter: string
  onSeverityChange: (value: string) => void
  onToggleActive: (rule: ConditionRule) => void
  onEdit: (rule: ConditionRule) => void
  onRequestDelete: (rule: ConditionRule) => void
}

function mapBadgeVariant(cls: string): BadgeVariant {
  if (cls.includes('teal')) return 'teal'
  if (cls.includes('gold')) return 'gold'
  if (cls.includes('rose') || cls.includes('danger')) return 'rose'
  return 'neutral'
}

export function ConditionRulesSection({
  rules,
  isLoading,
  togglingRuleId,
  searchQuery,
  onSearchChange,
  severityFilter,
  onSeverityChange,
  onToggleActive,
  onEdit,
  onRequestDelete,
}: ConditionRulesSectionProps) {
  const renderActions = useCallback(
    (rule: ConditionRule) => {
      const isToggling = togglingRuleId === rule.id
      return (
        <div className="flex flex-row items-center justify-end gap-1.5 whitespace-nowrap">
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => onToggleActive(rule)}
            disabled={isToggling}
            title={rule.is_active ? 'Nonaktifkan aturan' : 'Aktifkan aturan'}
            aria-label={
              rule.is_active
                ? `Nonaktifkan aturan ${rule.condition_flag}`
                : `Aktifkan aturan ${rule.condition_flag}`
            }
          >
            {rule.is_active ? (
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onEdit(rule)}
            iconLeft={<Edit2 className="h-3 w-3" aria-hidden="true" />}
          >
            Edit
          </Button>
          <Button
            variant="danger-outline"
            size="icon-sm"
            onClick={() => onRequestDelete(rule)}
            aria-label={`Hapus aturan ${rule.condition_flag} ${rule.ingredient_category}`}
            title="Hapus aturan"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </div>
      )
    },
    [togglingRuleId, onToggleActive, onEdit, onRequestDelete]
  )

  const columns = useMemo<readonly DataTableColumn<ConditionRule>[]>(
    () => [
      {
        key: 'flag',
        header: 'Flag Kondisi & Kategori Bahan',
        render: (rule) => (
          <div className={cn('space-y-1', !rule.is_active && 'opacity-60')}>
            <div className="flex flex-wrap gap-1">
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] font-semibold text-foreground">
                {rule.condition_flag}
              </code>
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] font-semibold text-foreground">
                {rule.ingredient_category}
              </code>
            </div>
            {rule.source_ref && (
              <div className="text-[11px] text-muted-foreground">Sumber: {rule.source_ref}</div>
            )}
          </div>
        ),
      },
      {
        key: 'severity',
        header: 'Tingkat Guardrail',
        align: 'center',
        render: (rule) => {
          const meta = getRuleSeverityMeta(rule.severity)
          return (
            <Badge size="sm" variant={mapBadgeVariant(meta.badgeClass)}>
              {meta.label}
            </Badge>
          )
        },
      },
      {
        key: 'risk',
        header: 'Judul Risiko & Alternatif',
        render: (rule) => (
          <div className={cn('space-y-1', !rule.is_active && 'opacity-60')}>
            <div className="font-semibold text-foreground">{rule.risk_title}</div>
            <div className="max-w-md text-xs text-muted-foreground" title={rule.clinical_rationale}>
              {rule.clinical_rationale}
            </div>
            {rule.safe_alternative && (
              <div className="text-[11px] text-muted-foreground" title={rule.safe_alternative}>
                Alternatif lembut: {rule.safe_alternative}
              </div>
            )}
          </div>
        ),
      },
      {
        key: 'status',
        header: 'Status',
        align: 'center',
        render: (rule) => (
          <Badge size="sm" variant={rule.is_active ? 'teal' : 'neutral'}>
            {rule.is_active ? 'Aktif' : 'Nonaktif'}
          </Badge>
        ),
      },
      {
        key: 'actions',
        header: 'Aksi',
        align: 'right',
        className: 'whitespace-nowrap',
        render: renderActions,
      },
    ],
    [renderActions]
  )

  return (
    <div className="space-y-4">
      <Card size="sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="min-w-0 flex-1">
            <Input
              type="text"
              placeholder="Cari flag kondisi kulit, kategori bahan, atau judul risiko..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              aria-label="Cari aturan kondisi kulit"
              leadingIcon={<Search className="h-4 w-4" />}
              trailingIcon={
                searchQuery ? (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    aria-label="Bersihkan pencarian aturan"
                    className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : undefined
              }
            />
          </div>

          <Select
            value={severityFilter}
            onChange={(e) => onSeverityChange(e.target.value)}
            aria-label="Filter keparahan aturan kondisi"
            className="md:w-56"
          >
            <option value="all">Semua Tingkat Aturan</option>
            <option value="forbidden_absolute">Dilarang Mutlak</option>
            <option value="forbidden_temporarily">Tunda Sementara</option>
            <option value="caution">Perlu Perhatian</option>
          </Select>
        </div>
      </Card>

      <DataTable
        caption="Aturan kondisi kulit"
        columns={columns}
        data={rules}
        rowKey={(rule) => rule.id}
        loading={isLoading}
        emptyState="Tambahkan pemetaan kondisi kulit × kategori bahan untuk engine deterministik."
        mobileCardRender={(rule) => {
          const meta = getRuleSeverityMeta(rule.severity)
          return (
            <div className={cn('space-y-2.5', !rule.is_active && 'opacity-70')}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex flex-wrap gap-1">
                  <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] font-semibold">
                    {rule.condition_flag}
                  </code>
                  <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] font-semibold">
                    {rule.ingredient_category}
                  </code>
                </div>
                <Badge size="sm" variant={mapBadgeVariant(meta.badgeClass)}>
                  {meta.label}
                </Badge>
              </div>
              <div className="text-xs font-semibold text-foreground">{rule.risk_title}</div>
              <div className="flex items-center justify-between gap-2">
                <Badge size="sm" variant={rule.is_active ? 'teal' : 'neutral'}>
                  {rule.is_active ? 'Aktif' : 'Nonaktif'}
                </Badge>
                {renderActions(rule)}
              </div>
            </div>
          )
        }}
      />
    </div>
  )
}
