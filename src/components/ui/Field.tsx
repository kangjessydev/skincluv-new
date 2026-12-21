import { cloneElement, isValidElement, useId, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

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
    <div className={cn('flex flex-col gap-1.5', className)}>
      {(label || labelAction) && (
        <div className="flex items-center justify-between gap-2">
          {label && (
            <label htmlFor={id} className="text-xs font-semibold text-foreground sm:text-sm">
              {label}
              {required && (
                <span className="ml-0.5 text-destructive" aria-hidden="true">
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
        <p id={errorId} className="text-xs font-medium text-destructive" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={helpId} className="text-xs leading-relaxed text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
