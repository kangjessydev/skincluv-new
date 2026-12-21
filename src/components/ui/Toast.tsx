import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'
import { TOAST_MOTION } from '@/lib/motionFeatures'
import { cn } from '@/lib/utils'

export type ToastVariant = 'success' | 'error' | 'warning' | 'info'

export interface ToastProps {
  isOpen: boolean
  onClose: () => void
  variant?: ToastVariant
  title?: string
  message: ReactNode
  duration?: number
  className?: string
}

const VARIANT_CONFIG: Record<
  ToastVariant,
  { icon: ReactNode; iconBg: string; border: string; bar: string }
> = {
  success: {
    icon: <CheckCircle2 className="h-4 w-4" aria-hidden="true" />,
    iconBg: 'bg-brand-soft text-brand-foreground',
    border: 'border-brand-line',
    bar: 'bg-primary',
  },
  error: {
    icon: <AlertTriangle className="h-4 w-4" aria-hidden="true" />,
    iconBg: 'bg-danger-soft text-destructive',
    border: 'border-destructive/30',
    bar: 'bg-destructive',
  },
  warning: {
    icon: <AlertCircle className="h-4 w-4" aria-hidden="true" />,
    iconBg: 'bg-gold-soft text-gold',
    border: 'border-gold-line',
    bar: 'bg-gold',
  },
  info: {
    icon: <Info className="h-4 w-4" aria-hidden="true" />,
    iconBg: 'bg-info-soft text-info',
    border: 'border-info/25',
    bar: 'bg-info',
  },
}

export default function Toast({
  isOpen,
  onClose,
  variant = 'success',
  title,
  message,
  duration = 4000,
  className = '',
}: ToastProps) {
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!isOpen || duration <= 0) return
    const timer = setTimeout(() => {
      onCloseRef.current()
    }, duration)
    return () => clearTimeout(timer)
  }, [isOpen, duration])

  if (typeof document === 'undefined') return null

  const config = VARIANT_CONFIG[variant]
  const liveRole = variant === 'error' || variant === 'warning' ? 'alert' : 'status'

  return createPortal(
    <div
      role="region"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-[60] flex justify-center px-4 sm:inset-x-auto sm:right-5 sm:bottom-5 sm:justify-end sm:px-0"
    >
      <AnimatePresence>
        {isOpen && (
          <m.div
            key={`toast-${variant}-${title ?? ''}`}
            data-motion="true"
            role={liveRole}
            aria-atomic="true"
            initial={TOAST_MOTION.initial}
            animate={TOAST_MOTION.animate}
            exit={{ ...TOAST_MOTION.exit, pointerEvents: 'none' }}
            className={cn(
              'pointer-events-auto relative w-full max-w-sm overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-lg',
              config.border,
              className
            )}
          >
            <div className="flex items-start gap-3 p-3.5">
              <div
                className={cn(
                  'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl',
                  config.iconBg
                )}
              >
                {config.icon}
              </div>

              <div className="min-w-0 flex-1 space-y-0.5 pt-0.5">
                {title && <h4 className="text-xs font-bold text-foreground sm:text-sm">{title}</h4>}
                <div className="text-xs leading-relaxed text-foreground/90 sm:text-sm">
                  {message}
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup notifikasi"
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {duration > 0 && (
              <div className="h-0.5 w-full bg-muted">
                <m.div
                  initial={{ scaleX: 1 }}
                  animate={{ scaleX: 0 }}
                  transition={{ duration: duration / 1000, ease: 'linear' }}
                  className={cn('h-full w-full origin-left', config.bar)}
                />
              </div>
            )}
          </m.div>
        )}
      </AnimatePresence>
    </div>,
    document.body
  )
}
