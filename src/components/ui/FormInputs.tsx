// src/components/ui/FormInputs.tsx
// Canonical Cluv Form Input Primitives: Input, Select, Textarea (zero hex, accessible focus & validation)

import {
  forwardRef,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean
  valid?: boolean
  leadingIcon?: ReactNode
  trailingIcon?: ReactNode
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { invalid = false, valid = false, leadingIcon, trailingIcon, className = '', ...rest },
  ref
) {
  const stateClass = invalid ? 'is-invalid' : valid ? 'is-valid' : ''
  const inputEl = (
    <input
      ref={ref}
      aria-invalid={invalid || undefined}
      className={`cluv-input ${stateClass} ${className}`.trim()}
      {...rest}
    />
  )

  if (!leadingIcon && !trailingIcon) return inputEl

  const wrapClass = [
    'cluv-input-wrap',
    leadingIcon ? 'has-leading-icon' : '',
    trailingIcon ? 'has-trailing-icon' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={wrapClass}>
      {leadingIcon && (
        <span className="cluv-input-icon is-leading" aria-hidden="true">
          {leadingIcon}
        </span>
      )}
      {inputEl}
      {trailingIcon && <span className="cluv-input-icon is-trailing">{trailingIcon}</span>}
    </div>
  )
})

export interface SelectOption {
  value: string
  label: string
  disabled?: boolean
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  invalid?: boolean
  valid?: boolean
  options?: readonly SelectOption[]
  placeholder?: string
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { invalid = false, valid = false, options, placeholder, children, className = '', ...rest },
  ref
) {
  const stateClass = invalid ? 'is-invalid' : valid ? 'is-valid' : ''
  return (
    <select
      ref={ref}
      aria-invalid={invalid || undefined}
      className={`cluv-select ${stateClass} ${className}`.trim()}
      {...rest}
    >
      {placeholder && (
        <option value="" disabled>
          {placeholder}
        </option>
      )}
      {options
        ? options.map((opt) => (
            <option key={opt.value} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </option>
          ))
        : children}
    </select>
  )
})

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean
  valid?: boolean
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { invalid = false, valid = false, className = '', ...rest },
  ref
) {
  const stateClass = invalid ? 'is-invalid' : valid ? 'is-valid' : ''
  return (
    <textarea
      ref={ref}
      aria-invalid={invalid || undefined}
      className={`cluv-textarea ${stateClass} ${className}`.trim()}
      {...rest}
    />
  )
})
