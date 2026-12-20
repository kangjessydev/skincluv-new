// src/components/ui/BottomSheet.tsx
// Universal Mobile-First 3-Zone Bottom Sheet (Radix Dialog + Motion domAnimation + Back Stack)
// Backward-compatible with BottomSheetProps and preserves .cluv-sheet-overlay / .cluv-sheet-panel
// required by ChatWorkspaceSidebar, ChatWorkspaceLayout, and useChatbotSession guards.

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { X } from 'lucide-react'
import { useOverlayBackClose } from '@/hooks/useOverlayBackClose'
import { OVERLAY_MOTION, SHEET_MOTION } from '@/lib/motionFeatures'

export interface BottomSheetProps {
  isOpen: boolean
  onClose: () => void
  title?: ReactNode
  subtitle?: string
  children: ReactNode
  /** Enable dragging up to expand full height. Default is true. */
  expandable?: boolean
  /** Initial expanded state. Default is false. */
  initialExpanded?: boolean
  /** Sticky bottom action zone (safe-area-inset-bottom). */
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
    <Dialog.Root
      open={isOpen}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose()
      }}
    >
      <AnimatePresence>
        {isOpen && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay forceMount asChild>
              <m.div
                className="cluv-sheet-overlay"
                data-motion="true"
                initial={OVERLAY_MOTION.initial}
                animate={OVERLAY_MOTION.animate}
                exit={{ ...OVERLAY_MOTION.exit, pointerEvents: 'none' }}
              >
                <Dialog.Content
                  forceMount
                  asChild
                  aria-label={title ? undefined : ariaLabel}
                  onPointerDownOutside={(e) => {
                    e.preventDefault()
                    onClose()
                  }}
                >
                  <m.div
                    ref={panelRef}
                    className={`cluv-sheet-panel ${isExpanded ? 'is-expanded' : ''} ${isDragging ? 'is-dragging' : ''} ${className}`.trim()}
                    data-motion="true"
                    initial={SHEET_MOTION.initial}
                    animate={SHEET_MOTION.animate}
                    exit={SHEET_MOTION.exit}
                  >
                    {/* Drag Indicator Handle */}
                    <button
                      type="button"
                      className="cluv-sheet-handle-btn"
                      onPointerDown={handlePointerDown}
                      onPointerMove={handlePointerMove}
                      onPointerUp={handlePointerUp}
                      onPointerCancel={handlePointerUp}
                      aria-label={isExpanded ? 'Perkecil panel' : 'Perbesar atau tutup panel'}
                    >
                      <span className="cluv-sheet-handle" aria-hidden="true" />
                    </button>

                    {/* Zone 1: Fixed Header */}
                    <div
                      className="cluv-sheet-header"
                      onPointerDown={handlePointerDown}
                      onPointerMove={handlePointerMove}
                      onPointerUp={handlePointerUp}
                      onPointerCancel={handlePointerUp}
                    >
                      <div className="cluv-sheet-header-text">
                        {title ? (
                          <Dialog.Title asChild>
                            {typeof title === 'string' ? (
                              <h3 className="cluv-sheet-title">{title}</h3>
                            ) : (
                              <div>{title}</div>
                            )}
                          </Dialog.Title>
                        ) : (
                          <Dialog.Title className="cluv-sr-only">{ariaLabel}</Dialog.Title>
                        )}
                        {subtitle ? (
                          <Dialog.Description className="cluv-sheet-subtitle">
                            {subtitle}
                          </Dialog.Description>
                        ) : (
                          <Dialog.Description className="cluv-sr-only">
                            {ariaLabel}
                          </Dialog.Description>
                        )}
                      </div>

                      <Dialog.Close asChild>
                        <button
                          type="button"
                          className="cluv-sheet-close"
                          aria-label="Tutup panel"
                          onPointerDown={(e) => e.stopPropagation()}
                        >
                          <X size={18} aria-hidden="true" />
                        </button>
                      </Dialog.Close>
                    </div>

                    {/* Zone 2: Scrollable Content Body */}
                    <div className={`cluv-sheet-body ${contentClassName}`.trim()}>{children}</div>

                    {/* Zone 3: Optional Sticky Footer */}
                    {footer && <div className="cluv-sheet-footer">{footer}</div>}
                  </m.div>
                </Dialog.Content>
              </m.div>
            </Dialog.Overlay>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  )
}
