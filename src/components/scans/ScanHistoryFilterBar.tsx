// src/components/scans/ScanHistoryFilterBar.tsx
// Accessible segmented tabs, search input, desktop Escape/outside-click popover & mobile BottomSheet.

import { useEffect, useRef, useState } from 'react'
import { Check, Filter, FlaskConical, ScanFace, Search, X } from 'lucide-react'
import { Badge, BottomSheet, Button, Input, Tabs, type TabItem } from '@/components/ui'
import { cn } from '@/lib/utils'
import type {
  FaceHistoryFilter,
  IngredientHistoryFilter,
  ScanHistoryTab,
} from '@/utils/scanHistoryHelpers'

export interface ScanHistoryFilterBarProps {
  activeTab: ScanHistoryTab
  onSwitchTab: (tab: ScanHistoryTab) => void
  searchQuery: string
  onChangeSearch: (q: string) => void
  faceFilter: FaceHistoryFilter
  onChangeFaceFilter: (f: FaceHistoryFilter) => void
  ingFilter: IngredientHistoryFilter
  onChangeIngFilter: (f: IngredientHistoryFilter) => void
  faceCounts: { total: number; optimal: number; attention: number }
  ingCounts: { total: number; safe: number; attention: number }
  isFilterActive: boolean
  activeFilterLabel: string | null
  onResetActiveFilter: () => void
}

export function ScanHistoryFilterBar({
  activeTab,
  onSwitchTab,
  searchQuery,
  onChangeSearch,
  faceFilter,
  onChangeFaceFilter,
  ingFilter,
  onChangeIngFilter,
  faceCounts,
  ingCounts,
  isFilterActive,
  activeFilterLabel,
  onResetActiveFilter,
}: ScanHistoryFilterBarProps) {
  const [showFilterSheet, setShowFilterSheet] = useState(false)
  const [showFilterDropdown, setShowFilterDropdown] = useState(false)
  const filterDropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!showFilterDropdown) return
    const handleOutsideClick = (e: MouseEvent) => {
      if (filterDropdownRef.current && !filterDropdownRef.current.contains(e.target as Node)) {
        setShowFilterDropdown(false)
      }
    }
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowFilterDropdown(false)
    }
    document.addEventListener('mousedown', handleOutsideClick)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [showFilterDropdown])

  const filterOptions =
    activeTab === 'face'
      ? [
          { key: 'all', label: 'Semua Hasil', mobileLabel: 'Semua Hasil Scan', count: faceCounts.total },
          { key: 'optimal', label: 'Kondisi Optimal 80+', mobileLabel: 'Kondisi Optimal 80+', count: faceCounts.optimal },
          { key: 'attention', label: 'Perlu Perhatian', mobileLabel: 'Perlu Perhatian', count: faceCounts.attention },
        ]
      : [
          { key: 'all', label: 'Semua Formula', mobileLabel: 'Semua Produk', count: ingCounts.total },
          { key: 'safe', label: 'Formula Sesuai', mobileLabel: 'Formula Sesuai', count: ingCounts.safe },
          { key: 'attention', label: 'Perlu Perhatian', mobileLabel: 'Perlu Perhatian', count: ingCounts.attention },
        ]

  const currentFilterKey = activeTab === 'face' ? faceFilter : ingFilter

  const selectOption = (key: string, closePopover: boolean) => {
    if (activeTab === 'face') onChangeFaceFilter(key as FaceHistoryFilter)
    else onChangeIngFilter(key as IngredientHistoryFilter)
    if (closePopover) setShowFilterDropdown(false)
  }

  const tabItems: TabItem<ScanHistoryTab>[] = [
    {
      value: 'face',
      label: 'Wajah',
      icon: <ScanFace className="h-4 w-4" aria-hidden="true" />,
      count: faceCounts.total,
    },
    {
      value: 'ingredient',
      label: 'Komposisi',
      icon: <FlaskConical className="h-4 w-4" aria-hidden="true" />,
      count: ingCounts.total,
    },
  ]

  return (
    <div className="space-y-3">
      <Tabs
        items={tabItems}
        value={activeTab}
        onValueChange={onSwitchTab}
        variant="segmented"
        fullWidth
        ariaLabel="Kategori Riwayat Scan"
      />

      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="text"
            className="pr-9 pl-9"
            placeholder={
              activeTab === 'face' ? 'Cari kondisi kulit, keluhan…' : 'Cari nama produk, brand…'
            }
            aria-label={
              activeTab === 'face'
                ? 'Cari riwayat pemindaian wajah'
                : 'Cari riwayat pemindaian komposisi'
            }
            value={searchQuery}
            onChange={(e) => onChangeSearch(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onChangeSearch('')}
              aria-label="Hapus pencarian"
              title="Hapus pencarian"
              className="absolute top-1/2 right-2.5 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="relative" ref={filterDropdownRef}>
          <Button
            variant={isFilterActive ? 'primary' : 'outline'}
            size="icon"
            onClick={() => {
              if (typeof window !== 'undefined' && window.innerWidth < 880) {
                setShowFilterSheet(true)
              } else {
                setShowFilterDropdown((prev) => !prev)
              }
            }}
            title="Buka Filter Riwayat"
            aria-label="Filter Riwayat"
            aria-expanded={showFilterDropdown}
            aria-haspopup="menu"
            className="relative"
          >
            <Filter className="h-4 w-4" aria-hidden="true" />
            {isFilterActive && (
              <span
                className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-gold"
                aria-hidden="true"
              />
            )}
          </Button>

          {showFilterDropdown && (
            <div
              role="menu"
              aria-label="Filter Riwayat"
              className="absolute top-full right-0 z-30 mt-2 hidden w-60 overflow-hidden rounded-xl border border-border bg-popover p-1.5 shadow-lg lg:block"
            >
              <div className="px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                {activeTab === 'face' ? 'Status Kondisi Kulit' : 'Status Evaluasi Formula'}
              </div>
              {filterOptions.map((opt) => {
                const isSelected = currentFilterKey === opt.key
                return (
                  <button
                    key={opt.key}
                    type="button"
                    role="menuitemradio"
                    aria-checked={isSelected}
                    onClick={() => selectOption(opt.key, true)}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium tabular-nums transition-colors cursor-pointer',
                      isSelected
                        ? 'bg-brand-soft font-semibold text-brand-foreground'
                        : 'text-foreground hover:bg-muted'
                    )}
                  >
                    <span>
                      {opt.label} ({opt.count})
                    </span>
                    {isSelected && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {isFilterActive && activeFilterLabel && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Filter aktif:</span>
          <Badge variant="brand" size="sm" className="gap-1.5 pr-1">
            <span>{activeFilterLabel}</span>
            <button
              type="button"
              onClick={onResetActiveFilter}
              aria-label="Reset filter"
              title="Reset filter"
              className="inline-flex h-4 w-4 items-center justify-center rounded-full hover:bg-primary/15 cursor-pointer"
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          </Badge>
        </div>
      )}

      <BottomSheet
        isOpen={showFilterSheet}
        onClose={() => setShowFilterSheet(false)}
        title="Filter Riwayat Scan"
        subtitle={
          activeTab === 'face'
            ? 'Saring hasil analisis kondisi kulit'
            : 'Saring hasil evaluasi formula skincare'
        }
        footer={
          <div className="flex w-full gap-2">
            <Button
              variant="outline"
              size="md"
              className="flex-1"
              onClick={() => {
                onResetActiveFilter()
                setShowFilterSheet(false)
              }}
            >
              Reset Filter
            </Button>
            <Button
              variant="primary"
              size="md"
              className="flex-1"
              onClick={() => setShowFilterSheet(false)}
            >
              Terapkan
            </Button>
          </div>
        }
      >
        <div className="space-y-2.5">
          <span className="block text-xs font-bold text-foreground">Status Hasil Observasi:</span>
          <div className="flex flex-col gap-2">
            {filterOptions.map((opt) => {
              const isSelected = currentFilterKey === opt.key
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => selectOption(opt.key, false)}
                  className={cn(
                    'flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-sm font-medium tabular-nums transition-colors cursor-pointer',
                    isSelected
                      ? 'border-brand-line bg-brand-soft font-semibold text-brand-foreground'
                      : 'border-border bg-card text-foreground hover:bg-muted/50'
                  )}
                >
                  <span>
                    {opt.mobileLabel} ({opt.count})
                  </span>
                  {isSelected && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
                </button>
              )
            })}
          </div>
        </div>
      </BottomSheet>
    </div>
  )
}
