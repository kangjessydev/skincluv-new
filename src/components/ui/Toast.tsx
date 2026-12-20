// src/components/ui/Toast.tsx
// Universal Mobile-First & Desktop Toast Notification Component
// Cluv Framework standard: Motion AnimatePresence GPU enter/exit, Accessible, Auto-Dismiss Progress

import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X } from 'lucide-react'
import { TOAST_MOTION } from '@/lib/motionFeatures'

export type ToastVariant = 'success' | 'error' | 'warning' | 'info'

export interface ToastProps {
  isOpen: boolean
  onClose: () => void
  variant?: ToastVariant
  title?: string
  message: ReactNode
  /** Duration in ms before auto-dismissing. Set to 0 to disable auto-dismiss. Default is 4000ms. */
  duration?: number
  className?: string
}

const VARIANT_CONFIG: Record<ToastVariant, { icon: ReactNode; wrapClass: string }> = {
  success: { icon: <CheckCircle2 size={16} aria-hidden="true" />, wrapClass: 'is-teal' },
  error: { icon: <AlertTriangle size={16} aria-hidden="true" />, wrapClass: 'is-rose' },
  warning: { icon: <AlertCircle size={16} aria-hidden="true" />, wrapClass: 'is-gold' },
  info: { icon: <Info size={16} aria-hidden="true" />, wrapClass: 'is-blue' },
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
    <div className="cluv-toast-container" role="region" aria-live="polite">
      <AnimatePresence>
        {isOpen && (
          <m.div
            key={`toast-${variant}-${title ?? ''}`}
            className={`cluv-toast is-${variant} ${className}`.trim()}
            data-motion="true"
            role={liveRole}
            aria-atomic="true"
            initial={TOAST_MOTION.initial}
            animate={TOAST_MOTION.animate}
            exit={{ ...TOAST_MOTION.exit, pointerEvents: 'none' }}
          >
            <div className="cluv-toast-inner">
              <div className={`cluv-card-icon-wrap is-sm ${config.wrapClass} cluv-toast-icon-wrap`}>
                {config.icon}
              </div>

              <div className="cluv-toast-content">
                {title && <h4 className="cluv-toast-title">{title}</h4>}
                <div className="cluv-toast-message">{message}</div>
              </div>

              <button
                type="button"
                className="cluv-toast-close"
                onClick={onClose}
                aria-label="Tutup notifikasi"
              >
                <X size={15} aria-hidden="true" />
              </button>
            </div>

            {duration > 0 && (
              <div className="cluv-toast-progress-track">
                <div
                  className="cluv-toast-progress-bar"
                  style={{ animationDuration: `${duration}ms` }}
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
