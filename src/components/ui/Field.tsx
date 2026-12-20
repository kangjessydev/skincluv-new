// src/components/ui/Field.tsx
// Accessible Form Field Wrapper (label htmlFor, required indicator, help/error & automatic aria wiring)

import { cloneElement, isValidElement, useId, type ReactNode } from 'react'

export interface FieldProps {
  id?: string
  label?: ReactNode
  required?: boolean
  hint?: ReactNode
  error?: ReactNode
  labelAction?: ReactNode
  className?: string
  children: ReactNode
}

export function Field({
  id,
  label,
  required = false,
  hint,
  error,
  labelAction,
  className = '',
  children,
}: FieldProps) {
  const generatedId = useId()
  const baseId = id ?? generatedId
  const helpId = hint ? `${baseId}-hint` : undefined
  const errorId = error ? `${baseId}-error` : undefined
  const describedBy = errorId ?? helpId

  let control = children
  if (isValidElement<Record<string, unknown>>(children)) {
    const patch: Record<string, unknown> = {}
    if (describedBy && children.props['aria-describedby'] === undefined) {
      patch['aria-describedby'] = describedBy
    }
    if (error && children.props['aria-invalid'] === undefined) {
      patch['aria-invalid'] = true
    }
    if (Object.keys(patch).length > 0) {
      control = cloneElement(children, patch)
    }
  }

  return (
    <div className={`cluv-field ${className}`.trim()}>
      {(label || labelAction) && (
        <div className="cluv-field-label-row">
          {label && (
            <label htmlFor={id} className="cluv-label">
              {label}
              {required && (
                <span className="cluv-field-required" aria-hidden="true">
                  *
                </span>
              )}
            </label>
          )}
          {labelAction}
        </div>
      )}

      {control}

      {error ? (
        <p id={errorId} className="cluv-field-error" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={helpId} className="cluv-field-help">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
