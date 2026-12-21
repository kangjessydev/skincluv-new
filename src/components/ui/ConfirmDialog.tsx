import { useEffect, useId, useState, type ReactNode } from 'react'
import * as AlertDialog from '@radix-ui/react-alert-dialog'
import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { AlertTriangle, Info, ShieldAlert } from 'lucide-react'
import { useOverlayBackClose } from '@/hooks/useOverlayBackClose'
import { MODAL_MOTION, OVERLAY_MOTION } from '@/lib/motionFeatures'
import { cn } from '@/lib/utils'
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
  confirmTextMatch?: string
  confirmInputLabel?: string
  children?: ReactNode
}

function renderVariantIcon(variant: ConfirmDialogVariant): ReactNode {
  if (variant === 'danger') return <ShieldAlert className="h-5 w-5" aria-hidden="true" />
  if (variant === 'warning') return <AlertTriangle className="h-5 w-5" aria-hidden="true" />
  return <Info className="h-5 w-5" aria-hidden="true" />
}

const ICON_TONES: Record<ConfirmDialogVariant, string> = {
  default: 'border-brand-line bg-brand-soft text-brand-foreground',
  warning: 'border-gold-line bg-gold-soft text-gold',
  danger: 'border-destructive/30 bg-danger-soft text-destructive',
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
                data-motion="true"
                initial={OVERLAY_MOTION.initial}
                animate={OVERLAY_MOTION.animate}
                exit={{ ...OVERLAY_MOTION.exit, pointerEvents: 'none' }}
                className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/45 p-4 backdrop-blur-[2px]"
              >
                <AlertDialog.Content forceMount asChild>
                  <m.div
                    data-motion="true"
                    initial={MODAL_MOTION.initial}
                    animate={MODAL_MOTION.animate}
                    exit={MODAL_MOTION.exit}
                    className="flex max-h-[88dvh] w-full max-w-[440px] flex-col overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-xl outline-none"
                  >
                    <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5 overscroll-contain sm:p-6">
                      <div className="flex items-start gap-3.5">
                        <div
                          className={cn(
                            'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border',
                            ICON_TONES[variant]
                          )}
                        >
                          {renderVariantIcon(variant)}
                        </div>
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <AlertDialog.Title asChild>
                            {typeof title === 'string' ? (
                              <h2 className="text-base font-bold leading-snug text-foreground">
                                {title}
                              </h2>
                            ) : (
                              <div className="text-base font-bold leading-snug text-foreground">
                                {title}
                              </div>
                            )}
                          </AlertDialog.Title>
                          <AlertDialog.Description className="text-sm leading-relaxed text-muted-foreground">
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

                    <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-border bg-muted/30 px-5 py-3.5 sm:px-6">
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
