import { useCallback, useMemo } from 'react'
import { Edit2, Search, ShieldCheck, Trash2, X } from 'lucide-react'
import { Badge, Button, Card, DataTable, Input, Select, type BadgeVariant, type DataTableColumn } from '@/components/ui'
import { formatWibShortDate } from '@/utils/ledgerFormatters'
import { getInteractionSeverityMeta, type IngredientInteraction } from './types'

interface InteractionsSectionProps {
  interactions: IngredientInteraction[]
  isLoading: boolean
  searchQuery: string
  onSearchChange: (value: string) => void
  severityFilter: string
  onSeverityChange: (value: string) => void
  onEdit: (item: IngredientInteraction) => void
  onRequestDelete: (item: IngredientInteraction) => void
}

function mapBadgeVariant(cls: string): BadgeVariant {
  if (cls.includes('teal')) return 'teal'
  if (cls.includes('gold')) return 'gold'
  if (cls.includes('rose') || cls.includes('danger')) return 'rose'
  return 'neutral'
}

export function InteractionsSection({
  interactions,
  isLoading,
  searchQuery,
  onSearchChange,
  severityFilter,
  onSeverityChange,
  onEdit,
  onRequestDelete,
}: InteractionsSectionProps) {
  const renderActions = useCallback(
    (item: IngredientInteraction) => (
      <div className="flex flex-row items-center justify-end gap-1.5 whitespace-nowrap">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onEdit(item)}
          iconLeft={<Edit2 className="h-3 w-3" aria-hidden="true" />}
        >
          Edit
        </Button>
        <Button
          variant="danger-outline"
          size="icon-sm"
          onClick={() => onRequestDelete(item)}
          aria-label={`Hapus interaksi ${item.ingredient_a} dan ${item.ingredient_b}`}
          title="Hapus interaksi"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
      </div>
    ),
    [onEdit, onRequestDelete]
  )

  const columns = useMemo<readonly DataTableColumn<IngredientInteraction>[]>(
    () => [
      {
        key: 'pair',
        header: 'Pasangan Bahan',
        render: (item) => (
          <div className="space-y-1">
            <div className="font-semibold text-foreground">
              {item.ingredient_a} × {item.ingredient_b}
            </div>
            {item.bpom_warning && (
              <Badge size="sm" variant="gold">
                Ada Catatan BPOM
              </Badge>
            )}
          </div>
        ),
      },
      {
        key: 'severity',
        header: 'Tingkat',
        align: 'center',
        render: (item) => {
          const meta = getInteractionSeverityMeta(item.severity)
          return (
            <Badge size="sm" variant={mapBadgeVariant(meta.badgeClass)}>
              {meta.label}
            </Badge>
          )
        },
      },
      {
        key: 'risk',
        header: 'Judul Risiko & Panduan Layering',
        render: (item) => (
          <div className="space-y-1">
            <div className="font-semibold text-foreground">{item.risk_title}</div>
            <div className="max-w-md text-xs text-muted-foreground" title={item.risk_description}>
              {item.risk_description}
            </div>
            <div className="text-[11px] text-muted-foreground" title={item.clinical_action}>
              Tindakan: {item.clinical_action}
            </div>
          </div>
        ),
      },
      {
        key: 'verified',
        header: 'Verifikasi',
        align: 'center',
        render: (item) =>
          item.is_verified ? (
            <Badge
              size="sm"
              variant="teal"
              icon={<ShieldCheck className="h-3 w-3" aria-hidden="true" />}
            >
              Terverifikasi
            </Badge>
          ) : (
            <Badge size="sm" variant="neutral">
              Draft
            </Badge>
          ),
      },
      {
        key: 'updated_at',
        header: 'Diperbarui (WIB)',
        numeric: true,
        className: 'text-xs text-muted-foreground whitespace-nowrap',
        render: (item) => formatWibShortDate(item.updated_at),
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
              placeholder="Cari pasangan bahan aktif, judul risiko, atau deskripsi..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              aria-label="Cari matriks interaksi bahan"
              leadingIcon={<Search className="h-4 w-4" />}
              trailingIcon={
                searchQuery ? (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    aria-label="Bersihkan pencarian interaksi"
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
            aria-label="Filter tingkat keparahan interaksi"
            className="md:w-64"
          >
            <option value="all">Semua Tingkat Interaksi</option>
            <option value="fatal">Kontraindikasi Berat (fatal)</option>
            <option value="caution">Perlu Jeda (caution)</option>
            <option value="synergistic">Sinergis (synergistic)</option>
          </Select>
        </div>
      </Card>

      <DataTable
        caption="Matriks interaksi bahan"
        columns={columns}
        data={interactions}
        rowKey={(item) => item.id}
        loading={isLoading}
        emptyState="Tambahkan pasangan bahan baru untuk memperkuat guardrail deterministik."
        mobileCardRender={(item) => {
          const meta = getInteractionSeverityMeta(item.severity)
          return (
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="text-sm font-bold text-foreground">
                  {item.ingredient_a} × {item.ingredient_b}
                </div>
                <Badge size="sm" variant={mapBadgeVariant(meta.badgeClass)}>
                  {meta.label}
                </Badge>
              </div>
              <div className="text-xs font-semibold text-foreground">{item.risk_title}</div>
              <p className="text-xs text-muted-foreground">{item.risk_description}</p>
              <div className="flex items-center justify-end gap-1.5">{renderActions(item)}</div>
            </div>
          )
        }}
      />
    </div>
  )
}
