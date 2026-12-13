// src/components/faq/FaqFilterBar.tsx
// Pencarian desktop/mobile, Quick Topic Chips & tab/BottomSheet kategori untuk AppFaqPage.

import { Check, Filter, Search, SlidersHorizontal, X } from 'lucide-react'
import { BottomSheet } from '@/components/ui'
import {
  CATEGORY_TABS,
  QUICK_SEARCH_CHIPS,
  type FaqCategoryKey,
  type FaqItem,
} from '@/components/faq/appFaqData'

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
      <div className="cluv-hide-mobile cluv-card cluv-mb-5">
        <div className="cluv-field cluv-mb-3">
          <div className="cluv-input-wrap has-leading-icon has-trailing-icon">
            <Search size={18} className="cluv-input-icon is-leading" />
            <input
              type="text"
              className="cluv-input"
              aria-label="Cari pertanyaan FAQ"
              placeholder="Cari kendala atau pertanyaan... (contoh: refund, auto debit, scan ditolak, kuota)"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                className="cluv-input-icon is-trailing"
                onClick={() => onSearchChange('')}
                title="Hapus pencarian"
                aria-label="Hapus pencarian"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </div>

        <div className="cluv-flex-row cluv-items-center cluv-gap-2 cluv-flex-wrap">
          <span className="cluv-micro cluv-font-bold cluv-text-muted cluv-flex-row cluv-items-center cluv-gap-1">
            <SlidersHorizontal size={13} />
            Topik Hangat:
          </span>
          <div className="cluv-chip-group cluv-flex-1">
            {QUICK_SEARCH_CHIPS.map((chip) => {
              const isActive = searchQuery.toLowerCase() === chip.query.toLowerCase()
              return (
                <button
                  key={chip.label}
                  type="button"
                  className={`cluv-chip is-pill ${isActive ? 'is-active' : ''}`}
                  onClick={() => onSelectQuickChip(chip.query)}
                >
                  {chip.icon}
                  <span>{chip.label}</span>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Desktop Category Tabs */}
      <div
        className="cluv-hide-mobile cluv-tabs cluv-mb-5 cluv-w-full"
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
              className={`cluv-tab-btn ${isActive ? 'is-active' : ''}`}
              onClick={() => onSelectCategory(tab.key)}
            >
              <span className="cluv-flex-row cluv-items-center cluv-gap-1.5">
                {tab.icon}
                <span>{tab.label}</span>
              </span>
              <span className="cluv-tab-badge cluv-tabular-nums">{getCategoryCount(tab.key)}</span>
            </button>
          )
        })}
      </div>

      {/* Mobile Search + Filter Trigger + Quick Chips */}
      <div className="cluv-hide-desktop cluv-mb-4">
        <div className="cluv-feed-filter-bar">
          <div className="cluv-feed-search-wrap">
            <Search size={14} className="cluv-feed-search-icon" />
            <input
              type="text"
              className="cluv-feed-search-input"
              aria-label="Cari pertanyaan FAQ"
              placeholder="Cari pertanyaan FAQ..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                className="cluv-feed-search-clear"
                onClick={() => onSearchChange('')}
                aria-label="Bersihkan pencarian"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <div className="cluv-filter-dropdown-wrap cluv-w-auto">
            <button
              type="button"
              className={`cluv-filter-trigger-btn ${activeCategory !== 'all' ? 'is-active' : ''}`}
              onClick={onOpenFilterSheet}
              aria-label={`Filter topik FAQ: ${activeCategoryOption.label}`}
              title={`Filter: ${activeCategoryOption.label}`}
            >
              <Filter size={15} className={activeCategory !== 'all' ? 'cluv-text-teal' : ''} />
              {activeCategory !== 'all' && (
                <span className="cluv-filter-badge-count cluv-tabular-nums">
                  {getCategoryCount(activeCategory)}
                </span>
              )}
            </button>
          </div>
        </div>

        <div className="cluv-faq-chip-rail cluv-mt-3">
          {QUICK_SEARCH_CHIPS.map((chip) => {
            const isActive = searchQuery.toLowerCase() === chip.query.toLowerCase()
            return (
              <button
                key={chip.label}
                type="button"
                className={`cluv-chip is-pill cluv-faq-chip-item ${isActive ? 'is-active' : ''}`}
                onClick={() => onSelectQuickChip(chip.query)}
              >
                <span className="cluv-flex-center cluv-flex-shrink-0">{chip.icon}</span>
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
        <div className="cluv-flex-col cluv-gap-2.5 cluv-py-2">
          {CATEGORY_TABS.map((tab) => {
            const isSelected = activeCategory === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                className={`cluv-filter-sheet-item ${isSelected ? 'is-active' : ''}`}
                onClick={() => {
                  onSelectCategory(tab.key)
                  onCloseFilterSheet()
                }}
              >
                <div className="cluv-flex-row cluv-items-center cluv-gap-3">
                  <div className={`cluv-card-icon-wrap is-sm ${isSelected ? 'is-teal' : ''}`}>
                    {tab.icon}
                  </div>
                  <span className="cluv-font-bold">{tab.label}</span>
                </div>

                <div className="cluv-flex-row cluv-items-center cluv-gap-2">
                  <span
                    className={`cluv-badge is-sm cluv-tabular-nums ${
                      isSelected ? 'is-teal' : 'is-slate'
                    }`}
                  >
                    {getCategoryCount(tab.key)}
                  </span>
                  {isSelected && <Check size={16} className="cluv-text-teal" />}
                </div>
              </button>
            )
          })}
        </div>
      </BottomSheet>
    </>
  )
}
