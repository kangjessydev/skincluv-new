// src/components/ledger/LedgerFilterControls.tsx
// Kontrol filter desktop (chip pill + opsional pencarian) & dropdown mobile bersama untuk halaman ledger.

import { useEffect, useRef, useState } from 'react'
import { Check, Filter, Search, X } from 'lucide-react'

export interface LedgerFilterOption<T extends string> {
  key: T
  label: string
  count: number
  dotClass: string
}

interface LedgerFilterControlsProps<T extends string> {
  options: LedgerFilterOption<T>[]
  activeKey: T
  defaultKey: T
  onSelect: (key: T) => void
  filterAriaPrefix: string
  mobileTitle?: string
  searchQuery?: string
  onSearchChange?: (val: string) => void
  desktopSearchPlaceholder?: string
  mobileSearchPlaceholder?: string
  searchAriaLabel?: string
}

export function LedgerFilterControls<T extends string>({
  options,
  activeKey,
  defaultKey,
  onSelect,
  filterAriaPrefix,
  mobileTitle,
  searchQuery = '',
  onSearchChange,
  desktopSearchPlaceholder = 'Cari...',
  mobileSearchPlaceholder = 'Cari...',
  searchAriaLabel = 'Cari item',
}: LedgerFilterControlsProps<T>) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!isDropdownOpen) return
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false)
      }
    }
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsDropdownOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('touchstart', handleClickOutside)
    window.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('touchstart', handleClickOutside)
      window.removeEventListener('keydown', handleEscape)
    }
  }, [isDropdownOpen])

  const activeOption = options.find((o) => o.key === activeKey) || options[0]
  const hasActiveFilter = activeKey !== defaultKey

  const dropdownButton = (
    <div className="cluv-filter-dropdown-wrap cluv-w-auto" ref={dropdownRef}>
      <button
        type="button"
        className={`cluv-filter-trigger-btn ${hasActiveFilter ? 'is-active' : ''}`}
        onClick={() => setIsDropdownOpen((prev) => !prev)}
        aria-expanded={isDropdownOpen}
        aria-haspopup="listbox"
        aria-label={`${filterAriaPrefix}: ${activeOption?.label || ''}`}
        title={`Filter: ${activeOption?.label || ''}`}
      >
        <Filter size={15} className={hasActiveFilter ? 'cluv-text-teal' : ''} />
        {hasActiveFilter && activeOption && (
          <span className="cluv-filter-badge-count cluv-tabular-nums">
            {activeOption.count}
          </span>
        )}
      </button>

      {isDropdownOpen && (
        <div className="cluv-filter-dropdown-menu is-align-right" role="listbox">
          {options.map((opt) => (
            <button
              key={opt.key}
              type="button"
              className={`cluv-filter-dropdown-item ${activeKey === opt.key ? 'is-active' : ''}`}
              onClick={() => {
                onSelect(opt.key)
                setIsDropdownOpen(false)
              }}
              role="option"
              aria-selected={activeKey === opt.key}
            >
              <div className="cluv-flex-row cluv-items-center cluv-gap-2">
                <span className={`cluv-dot-indicator ${opt.dotClass}`} />
                <span>{opt.label}</span>
              </div>
              <div className="cluv-flex-row cluv-items-center cluv-gap-2">
                <span className="cluv-tab-badge cluv-tabular-nums">{opt.count}</span>
                {activeKey === opt.key && <Check size={14} className="cluv-text-teal" />}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  )

  const chipList = options.map((opt) => (
    <button
      key={opt.key}
      type="button"
      className={`cluv-chip is-pill ${activeKey === opt.key ? 'is-active' : ''}`}
      onClick={() => onSelect(opt.key)}
    >
      <span>{opt.label}</span>
      <span className="cluv-tab-badge cluv-tabular-nums">{opt.count}</span>
    </button>
  ))

  if (onSearchChange) {
    return (
      <>
        <div className="cluv-hide-mobile cluv-tx-desktop-filter-bar cluv-mt-4 cluv-mb-4">
          <div className="cluv-tx-search-box">
            <Search size={14} className="cluv-feed-search-icon" />
            <input
              type="text"
              className="cluv-feed-search-input"
              placeholder={desktopSearchPlaceholder}
              aria-label={searchAriaLabel}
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
          <div className="cluv-tx-chips-row">{chipList}</div>
        </div>

        <div className="cluv-hide-desktop cluv-mb-3 cluv-mt-1">
          <div className="cluv-feed-filter-bar">
            <div className="cluv-feed-search-wrap">
              <Search size={14} className="cluv-feed-search-icon" />
              <input
                type="text"
                className="cluv-feed-search-input"
                placeholder={mobileSearchPlaceholder}
                aria-label={searchAriaLabel}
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
            {dropdownButton}
          </div>
        </div>
      </>
    )
  }

  return (
    <>
      <div className="cluv-hide-mobile cluv-desktop-filter-chips cluv-mb-4 cluv-mt-2">
        {chipList}
      </div>

      <div className="cluv-hide-desktop cluv-mb-3 cluv-mt-1 cluv-flex-between cluv-items-center">
        {mobileTitle && <h2 className="cluv-title-card is-sm cluv-m-0">{mobileTitle}</h2>}
        {dropdownButton}
      </div>
    </>
  )
}
