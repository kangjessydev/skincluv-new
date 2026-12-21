import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { useOverlayBackClose } from '@/hooks/useOverlayBackClose'
import { cn } from '@/lib/utils'
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle } from './Sheet'

export interface BottomSheetProps {
  isOpen: boolean
  onClose: () => void
  title?: ReactNode
  subtitle?: string
  children: ReactNode
  expandable?: boolean
  initialExpanded?: boolean
  footer?: ReactNode
  className?: string
  contentClassName?: string
}

export default function BottomSheet({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  expandable = true,
  initialExpanded = false,
  footer,
  className = '',
  contentClassName = '',
}: BottomSheetProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const [isExpanded, setIsExpanded] = useState(initialExpanded)
  const [isDragging, setIsDragging] = useState(false)
  const startYRef = useRef(0)
  const currentDeltaRef = useRef(0)

  useOverlayBackClose(isOpen, onClose)

  useEffect(() => {
    setIsExpanded(initialExpanded)
  }, [isOpen, initialExpanded])

  const handlePointerDown = (e: PointerEvent<HTMLButtonElement | HTMLDivElement>) => {
    if (e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    startYRef.current = e.clientY
    currentDeltaRef.current = 0
    setIsDragging(true)
  }

  const handlePointerMove = (e: PointerEvent<HTMLButtonElement | HTMLDivElement>) => {
    if (!isDragging || !panelRef.current) return
    const deltaY = e.clientY - startYRef.current
    currentDeltaRef.current = deltaY

    if (deltaY > 0) {
      panelRef.current.style.transform = `translateY(${deltaY}px)`
    } else if (deltaY < 0 && !isExpanded && expandable) {
      panelRef.current.style.transform = `translateY(${deltaY * 0.45}px)`
    }
  }

  const handlePointerUp = (e: PointerEvent<HTMLButtonElement | HTMLDivElement>) => {
    if (!isDragging) return
    setIsDragging(false)
    try {
      e.currentTarget.releasePointerCapture(e.pointerId)
    } catch {
      // Ignore if pointer capture was already released
    }

    if (panelRef.current) {
      panelRef.current.style.transform = ''
    }

    const deltaY = currentDeltaRef.current
    if (deltaY > 75) {
      if (isExpanded) {
        setIsExpanded(false)
      } else {
        onClose()
      }
      return
    }

    if (deltaY < -40 && expandable && !isExpanded) {
      setIsExpanded(true)
      return
    }

    if (Math.abs(deltaY) < 10 && expandable) {
      setIsExpanded((prev) => !prev)
    }
  }

  const ariaLabel = typeof title === 'string' ? title : 'Panel dialog'

  return (
    <Sheet
      open={isOpen}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose()
      }}
    >
      <SheetContent
        ref={panelRef}
        side="bottom"
        showCloseButton={false}
        aria-label={title ? undefined : ariaLabel}
        onPointerDownOutside={(e) => {
          e.preventDefault()
          onClose()
        }}
        className={cn(
          'mx-auto w-full max-w-2xl overflow-hidden transition-[max-height] duration-200',
          isExpanded ? 'max-h-[94dvh] h-[92dvh]' : 'max-h-[85dvh]',
          isDragging && 'transition-none',
          className
        )}
      >
        <button
          type="button"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          aria-label={isExpanded ? 'Perkecil panel' : 'Perbesar atau tutup panel'}
          className="flex w-full shrink-0 cursor-grab items-center justify-center py-2.5 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring active:cursor-grabbing"
        >
          <span className="h-1.5 w-10 rounded-full bg-border" aria-hidden="true" />
        </button>

        {/* Zone 1: Fixed Header */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="flex shrink-0 items-start justify-between gap-3 border-b border-border px-5 pb-3.5"
        >
          <div className="min-w-0 flex-1 space-y-0.5 pt-1">
            {title ? (
              <SheetTitle asChild>
                {typeof title === 'string' ? (
                  <h3 className="text-base font-bold leading-snug text-foreground">{title}</h3>
                ) : (
                  <div className="text-base font-bold leading-snug text-foreground">{title}</div>
                )}
              </SheetTitle>
            ) : (
              <SheetTitle className="sr-only">{ariaLabel}</SheetTitle>
            )}
            {subtitle ? (
              <SheetDescription className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {subtitle}
              </SheetDescription>
            ) : (
              <SheetDescription className="sr-only">{ariaLabel}</SheetDescription>
            )}
          </div>

          <SheetClose asChild>
            <button
              type="button"
              aria-label="Tutup panel"
              onPointerDown={(e) => e.stopPropagation()}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </SheetClose>
        </div>

        {/* Zone 2: Scrollable Body */}
        <div
          className={cn(
            'min-h-0 flex-1 overflow-y-auto px-5 py-4 overscroll-contain',
            contentClassName
          )}
        >
          {children}
        </div>

        {/* Zone 3: Optional Sticky Footer */}
        {footer && (
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-border bg-card px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
            {footer}
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}
