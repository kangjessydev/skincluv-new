// src/components/ingredient-scan/IngredientFilterableList.tsx
// Stage 3 filterable breakdown viewer (Chips vs Detail List) & /chatbot CTA footer.

import {
  AlertCircle,
  CheckCircle2,
  Filter,
  LayoutGrid,
  ListFilter,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import { Badge, Button, Card, Input } from '@/components/ui'
import { cn } from '@/lib/utils'
import type { BadgeFilter, IngredientItem } from '@/utils/ingredientScanHelpers'

export interface IngredientFilterableListProps {
  productName?: string
  counts: {
    total: number
    safe: number
    caution: number
    avoid: number
  }
  filterBadge: BadgeFilter
  onChangeFilter: (next: BadgeFilter) => void
  searchQuery: string
  onChangeSearch: (next: string) => void
  viewMode: 'chips' | 'cards'
  onChangeViewMode: (next: 'chips' | 'cards') => void
  filteredIngredients: IngredientItem[]
  onResetFlow: () => void
}

function getComedoVariant(score: number) {
  if (score <= 1) return 'success' as const
  if (score <= 3) return 'gold' as const
  return 'destructive' as const
}

function getBadgeVariant(badge: IngredientItem['badge']) {
  if (badge === 'aman') return 'brand' as const
  if (badge === 'hindari') return 'destructive' as const
  return 'gold' as const
}

export function IngredientFilterableList({
  productName,
  counts,
  filterBadge,
  onChangeFilter,
  searchQuery,
  onChangeSearch,
  viewMode,
  onChangeViewMode,
  filteredIngredients,
  onResetFlow,
}: IngredientFilterableListProps) {
  const emptySearchState = (
    <Card size="sm" className="text-center text-sm text-muted-foreground">
      Tidak ada bahan yang cocok dengan pencarian &ldquo;<strong>{searchQuery}</strong>&rdquo;.
    </Card>
  )

  const filters: { value: BadgeFilter; label: string; show: boolean }[] = [
    { value: 'all', label: `Semua (${counts.total})`, show: true },
    { value: 'aman', label: `Risiko Rendah (${counts.safe})`, show: true },
    { value: 'hati', label: `Perhatian (${counts.caution})`, show: counts.caution > 0 },
    { value: 'hindari', label: `Hindari (${counts.avoid})`, show: counts.avoid > 0 },
  ]

  return (
    <div className="flex flex-col gap-4">
      <Card size="sm" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground tabular-nums">
            <Filter className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Filter ({counts.total} Bahan):</span>
          </div>

          <div className="flex flex-wrap gap-1.5 tabular-nums">
            {filters
              .filter((f) => f.show)
              .map((f) => (
                <button
                  key={f.value}
                  type="button"
                  onClick={() => onChangeFilter(f.value)}
                  className={cn(
                    'min-h-8.5 rounded-full border px-3 text-xs font-semibold transition-colors cursor-pointer',
                    filterBadge === f.value
                      ? 'border-brand-line bg-brand-soft text-brand-foreground'
                      : 'border-border bg-card text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                  )}
                >
                  {f.label}
                </button>
              ))}
          </div>

          <div className="inline-flex items-center gap-1 rounded-xl border border-border bg-muted/60 p-1">
            <Button
              variant={viewMode === 'chips' ? 'primary' : 'ghost'}
              size="sm"
              iconLeft={<LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={() => onChangeViewMode('chips')}
              title="Tampilan Ringkas (Chips)"
            >
              Ringkas
            </Button>
            <Button
              variant={viewMode === 'cards' ? 'primary' : 'ghost'}
              size="sm"
              iconLeft={<ListFilter className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={() => onChangeViewMode('cards')}
              title="Tampilan Detail (Kartu)"
            >
              Detail
            </Button>
          </div>
        </div>

        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="text"
            value={searchQuery}
            onChange={(e) => onChangeSearch(e.target.value)}
            placeholder="Cari bahan spesifik (misal: Niacinamide, Paraben, Alcohol)…"
            className="pr-9 pl-9"
            aria-label="Cari bahan spesifik"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onChangeSearch('')}
              aria-label="Reset pencarian"
              className="absolute top-1/2 right-2.5 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </Card>

      {viewMode === 'chips' ? (
        <div className="space-y-2">
          {filteredIngredients.length === 0 ? (
            emptySearchState
          ) : (
            <div className="flex flex-wrap gap-2">
              {filteredIngredients.map((ing, idx) => (
                <div
                  key={`${ing.name}-${idx}`}
                  title={`${ing.name} — ${ing.badgeLabel}${ing.function ? `: ${ing.function}` : ''}`}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold',
                    ing.badge === 'aman'
                      ? 'border-brand-line bg-brand-soft text-brand-foreground'
                      : ing.badge === 'hindari'
                        ? 'border-destructive/25 bg-danger-soft text-destructive'
                        : 'border-gold-line bg-gold-soft text-gold'
                  )}
                >
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" aria-hidden="true" />
                  <span>{ing.name}</span>
                  {typeof ing.comedogenic_score === 'number' && ing.comedogenic_score > 0 && (
                    <span className="rounded-full bg-card/80 px-1.5 py-0.5 text-[10px] font-bold tabular-nums">
                      {ing.comedogenic_score}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
          <p className="text-xs text-muted-foreground tabular-nums">
            Menampilkan mode ringkas ({filteredIngredients.length} bahan). Klik tombol{' '}
            <b>Detail</b> di atas untuk membaca fungsi lengkap per bahan.
          </p>
        </div>
      ) : filteredIngredients.length === 0 ? (
        emptySearchState
      ) : (
        <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
          {filteredIngredients.map((ing, idx) => (
            <div key={`${ing.name}-${idx}`} className="space-y-2 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-sm font-bold text-foreground">{ing.name}</h4>
                    {ing.is_hero_active && (
                      <Badge variant="brand" size="sm">
                        Hero Active
                      </Badge>
                    )}
                  </div>
                  {ing.is_drug_or_banned && (
                    <Badge variant="destructive" size="sm">
                      Indikasi Zat Terbatas / Obat Keras (Estimasi AI)
                    </Badge>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {typeof ing.comedogenic_score === 'number' && ing.comedogenic_score > 0 && (
                    <Badge
                      variant={getComedoVariant(ing.comedogenic_score)}
                      size="sm"
                      className="tabular-nums"
                    >
                      Pori: {ing.comedogenic_score}
                    </Badge>
                  )}
                  <Badge variant={getBadgeVariant(ing.badge)} size="sm">
                    {ing.badgeLabel}
                  </Badge>
                </div>
              </div>

              {ing.function ? (
                <p className="text-sm leading-relaxed text-foreground/85">{ing.function}</p>
              ) : (
                <p className="text-xs italic text-muted-foreground">
                  Bahan pelarut atau penstabil formula.
                </p>
              )}

              {ing.skinType && (
                <div className="flex flex-wrap gap-1.5 text-xs">
                  <b className="text-foreground">Cocok untuk:</b>
                  <span className="text-muted-foreground">{ing.skinType}</span>
                </div>
              )}

              {ing.interaction && (
                <div className="flex flex-wrap gap-1.5 text-xs">
                  <b className="text-foreground">Interaksi:</b>
                  <span className="text-muted-foreground">{ing.interaction}</span>
                </div>
              )}

              {ing.personal?.text && (
                <div
                  className={cn(
                    'flex items-start gap-2 rounded-xl border px-3 py-2 text-xs',
                    ing.personal.ok
                      ? 'border-brand-line bg-brand-soft/60 text-brand-foreground'
                      : 'border-destructive/25 bg-danger-soft text-destructive'
                  )}
                >
                  {ing.personal.ok ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>{ing.personal.text}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-2.5 pt-1 sm:flex-row sm:items-center">
        <Button
          variant="outline"
          size="md"
          className="sm:flex-1"
          iconLeft={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
          onClick={onResetFlow}
        >
          Scan Produk Lain
        </Button>
        <Button
          variant="primary"
          size="md"
          className="sm:flex-[2]"
          iconLeft={<Sparkles className="h-4 w-4" aria-hidden="true" />}
          to={`/chatbot?initialPrompt=${encodeURIComponent(
            `Halo Skinsistant! Saya baru saja mengecek produk "${productName || 'skincare'}". Apakah produk ini cocok dikombinasikan dengan kondisi kulit dan rutinitas harian saya?`
          )}`}
        >
          Diskusikan dengan Skinsistant AI
        </Button>
      </div>
    </div>
  )
}
