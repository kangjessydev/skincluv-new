// src/components/ui/Tabs.tsx
// Accessible Tabs with GPU-only Sliding Indicator (Radix Tabs + ResizeObserver)
// Animates purely via `transform: translateX(...) scaleX(...)` — zero layoutId, zero width/left reflow.

import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import * as TabsPrimitive from '@radix-ui/react-tabs'

const INDICATOR_BASE_WIDTH = 100

export interface TabItem<T extends string = string> {
  value: T
  label: ReactNode
  icon?: ReactNode
  count?: number
  disabled?: boolean
  content?: ReactNode
}

export interface TabsProps<T extends string = string> {
  items: readonly TabItem<T>[]
  value?: T
  defaultValue?: T
  onValueChange?: (value: T) => void
  variant?: 'segmented' | 'underline'
  fullWidth?: boolean
  ariaLabel?: string
  className?: string
  listClassName?: string
  children?: ReactNode
}

interface IndicatorState {
  x: number
  scaleX: number
  ready: boolean
}

export function Tabs<T extends string = string>({
  items,
  value,
  defaultValue,
  onValueChange,
  variant = 'segmented',
  fullWidth = false,
  ariaLabel,
  className = '',
  listClassName = '',
  children,
}: TabsProps<T>) {
  const [internalValue, setInternalValue] = useState<string>(
    defaultValue ?? items[0]?.value ?? ''
  )
  const activeValue = value ?? internalValue

  const listRef = useRef<HTMLDivElement>(null)
  const triggerRefs = useRef<Record<string, HTMLButtonElement | null>>({})
  const [indicator, setIndicator] = useState<IndicatorState>({ x: 0, scaleX: 0, ready: false })

  const measureIndicator = useCallback(() => {
    const activeEl = triggerRefs.current[activeValue]
    if (!activeEl) {
      setIndicator((prev) => (prev.ready ? { ...prev, ready: false } : prev))
      return
    }
    const nextX = activeEl.offsetLeft
    const nextScale = activeEl.offsetWidth / INDICATOR_BASE_WIDTH
    setIndicator((prev) => {
      if (prev.ready && Math.abs(prev.x - nextX) < 0.5 && Math.abs(prev.scaleX - nextScale) < 0.005) {
        return prev
      }
      return { x: nextX, scaleX: nextScale, ready: true }
    })
  }, [activeValue])

  useLayoutEffect(() => {
    measureIndicator()
    const listEl = listRef.current
    if (!listEl || typeof ResizeObserver === 'undefined') return

    const ro = new ResizeObserver(() => measureIndicator())
    ro.observe(listEl)
    const activeEl = triggerRefs.current[activeValue]
    if (activeEl) ro.observe(activeEl)
    return () => ro.disconnect()
  }, [activeValue, items, measureIndicator])

  const handleChange = (next: string) => {
    if (value === undefined) setInternalValue(next)
    onValueChange?.(next as T)
  }

  const listClasses = [
    'cluv-tabs-list',
    variant === 'underline' ? 'is-underline' : '',
    fullWidth ? 'is-full' : '',
    listClassName,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <TabsPrimitive.Root
      value={activeValue}
      onValueChange={handleChange}
      className={`cluv-tabs-root ${className}`.trim()}
    >
      <TabsPrimitive.List ref={listRef} className={listClasses} aria-label={ariaLabel}>
        <span
          aria-hidden="true"
          className={`cluv-tabs-indicator ${indicator.ready ? 'is-ready' : ''}`.trim()}
          style={{
            transform: `translateX(${indicator.x}px) scaleX(${indicator.scaleX})`,
          }}
        />
        {items.map((item) => (
          <TabsPrimitive.Trigger
            key={item.value}
            value={item.value}
            disabled={item.disabled}
            className="cluv-tabs-trigger"
            ref={(el) => {
              triggerRefs.current[item.value] = el
            }}
          >
            {item.icon}
            <span>{item.label}</span>
            {typeof item.count === 'number' && (
              <span className="cluv-tabs-count">{item.count}</span>
            )}
          </TabsPrimitive.Trigger>
        ))}
      </TabsPrimitive.List>

      {items.map((item) =>
        item.content !== undefined ? (
          <TabsPrimitive.Content
            key={item.value}
            value={item.value}
            className="cluv-tabs-panel cluv-animate-fade"
          >
            {item.content}
          </TabsPrimitive.Content>
        ) : null
      )}

      {children}
    </TabsPrimitive.Root>
  )
}

export interface TabsPanelProps {
  value: string
  className?: string
  children: ReactNode
}

export function TabsPanel({ value, className = '', children }: TabsPanelProps) {
  return (
    <TabsPrimitive.Content
      value={value}
      className={`cluv-tabs-panel cluv-animate-fade ${className}`.trim()}
    >
      {children}
    </TabsPrimitive.Content>
  )
}
