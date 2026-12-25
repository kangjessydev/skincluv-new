// src/components/auth/AgeGateCheckbox.tsx
// Reusable 18+ age verification checkbox (Invariant 24 — PP No. 33/2026).

interface AgeGateCheckboxProps {
  id: string
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
}

export function AgeGateCheckbox({ id, checked, onChange, disabled = false }: AgeGateCheckboxProps) {
  return (
    <label
      htmlFor={id}
      className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-border bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground transition-colors hover:border-brand-line/70"
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        disabled={disabled}
        required
        className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-primary"
      />
      <span>
        Saya menyatakan berusia <strong className="text-foreground">minimal 18 tahun</strong> dan
        memahami syarat penggunaan layanan Skincluv.
      </span>
    </label>
  )
}
