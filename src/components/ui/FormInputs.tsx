import {
  forwardRef,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'
import { cn } from '@/lib/utils'

const BASE_CONTROL_CLASSES =
  'w-full rounded-xl border border-input bg-card px-3.5 text-sm text-foreground placeholder:text-muted-foreground outline-none transition-[border-color,box-shadow] duration-150 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:bg-muted/60 disabled:opacity-60'

function getStateClasses(invalid: boolean, valid: boolean): string {
  if (invalid) return 'border-destructive focus-visible:border-destructive focus-visible:ring-destructive/25'
  if (valid) return 'border-success focus-visible:border-success focus-visible:ring-success/25'
  return ''
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean
  valid?: boolean
  leadingIcon?: ReactNode
  trailingIcon?: ReactNode
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { invalid = false, valid = false, leadingIcon, trailingIcon, className, ...rest },
  ref
) {
  const inputEl = (
    <input
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(
        BASE_CONTROL_CLASSES,
        'h-10',
        leadingIcon && 'pl-9',
        trailingIcon && 'pr-9',
        getStateClasses(invalid, valid),
        className
      )}
      {...rest}
    />
  )

  if (!leadingIcon && !trailingIcon) return inputEl

  return (
    <div className="relative flex w-full items-center">
      {leadingIcon && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-3 inline-flex items-center text-muted-foreground"
        >
          {leadingIcon}
        </span>
      )}
      {inputEl}
      {trailingIcon && (
        <span className="absolute right-3 inline-flex items-center text-muted-foreground">
          {trailingIcon}
        </span>
      )}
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
  { invalid = false, valid = false, options, placeholder, children, className, ...rest },
  ref
) {
  return (
    <select
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(
        BASE_CONTROL_CLASSES,
        'h-10 cursor-pointer pr-8',
        getStateClasses(invalid, valid),
        className
      )}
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
  { invalid = false, valid = false, className, ...rest },
  ref
) {
  return (
    <textarea
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(
        BASE_CONTROL_CLASSES,
        'min-h-[96px] py-2.5 leading-relaxed resize-y',
        getStateClasses(invalid, valid),
        className
      )}
      {...rest}
    />
  )
})
