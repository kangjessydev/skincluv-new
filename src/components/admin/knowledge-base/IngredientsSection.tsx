import { useCallback, useMemo } from 'react'
import { Edit2, Search, ShieldCheck, Trash2, X } from 'lucide-react'
import { Badge, Button, Card, DataTable, Input, Select, type BadgeVariant, type DataTableColumn } from '@/components/ui'
import { cn } from '@/lib/utils'
import type { SkincareIngredient } from '@/types/database'
import { INGREDIENT_CATEGORIES, getSafetyBadgeMeta } from './types'

interface IngredientsSectionProps {
  ingredients: SkincareIngredient[]
  isLoading: boolean
  searchQuery: string
  onSearchChange: (value: string) => void
  categoryFilter: string
  onCategoryChange: (value: string) => void
  safetyFilter: string
  onSafetyChange: (value: string) => void
  onEdit: (item: SkincareIngredient) => void
  onRequestDelete: (item: SkincareIngredient) => void
}

function mapBadgeVariant(cls: string): BadgeVariant {
  if (cls.includes('teal')) return 'teal'
  if (cls.includes('gold')) return 'gold'
  if (cls.includes('rose') || cls.includes('danger')) return 'rose'
  return 'neutral'
}

function usageTimeLabel(usageTime: string | null | undefined): string {
  if (usageTime === 'am') return 'Waktu: Pagi (AM)'
  if (usageTime === 'pm') return 'Waktu: Malam (PM)'
  return 'Waktu: AM & PM'
}

export function IngredientsSection({
  ingredients,
  isLoading,
  searchQuery,
  onSearchChange,
  categoryFilter,
  onCategoryChange,
  safetyFilter,
  onSafetyChange,
  onEdit,
  onRequestDelete,
}: IngredientsSectionProps) {
  const renderActions = useCallback(
    (item: SkincareIngredient) => (
      <div className="flex flex-row items-center justify-end gap-1 whitespace-nowrap">
        <Button variant="outline" size="sm" className="px-2.5" onClick={() => onEdit(item)} iconLeft={<Edit2 className="h-3 w-3" aria-hidden="true" />}>
          Edit
        </Button>
        <Button variant="danger-outline" size="icon-sm" onClick={() => onRequestDelete(item)} aria-label={`Hapus bahan ${item.canonical_name}`} title="Hapus bahan">
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
      </div>
    ),
    [onEdit, onRequestDelete]
  )

  const columns = useMemo<readonly DataTableColumn<SkincareIngredient>[]>(
    () => [
      {
        key: 'name',
        header: 'Bahan & INCI',
        className: 'max-w-[180px] 2xl:max-w-[230px] px-2.5',
        render: (item) => (
          <div className="min-w-0 space-y-1">
            <div className="text-sm font-semibold text-foreground">{item.canonical_name}</div>
            {item.inci_name && (
              <div className="truncate text-xs text-muted-foreground">INCI: {item.inci_name}</div>
            )}
            {item.aliases.length > 0 && (
              <div className="truncate text-[11px] text-muted-foreground">
                Alias: {item.aliases.join(', ')}
              </div>
            )}
            {item.description && (
              <div className="max-w-[175px] 2xl:max-w-[220px] text-xs text-muted-foreground line-clamp-2">
                {item.description}
              </div>
            )}
            <div className="flex flex-wrap gap-1 pt-0.5">
              <Badge size="sm" variant="neutral">
                {usageTimeLabel(item.usage_time)}
              </Badge>
              {item.is_banned_substance && (
                <Badge size="sm" variant="rose">
                  Terlarang BPOM
                </Badge>
              )}
              {item.is_drug_only && (
                <Badge size="sm" variant="rose">
                  Obat Keras / Resep
                </Badge>
              )}
              {item.photosensitizing && (
                <Badge size="sm" variant="gold">
                  Fotosensitif UV
                </Badge>
              )}
              {item.pregnancy_safe === false && (
                <Badge size="sm" variant="gold">
                  Hindari Ibu Hamil
                </Badge>
              )}
            </div>
          </div>
        ),
      },
      {
        key: 'category',
        header: 'Kategori',
        align: 'center',
        className: 'px-2',
        render: (item) => (
          <Badge size="sm" variant="neutral">
            {item.category}
          </Badge>
        ),
      },
      {
        key: 'safety',
        header: 'Keamanan',
        align: 'center',
        className: 'px-2',
        render: (item) => {
          const meta = getSafetyBadgeMeta(item.safety_rating)
          return (
            <Badge size="sm" variant={mapBadgeVariant(meta.badgeClass)}>
              {meta.label}
            </Badge>
          )
        },
      },
      {
        key: 'comedo',
        header: 'Komedo',
        align: 'center',
        numeric: true,
        className: 'px-2',
        render: (item) => (
          <span
            className={cn(
              'whitespace-nowrap font-semibold tabular-nums',
              item.comedogenic_rating > 2 ? 'text-destructive' : 'text-foreground'
            )}
          >
            {item.comedogenic_rating}/5
          </span>
        ),
      },
      {
        key: 'count',
        header: 'Deteksi',
        align: 'center',
        numeric: true,
        className: 'px-2',
        render: (item) => (
          <Badge size="sm" variant="neutral" className="tabular-nums">
            {item.occurrence_count}x
          </Badge>
        ),
      },
      {
        key: 'verified',
        header: 'Status',
        align: 'center',
        className: 'px-2',
        render: (item) =>
          item.is_verified ? (
            <Badge size="sm" variant="teal" icon={<ShieldCheck className="h-3 w-3" aria-hidden="true" />}>
              Terverifikasi
            </Badge>
          ) : (
            <Badge size="sm" variant="neutral">
              Auto-Learned
            </Badge>
          ),
      },
      {
        key: 'actions',
        header: 'Aksi',
        align: 'right',
        className: 'whitespace-nowrap px-2',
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
              placeholder="Cari nama bahan, nama INCI, alias, atau deskripsi bahan..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              aria-label="Cari kamus bahan skincare"
              leadingIcon={<Search className="h-4 w-4" />}
              trailingIcon={
                searchQuery ? (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    aria-label="Bersihkan pencarian bahan"
                    className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : undefined
              }
            />
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Select
              value={categoryFilter}
              onChange={(e) => onCategoryChange(e.target.value)}
              aria-label="Filter kategori bahan"
              className="md:w-48"
            >
              <option value="all">Semua Kategori</option>
              {INGREDIENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Select>

            <Select
              value={safetyFilter}
              onChange={(e) => onSafetyChange(e.target.value)}
              aria-label="Filter tingkat keamanan bahan"
              className="md:w-44"
            >
              <option value="all">Semua Rating</option>
              <option value="aman">Ramah / Risiko Rendah</option>
              <option value="hati">Perlu Perhatian</option>
              <option value="hindari">Hindari</option>
            </Select>
          </div>
        </div>
      </Card>

      <DataTable
        caption="Daftar kamus bahan skincare"
        columns={columns}
        data={ingredients}
        rowKey={(item) => item.id}
        loading={isLoading}
        emptyState={
          searchQuery
            ? 'Coba ubah kata kunci atau reset filter pencarian.'
            : 'Tambahkan entri baru atau tunggu hasil pemindaian pengguna.'
        }
        mobileCardRender={(item) => {
          const meta = getSafetyBadgeMeta(item.safety_rating)
          return (
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-sm font-bold text-foreground">{item.canonical_name}</div>
                  {item.inci_name && (
                    <div className="text-xs text-muted-foreground">INCI: {item.inci_name}</div>
                  )}
                </div>
                <Badge size="sm" variant={mapBadgeVariant(meta.badgeClass)}>
                  {meta.label}
                </Badge>
              </div>
              <div className="flex flex-wrap gap-1">
                <Badge size="sm" variant="neutral">
                  {item.category}
                </Badge>
                <Badge size="sm" variant="neutral" className="tabular-nums">
                  Komedo {item.comedogenic_rating}/5
                </Badge>
                <Badge size="sm" variant="neutral" className="tabular-nums">
                  {item.occurrence_count}x
                </Badge>
              </div>
              <div className="flex items-center justify-end gap-1.5">{renderActions(item)}</div>
            </div>
          )
        }}
      />
    </div>
  )
}
