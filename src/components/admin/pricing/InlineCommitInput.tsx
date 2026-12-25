import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { cn } from '@/lib/utils'

interface InlineCommitInputProps {
  value: string | number
  type?: 'text' | 'number' | 'date'
  min?: number
  max?: number
  step?: number
  disabled?: boolean
  placeholder?: string
  ariaLabel: string
  className?: string
  onCommit: (rawDraft: string) => Promise<boolean>
}

export function InlineCommitInput({
  value,
  type = 'text',
  min,
  max,
  step,
  disabled = false,
  placeholder,
  ariaLabel,
  className = '',
  onCommit,
}: InlineCommitInputProps) {
  const stringValue = String(value)
  const [draft, setDraft] = useState(stringValue)
  const [isSaving, setIsSaving] = useState(false)
  const skipBlurCommitRef = useRef(false)
  const committingRef = useRef(false)

  useEffect(() => {
    setDraft(stringValue)
  }, [stringValue])

  const handleBlur = async () => {
    if (skipBlurCommitRef.current) {
      skipBlurCommitRef.current = false
      return
    }
    if (disabled || committingRef.current) return

    const normalizedDraft = type === 'text' ? draft.trim() : draft
    const normalizedInitial = type === 'text' ? stringValue.trim() : stringValue
    if (normalizedDraft === normalizedInitial) {
      if (draft !== stringValue) setDraft(stringValue)
      return
    }

    committingRef.current = true
    setIsSaving(true)
    const ok = await onCommit(draft)
    committingRef.current = false
    setIsSaving(false)

    if (!ok) {
      setDraft(stringValue)
    }
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.stopPropagation()
      skipBlurCommitRef.current = true
      setDraft(stringValue)
      e.currentTarget.blur()
    } else if (e.key === 'Enter') {
      e.preventDefault()
      e.currentTarget.blur()
    }
  }

  return (
    <input
      type={type}
      min={min}
      max={max}
      step={step}
      value={draft}
      disabled={disabled || isSaving}
      placeholder={placeholder}
      aria-label={ariaLabel}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => void handleBlur()}
      onKeyDown={handleKeyDown}
      className={cn(
        'h-8.5 rounded-lg border border-input bg-card px-2.5 text-xs font-medium text-foreground outline-none transition-[border-color,box-shadow] duration-150',
        'focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30',
        'disabled:cursor-not-allowed disabled:bg-muted/70 disabled:text-muted-foreground',
        type === 'number' && 'tabular-nums text-right',
        isSaving && 'opacity-60 cursor-wait',
        className
      )}
    />
  )
}
