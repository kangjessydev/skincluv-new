import { type ReactNode } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { X } from 'lucide-react'
import { useOverlayBackClose } from '@/hooks/useOverlayBackClose'
import { MODAL_MOTION, OVERLAY_MOTION } from '@/lib/motionFeatures'
import { cn } from '@/lib/utils'

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl'

export interface ModalProps {
  open: boolean
  onClose: () => void
  title: ReactNode
  description?: string
  size?: ModalSize
  footer?: ReactNode
  closeOnOutsideClick?: boolean
  className?: string
  children: ReactNode
}

const SIZE_CLASSES: Record<ModalSize, string> = {
  sm: 'max-w-[420px]',
  md: 'max-w-[560px]',
  lg: 'max-w-[740px]',
  xl: 'max-w-[920px]',
}

export function Modal({
  open,
  onClose,
  title,
  description,
  size = 'md',
  footer,
  closeOnOutsideClick = true,
  className = '',
  children,
}: ModalProps) {
  useOverlayBackClose(open, onClose)

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose()
      }}
    >
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay forceMount asChild>
              <m.div
                data-motion="true"
                initial={OVERLAY_MOTION.initial}
                animate={OVERLAY_MOTION.animate}
                exit={{ ...OVERLAY_MOTION.exit, pointerEvents: 'none' }}
                className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/45 p-4 backdrop-blur-[2px]"
              >
                <Dialog.Content
                  forceMount
                  asChild
                  onPointerDownOutside={(e) => {
                    if (!closeOnOutsideClick) {
                      e.preventDefault()
                      return
                    }
                    e.preventDefault()
                    onClose()
                  }}
                >
                  <m.div
                    data-slot="modal-content"
                    data-motion="true"
                    initial={MODAL_MOTION.initial}
                    animate={MODAL_MOTION.animate}
                    exit={MODAL_MOTION.exit}
                    className={cn(
                      'flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-xl outline-none',
                      SIZE_CLASSES[size],
                      className
                    )}
                  >
                    <div className="flex shrink-0 items-start justify-between gap-3 border-b border-border px-5 pt-4 pb-3.5 sm:px-6">
                      <div className="min-w-0 flex-1 space-y-1 pt-1">
                        <Dialog.Title asChild>
                          {typeof title === 'string' ? (
                            <h2 className="text-base font-bold leading-snug tracking-tight text-foreground sm:text-lg">
                              {title}
                            </h2>
                          ) : (
                            <div className="text-base font-bold leading-snug tracking-tight text-foreground sm:text-lg">
                              {title}
                            </div>
                          )}
                        </Dialog.Title>
                        {description ? (
                          <Dialog.Description className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                            {description}
                          </Dialog.Description>
                        ) : (
                          <Dialog.Description className="sr-only">
                            {typeof title === 'string' ? title : 'Jendela dialog'}
                          </Dialog.Description>
                        )}
                      </div>

                      <Dialog.Close asChild>
                        <button
                          type="button"
                          aria-label="Tutup dialog"
                          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
                        >
                          <X className="h-5 w-5" aria-hidden="true" />
                        </button>
                      </Dialog.Close>
                    </div>

                    <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 overscroll-contain sm:px-6">
                      {children}
                    </div>

                    {footer && (
                      <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-border bg-muted/30 px-5 py-3.5 sm:px-6">
                        {footer}
                      </div>
                    )}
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
