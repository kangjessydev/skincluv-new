import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import * as TabsPrimitive from '@radix-ui/react-tabs'
import { cn } from '@/lib/utils'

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

  return (
    <TabsPrimitive.Root
      value={activeValue}
      onValueChange={handleChange}
      className={cn('w-full', className)}
    >
      <TabsPrimitive.List
        ref={listRef}
        aria-label={ariaLabel}
        className={cn(
          'relative inline-flex max-w-full items-center overflow-x-auto overscroll-x-contain',
          variant === 'underline'
            ? 'gap-1 border-b border-border pb-px'
            : 'gap-1 rounded-xl border border-border bg-muted/70 p-1',
          fullWidth && 'flex w-full',
          listClassName
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute left-0 origin-left transition-[transform,opacity] duration-200 ease-out',
            variant === 'underline'
              ? 'bottom-0 h-0.5 rounded-full bg-primary'
              : 'top-1 bottom-1 rounded-lg border border-border/60 bg-card shadow-xs',
            indicator.ready ? 'opacity-100' : 'opacity-0'
          )}
          style={{
            width: `${INDICATOR_BASE_WIDTH}px`,
            transform: `translateX(${indicator.x}px) scaleX(${indicator.scaleX})`,
          }}
        />
        {items.map((item) => (
          <TabsPrimitive.Trigger
            key={item.value}
            value={item.value}
            disabled={item.disabled}
            ref={(el) => {
              triggerRefs.current[item.value] = el
            }}
            className={cn(
              'relative z-10 inline-flex min-w-0 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap px-2.5 py-2 text-xs font-semibold outline-none transition-colors cursor-pointer sm:px-3.5 sm:text-sm',
              'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50',
              'data-[state=active]:text-foreground data-[state=inactive]:text-muted-foreground data-[state=inactive]:hover:text-foreground',
              variant === 'underline'
                ? 'rounded-t-lg pb-2.5 data-[state=active]:text-primary'
                : 'rounded-lg',
              fullWidth && 'flex-1 shrink'
            )}
          >
            {item.icon && <span className="inline-flex shrink-0 items-center">{item.icon}</span>}
            <span className="truncate">{item.label}</span>
            {typeof item.count === 'number' && (
              <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-bold leading-none text-muted-foreground tabular-nums data-[state=active]:bg-brand-soft">
                {item.count}
              </span>
            )}
          </TabsPrimitive.Trigger>
        ))}
      </TabsPrimitive.List>

      {items.map((item) =>
        item.content !== undefined ? (
          <TabsPrimitive.Content
            key={item.value}
            value={item.value}
            className="mt-4 outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=active]:animate-in data-[state=active]:fade-in-0 duration-150"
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
      className={cn(
        'mt-4 outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=active]:animate-in data-[state=active]:fade-in-0 duration-150',
        className
      )}
    >
      {children}
    </TabsPrimitive.Content>
  )
}
