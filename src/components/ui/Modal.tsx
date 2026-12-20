// src/components/ui/Modal.tsx
// Accessible Modal Dialog (Radix Dialog + Motion domAnimation + Back Stack)

import { type ReactNode } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { X } from 'lucide-react'
import { useOverlayBackClose } from '@/hooks/useOverlayBackClose'
import { MODAL_MOTION, OVERLAY_MOTION } from '@/lib/motionFeatures'

export type ModalSize = 'sm' | 'md' | 'lg'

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

  const sizeClass = size === 'sm' ? 'is-sm' : size === 'lg' ? 'is-lg' : ''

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
                className="cluv-modal-overlay"
                data-motion="true"
                initial={OVERLAY_MOTION.initial}
                animate={OVERLAY_MOTION.animate}
                exit={{ ...OVERLAY_MOTION.exit, pointerEvents: 'none' }}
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
                    className={`cluv-modal-box ${sizeClass} ${className}`.trim()}
                    data-motion="true"
                    initial={MODAL_MOTION.initial}
                    animate={MODAL_MOTION.animate}
                    exit={MODAL_MOTION.exit}
                  >
                    <div className="cluv-modal-header">
                      <div className="cluv-modal-title-block">
                        <Dialog.Title asChild>
                          {typeof title === 'string' ? (
                            <h2 className="cluv-modal-title">{title}</h2>
                          ) : (
                            <div className="cluv-modal-title">{title}</div>
                          )}
                        </Dialog.Title>
                        {description ? (
                          <Dialog.Description className="cluv-modal-desc">
                            {description}
                          </Dialog.Description>
                        ) : (
                          <Dialog.Description className="cluv-sr-only">
                            {typeof title === 'string' ? title : 'Jendela dialog'}
                          </Dialog.Description>
                        )}
                      </div>

                      <Dialog.Close asChild>
                        <button
                          type="button"
                          className="cluv-modal-close"
                          aria-label="Tutup dialog"
                        >
                          <X size={18} className="cluv-modal-close-icon" aria-hidden="true" />
                        </button>
                      </Dialog.Close>
                    </div>

                    <div className="cluv-modal-body">{children}</div>

                    {footer && <div className="cluv-modal-footer">{footer}</div>}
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
