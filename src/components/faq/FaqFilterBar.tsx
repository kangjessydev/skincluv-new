// src/components/faq/FaqFilterBar.tsx
// Pencarian desktop/mobile, Quick Topic Chips & tab/BottomSheet kategori untuk FaqPage.

import { Check, Filter, Search, SlidersHorizontal, X } from 'lucide-react'
import { Badge, BottomSheet, Card, Input } from '@/components/ui'
import {
  CATEGORY_TABS,
  QUICK_SEARCH_CHIPS,
  type FaqCategoryKey,
  type FaqItem,
} from '@/components/faq/appFaqData'
import { cn } from '@/lib/utils'

interface FaqFilterBarProps {
  faqItems: FaqItem[]
  activeCategory: FaqCategoryKey
  searchQuery: string
  isFilterSheetOpen: boolean
  onSearchChange: (val: string) => void
  onSelectCategory: (cat: FaqCategoryKey) => void
  onSelectQuickChip: (query: string) => void
  onOpenFilterSheet: () => void
  onCloseFilterSheet: () => void
}

export function FaqFilterBar({
  faqItems,
  activeCategory,
  searchQuery,
  isFilterSheetOpen,
  onSearchChange,
  onSelectCategory,
  onSelectQuickChip,
  onOpenFilterSheet,
  onCloseFilterSheet,
}: FaqFilterBarProps) {
  const activeCategoryOption =
    CATEGORY_TABS.find((t) => t.key === activeCategory) || CATEGORY_TABS[0]

  const getCategoryCount = (key: FaqCategoryKey) =>
    key === 'all' ? faqItems.length : faqItems.filter((f) => f.category === key).length

  return (
    <>
      {/* Desktop Search & Quick Topic Chips */}
      <Card className="mb-5 hidden space-y-3 md:block">
        <Input
          type="text"
          aria-label="Cari pertanyaan FAQ"
          placeholder="Cari kendala atau pertanyaan... (contoh: refund, auto debit, scan ditolak, kuota)"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          leadingIcon={<Search className="h-4 w-4" />}
          trailingIcon={
            searchQuery ? (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                title="Hapus pencarian"
                aria-label="Hapus pencarian"
                className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : undefined
          }
        />

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-bold text-muted-foreground">
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            Topik Hangat:
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {QUICK_SEARCH_CHIPS.map((chip) => {
              const isActive = searchQuery.toLowerCase() === chip.query.toLowerCase()
              return (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => onSelectQuickChip(chip.query)}
                  className={cn(
                    'inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    isActive
                      ? 'border-brand-line bg-brand-soft text-brand-foreground'
                      : 'border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                >
                  {chip.icon}
                  <span>{chip.label}</span>
                </button>
              )
            })}
          </div>
        </div>
      </Card>

      {/* Desktop Category Tabs */}
      <div
        className="mb-5 hidden w-full items-center gap-1.5 overflow-x-auto rounded-2xl border border-border bg-muted/50 p-1.5 md:flex"
        role="tablist"
        aria-label="Kategori FAQ"
      >
        {CATEGORY_TABS.map((tab) => {
          const isActive = activeCategory === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectCategory(tab.key)}
              className={cn(
                'inline-flex flex-1 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold transition-[background-color,color,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                isActive
                  ? 'bg-card text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {tab.icon}
              <span>{tab.label}</span>
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums',
                  isActive ? 'bg-brand-soft text-brand-foreground' : 'bg-muted text-muted-foreground'
                )}
              >
                {getCategoryCount(tab.key)}
              </span>
            </button>
          )
        })}
      </div>

      {/* Mobile Search + Filter Trigger + Quick Chips */}
      <div className="mb-4 space-y-3 md:hidden">
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <Input
              type="text"
              aria-label="Cari pertanyaan FAQ"
              placeholder="Cari pertanyaan FAQ..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              leadingIcon={<Search className="h-4 w-4" />}
              trailingIcon={
                searchQuery ? (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    aria-label="Bersihkan pencarian"
                    className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : undefined
              }
            />
          </div>

          <button
            type="button"
            onClick={onOpenFilterSheet}
            aria-label={`Filter topik FAQ: ${activeCategoryOption.label}`}
            title={`Filter: ${activeCategoryOption.label}`}
            className={cn(
              'relative inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-xl border px-3 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              activeCategory !== 'all'
                ? 'border-brand-line bg-brand-soft text-brand-foreground'
                : 'border-border bg-card text-foreground hover:bg-muted'
            )}
          >
            <Filter className="h-4 w-4" aria-hidden="true" />
            {activeCategory !== 'all' && (
              <span className="text-[11px] font-bold tabular-nums">
                {getCategoryCount(activeCategory)}
              </span>
            )}
          </button>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {QUICK_SEARCH_CHIPS.map((chip) => {
            const isActive = searchQuery.toLowerCase() === chip.query.toLowerCase()
            return (
              <button
                key={chip.label}
                type="button"
                onClick={() => onSelectQuickChip(chip.query)}
                className={cn(
                  'inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  isActive
                    ? 'border-brand-line bg-brand-soft text-brand-foreground'
                    : 'border-border bg-card text-muted-foreground hover:bg-muted'
                )}
              >
                {chip.icon}
                <span>{chip.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Mobile Category BottomSheet */}
      <BottomSheet
        isOpen={isFilterSheetOpen}
        onClose={onCloseFilterSheet}
        title="Pilih Kategori Bantuan"
        subtitle="Pilih kategori pertanyaan yang ingin kamu telusuri"
      >
        <div className="flex flex-col gap-2 py-2">
          {CATEGORY_TABS.map((tab) => {
            const isSelected = activeCategory === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  onSelectCategory(tab.key)
                  onCloseFilterSheet()
                }}
                className={cn(
                  'flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border p-3 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  isSelected
                    ? 'border-brand-line bg-brand-soft/60 text-foreground'
                    : 'border-border bg-card text-foreground hover:bg-muted/60'
                )}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={cn(
                      'flex h-8 w-8 items-center justify-center rounded-lg',
                      isSelected ? 'bg-card text-primary shadow-xs' : 'bg-muted text-muted-foreground'
                    )}
                  >
                    {tab.icon}
                  </div>
                  <span className="text-sm font-bold">{tab.label}</span>
                </div>

                <div className="flex items-center gap-2">
                  <Badge variant={isSelected ? 'teal' : 'slate'} size="sm" className="tabular-nums">
                    {getCategoryCount(tab.key)}
                  </Badge>
                  {isSelected && <Check className="h-4 w-4 text-primary" aria-hidden="true" />}
                </div>
              </button>
            )
          })}
        </div>
      </BottomSheet>
    </>
  )
}
