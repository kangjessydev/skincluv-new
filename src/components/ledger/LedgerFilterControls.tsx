// src/components/ledger/LedgerFilterControls.tsx
// Kontrol filter desktop (chip pill + opsional pencarian) & dropdown mobile bersama untuk halaman ledger.

import { useEffect, useRef, useState } from 'react'
import { Check, Filter, Search, X } from 'lucide-react'
import { Input } from '@/components/ui'
import { cn } from '@/lib/utils'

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

function resolveDotTone(dotClass: string) {
  if (dotClass.includes('teal') || dotClass.includes('optimal') || dotClass.includes('success')) {
    return 'bg-primary'
  }
  if (dotClass.includes('gold') || dotClass.includes('amber') || dotClass.includes('warning')) {
    return 'bg-gold'
  }
  if (dotClass.includes('rose') || dotClass.includes('danger') || dotClass.includes('red')) {
    return 'bg-destructive'
  }
  return 'bg-muted-foreground'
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
    <div className="relative w-auto shrink-0" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsDropdownOpen((prev) => !prev)}
        aria-expanded={isDropdownOpen}
        aria-haspopup="listbox"
        aria-label={`${filterAriaPrefix}: ${activeOption?.label || ''}`}
        title={`Filter: ${activeOption?.label || ''}`}
        className={cn(
          'inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer',
          hasActiveFilter
            ? 'border-brand-line bg-brand-soft text-brand-foreground'
            : 'border-border bg-card text-foreground hover:bg-muted/60'
        )}
      >
        <Filter className="h-3.5 w-3.5" aria-hidden="true" />
        {hasActiveFilter && activeOption && (
          <span className="rounded-full bg-primary/15 px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-nums">
            {activeOption.count}
          </span>
        )}
      </button>

      {isDropdownOpen && (
        <div
          role="listbox"
          className="absolute top-full right-0 z-30 mt-2 w-56 overflow-hidden rounded-xl border border-border bg-popover p-1.5 shadow-lg"
        >
          {options.map((opt) => (
            <button
              key={opt.key}
              type="button"
              role="option"
              aria-selected={activeKey === opt.key}
              onClick={() => {
                onSelect(opt.key)
                setIsDropdownOpen(false)
              }}
              className={cn(
                'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors cursor-pointer',
                activeKey === opt.key
                  ? 'bg-brand-soft font-semibold text-brand-foreground'
                  : 'text-foreground hover:bg-muted'
              )}
            >
              <span className="flex items-center gap-2">
                <span
                  className={cn('h-2 w-2 shrink-0 rounded-full', resolveDotTone(opt.dotClass))}
                  aria-hidden="true"
                />
                <span>{opt.label}</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-bold leading-none text-muted-foreground tabular-nums">
                  {opt.count}
                </span>
                {activeKey === opt.key && (
                  <Check className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                )}
              </span>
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
      onClick={() => onSelect(opt.key)}
      className={cn(
        'inline-flex min-h-8.5 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors cursor-pointer',
        activeKey === opt.key
          ? 'border-brand-line bg-brand-soft text-brand-foreground'
          : 'border-border bg-card text-muted-foreground hover:bg-muted/60 hover:text-foreground'
      )}
    >
      <span>{opt.label}</span>
      <span className="rounded-full bg-card/80 px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-nums">
        {opt.count}
      </span>
    </button>
  ))

  if (onSearchChange) {
    return (
      <>
        <div className="my-4 hidden flex-wrap items-center justify-between gap-3 lg:flex">
          <div className="relative w-full max-w-xs">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="text"
              className="h-9 pr-8 pl-8 text-xs"
              placeholder={desktopSearchPlaceholder}
              aria-label={searchAriaLabel}
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Bersihkan pencarian"
                className="absolute top-1/2 right-2 inline-flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">{chipList}</div>
        </div>

        <div className="mt-1 mb-3 flex items-center gap-2 lg:hidden">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="text"
              className="pr-8 pl-8 text-sm"
              placeholder={mobileSearchPlaceholder}
              aria-label={searchAriaLabel}
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Bersihkan pencarian"
                className="absolute top-1/2 right-2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
          {dropdownButton}
        </div>
      </>
    )
  }

  return (
    <>
      <div className="mt-2 mb-4 hidden flex-wrap items-center gap-1.5 lg:flex">{chipList}</div>

      <div className="mt-1 mb-3 flex items-center justify-between gap-2 lg:hidden">
        {mobileTitle && <h2 className="text-sm font-bold text-foreground">{mobileTitle}</h2>}
        {dropdownButton}
      </div>
    </>
  )
}
