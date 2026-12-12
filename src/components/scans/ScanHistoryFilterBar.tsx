// src/components/scans/ScanHistoryFilterBar.tsx
// Accessible segmented tabs, search input, desktop Escape/outside-click popover & mobile BottomSheet.

import { useEffect, useRef, useState } from 'react'
import { Check, Filter, FlaskConical, ScanFace, Search, X } from 'lucide-react'
import { BottomSheet, Button } from '@/components/ui'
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

  return (
    <>
      <div
        className="cluv-tabs is-responsive cluv-mb-4"
        role="tablist"
        aria-label="Kategori Riwayat Scan"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'face'}
          className={`cluv-tab-btn cluv-tabular-nums ${activeTab === 'face' ? 'is-active' : ''}`}
          onClick={() => onSwitchTab('face')}
        >
          <ScanFace size={16} />
          <span>Wajah ({faceCounts.total})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'ingredient'}
          className={`cluv-tab-btn cluv-tabular-nums ${activeTab === 'ingredient' ? 'is-active' : ''}`}
          onClick={() => onSwitchTab('ingredient')}
        >
          <FlaskConical size={16} />
          <span>Komposisi ({ingCounts.total})</span>
        </button>
      </div>

      <div className="cluv-flex-row cluv-items-center cluv-gap-2 cluv-mb-3">
        <div className="cluv-input-wrap has-leading-icon has-trailing-icon cluv-flex-1">
          <Search size={18} className="cluv-input-icon is-leading" />
          <input
            type="text"
            className="cluv-input"
            placeholder={
              activeTab === 'face'
                ? 'Cari kondisi kulit, keluhan…'
                : 'Cari nama produk, brand…'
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
              className="cluv-input-icon is-trailing"
              onClick={() => onChangeSearch('')}
              aria-label="Hapus pencarian"
              title="Hapus pencarian"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="cluv-relative" ref={filterDropdownRef}>
          <button
            type="button"
            className={`cluv-btn cluv-filter-icon-btn ${isFilterActive ? 'is-primary' : 'is-outline'}`}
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
          >
            <Filter size={18} />
            {isFilterActive && <span className="cluv-filter-active-dot" aria-hidden="true" />}
          </button>

          {showFilterDropdown && (
            <div
              className="cluv-filter-dropdown cluv-hide-mobile"
              role="menu"
              aria-label="Filter Riwayat"
            >
              <div className="cluv-filter-dropdown-header">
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
                    className={`cluv-filter-dropdown-item cluv-tabular-nums ${
                      isSelected ? 'is-active' : ''
                    }`}
                    onClick={() => selectOption(opt.key, true)}
                  >
                    <span>
                      {opt.label} ({opt.count})
                    </span>
                    {isSelected && <Check size={16} />}
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {isFilterActive && activeFilterLabel && (
        <div className="cluv-flex-row cluv-items-center cluv-gap-2 cluv-mb-4">
          <span className="cluv-micro cluv-text-muted">Filter aktif:</span>
          <span className="cluv-badge is-teal is-sm cluv-flex-row cluv-items-center cluv-gap-1">
            <span>{activeFilterLabel}</span>
            <button
              type="button"
              className="cluv-chip-dismiss-btn"
              onClick={onResetActiveFilter}
              aria-label="Reset filter"
              title="Reset filter"
            >
              <X size={12} />
            </button>
          </span>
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
      >
        <div className="cluv-flex-col cluv-gap-4 cluv-py-2">
          <div className="cluv-flex-col cluv-gap-2.5">
            <span className="cluv-caption cluv-font-bold cluv-text-dark">
              Status Hasil Observasi:
            </span>
            <div className="cluv-flex-col cluv-gap-2">
              {filterOptions.map((opt) => {
                const isSelected = currentFilterKey === opt.key
                return (
                  <button
                    key={opt.key}
                    type="button"
                    className={`cluv-filter-sheet-item cluv-tabular-nums ${
                      isSelected ? 'is-active' : ''
                    }`}
                    onClick={() => selectOption(opt.key, false)}
                  >
                    <span>
                      {opt.mobileLabel} ({opt.count})
                    </span>
                    {isSelected && <Check size={16} />}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="cluv-flex-row cluv-gap-2 cluv-w-full cluv-pt-3 cluv-border-t">
            <Button
              variant="outline"
              size="md"
              className="cluv-flex-1"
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
              className="cluv-flex-1"
              onClick={() => setShowFilterSheet(false)}
            >
              Terapkan
            </Button>
          </div>
        </div>
      </BottomSheet>
    </>
  )
}
