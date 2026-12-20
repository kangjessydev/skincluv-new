// src/components/ui/ConfirmDialog.tsx
// Accessible Confirmation Dialog (Radix AlertDialog + Motion domAnimation + Back Stack)

import { useEffect, useId, useState, type ReactNode } from 'react'
import * as AlertDialog from '@radix-ui/react-alert-dialog'
import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { AlertTriangle, Info, ShieldAlert } from 'lucide-react'
import { useOverlayBackClose } from '@/hooks/useOverlayBackClose'
import { MODAL_MOTION, OVERLAY_MOTION } from '@/lib/motionFeatures'
import { Button } from './Button'
import { Field } from './Field'
import { Input } from './FormInputs'

export type ConfirmDialogVariant = 'default' | 'danger' | 'warning'

export interface ConfirmDialogProps {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  title: ReactNode
  description: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  variant?: ConfirmDialogVariant
  loading?: boolean
  disabled?: boolean
  /** Jika diisi, user wajib mengetik teks yang sama persis sebelum tombol konfirmasi aktif. */
  confirmTextMatch?: string
  confirmInputLabel?: string
  children?: ReactNode
}

function renderVariantIcon(variant: ConfirmDialogVariant): ReactNode {
  if (variant === 'danger') return <ShieldAlert size={20} aria-hidden="true" />
  if (variant === 'warning') return <AlertTriangle size={20} aria-hidden="true" />
  return <Info size={20} aria-hidden="true" />
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Konfirmasi',
  cancelLabel = 'Batal',
  variant = 'default',
  loading = false,
  disabled = false,
  confirmTextMatch,
  confirmInputLabel,
  children,
}: ConfirmDialogProps) {
  const inputId = useId()
  const [inputValue, setInputValue] = useState('')

  useEffect(() => {
    setInputValue('')
  }, [open, confirmTextMatch])

  useOverlayBackClose(open, () => {
    if (!loading) onClose()
  })

  const expectedText = confirmTextMatch?.trim() ?? ''
  const requiresMatch = expectedText.length > 0
  const isMatchValid = !requiresMatch || inputValue.trim() === expectedText
  const isConfirmDisabled = disabled || loading || !isMatchValid

  const iconMod = variant === 'danger' ? 'is-danger' : variant === 'warning' ? 'is-warning' : ''
  const confirmBtnVariant = variant === 'danger' ? 'danger' : 'primary'

  return (
    <AlertDialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !loading) onClose()
      }}
    >
      <AnimatePresence>
        {open && (
          <AlertDialog.Portal forceMount>
            <AlertDialog.Overlay forceMount asChild>
              <m.div
                className="cluv-modal-overlay"
                data-motion="true"
                initial={OVERLAY_MOTION.initial}
                animate={OVERLAY_MOTION.animate}
                exit={{ ...OVERLAY_MOTION.exit, pointerEvents: 'none' }}
              >
                <AlertDialog.Content forceMount asChild>
                  <m.div
                    className="cluv-modal-box is-sm"
                    data-motion="true"
                    initial={MODAL_MOTION.initial}
                    animate={MODAL_MOTION.animate}
                    exit={MODAL_MOTION.exit}
                  >
                    <div className="cluv-modal-body cluv-confirm-body">
                      <div className="cluv-confirm-top">
                        <div className={`cluv-confirm-icon ${iconMod}`.trim()}>
                          {renderVariantIcon(variant)}
                        </div>
                        <div className="cluv-confirm-title-wrap">
                          <AlertDialog.Title asChild>
                            {typeof title === 'string' ? (
                              <h2 className="cluv-modal-title">{title}</h2>
                            ) : (
                              <div className="cluv-modal-title">{title}</div>
                            )}
                          </AlertDialog.Title>
                          <AlertDialog.Description className="cluv-confirm-desc">
                            {description}
                          </AlertDialog.Description>
                        </div>
                      </div>
                      {requiresMatch && (
                        <Field
                          id={inputId}
                          label={confirmInputLabel ?? `Ketik "${expectedText}" untuk mengonfirmasi`}
                          required
                        >
                          <Input
                            id={inputId}
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                            placeholder={expectedText}
                            autoComplete="off"
                            spellCheck={false}
                            disabled={loading}
                          />
                        </Field>
                      )}
                      {children}
                    </div>

                    <div className="cluv-modal-footer">
                      <AlertDialog.Cancel asChild>
                        <Button variant="outline" size="sm" disabled={loading}>
                          {cancelLabel}
                        </Button>
                      </AlertDialog.Cancel>
                      <AlertDialog.Action asChild>
                        <Button
                          variant={confirmBtnVariant}
                          size="sm"
                          loading={loading}
                          disabled={isConfirmDisabled}
                          onClick={(e) => {
                            e.preventDefault()
                            if (isConfirmDisabled) return
                            onConfirm()
                          }}
                        >
                          {confirmLabel}
                        </Button>
                      </AlertDialog.Action>
                    </div>
                  </m.div>
                </AlertDialog.Content>
              </m.div>
            </AlertDialog.Overlay>
          </AlertDialog.Portal>
        )}
      </AnimatePresence>
    </AlertDialog.Root>
  )
}
