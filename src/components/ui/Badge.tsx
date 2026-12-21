import { type HTMLAttributes, type ReactNode } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full border font-semibold leading-none whitespace-nowrap transition-colors',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary text-primary-foreground',
        brand: 'border-brand-line bg-brand-soft text-brand-foreground',
        teal: 'border-brand-line bg-brand-soft text-brand-foreground',
        pro: 'border-brand-line bg-brand-soft text-brand-foreground',
        secondary: 'border-border bg-secondary text-secondary-foreground',
        slate: 'border-border bg-secondary text-secondary-foreground',
        neutral: 'border-border bg-secondary text-secondary-foreground',
        outline: 'border-border bg-card text-foreground',
        success: 'border-success/25 bg-success-soft text-brand-foreground',
        optimal: 'border-success/25 bg-success-soft text-brand-foreground',
        warning: 'border-warning/30 bg-warning-soft text-warning',
        gold: 'border-gold-line bg-gold-soft text-gold',
        attention: 'border-gold-line bg-gold-soft text-gold',
        destructive: 'border-destructive/25 bg-danger-soft text-destructive',
        danger: 'border-destructive/25 bg-danger-soft text-destructive',
        rose: 'border-destructive/25 bg-danger-soft text-destructive',
        alert: 'border-destructive/25 bg-danger-soft text-destructive',
        purple: 'border-purple/25 bg-purple-soft text-purple',
        info: 'border-info/25 bg-info-soft text-info',
      },
      size: {
        sm: 'px-2 py-0.5 text-[11px]',
        md: 'px-2.5 py-1 text-xs',
      },
    },
    defaultVariants: {
      variant: 'brand',
      size: 'md',
    },
  }
)

export type BadgeVariant = NonNullable<VariantProps<typeof badgeVariants>['variant']>

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  dot?: boolean
  pulse?: boolean
  icon?: ReactNode
}

function Badge({
  variant = 'brand',
  size = 'md',
  dot = false,
  pulse = false,
  icon,
  className,
  children,
  ...rest
}: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant, size }), className)} {...rest}>
      {dot && (
        <span
          className={cn('h-1.5 w-1.5 shrink-0 rounded-full bg-current', pulse && 'animate-pulse')}
          aria-hidden="true"
        />
      )}
      {icon && <span className="inline-flex shrink-0 items-center">{icon}</span>}
      <span>{children}</span>
    </span>
  )
}

export { Badge, badgeVariants }
