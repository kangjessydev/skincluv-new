import { Children, forwardRef, isValidElement, type HTMLAttributes, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

export type CardVariant = 'default' | 'tinted' | 'flat'
export type CardSize = 'none' | 'sm' | 'md' | 'lg'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant
  size?: CardSize
  padding?: CardSize
  hoverable?: boolean
  interactive?: boolean
  children?: ReactNode
}

const VARIANT_CLASSES: Record<CardVariant, string> = {
  default: 'border border-border bg-card shadow-xs',
  tinted: 'border border-brand-line/70 bg-brand-soft/60',
  flat: 'border border-border/80 bg-muted/40 shadow-none',
}

const PADDING_CLASSES: Record<CardSize, string> = {
  none: 'p-0',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6 sm:p-7',
}

const CARD_SLOT_NAMES = new Set(['CardHeader', 'CardContent', 'CardFooter'])

function hasCardSlotChild(children: ReactNode): boolean {
  return Children.toArray(children).some((child) => {
    if (!isValidElement(child)) return false
    const t = child.type
    if (typeof t !== 'function' && (typeof t !== 'object' || t === null)) return false
    const displayName = (t as { displayName?: string }).displayName
    return typeof displayName === 'string' && CARD_SLOT_NAMES.has(displayName)
  })
}

const Card = forwardRef<HTMLDivElement, CardProps>(function Card(
  {
    variant = 'default',
    size,
    padding,
    hoverable = false,
    interactive = false,
    className,
    children,
    ...rest
  },
  ref
) {
  const explicitPad = padding ?? size
  const shouldApplyDefaultPad = explicitPad === undefined && !hasCardSlotChild(children)
  const padClass =
    explicitPad !== undefined
      ? PADDING_CLASSES[explicitPad]
      : shouldApplyDefaultPad
        ? PADDING_CLASSES.md
        : ''

  return (
    <div
      ref={ref}
      data-variant={variant}
      className={cn(
        'rounded-2xl text-card-foreground',
        VARIANT_CLASSES[variant],
        padClass,
        (hoverable || interactive) &&
          'transition-[border-color,box-shadow,transform] duration-150 hover:border-brand-line hover:shadow-sm',
        className
      )}
      {...rest}
    >
      {children}
    </div>
  )
})
Card.displayName = 'Card'

const CardHeader = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('flex flex-col gap-1.5 p-5 sm:p-6', className)} {...props} />
  )
)
CardHeader.displayName = 'CardHeader'

const CardTitle = forwardRef<HTMLHeadingElement, HTMLAttributes<HTMLHeadingElement>>(
  ({ className, ...props }, ref) => (
    <h3
      ref={ref}
      className={cn('text-base font-bold leading-snug tracking-tight text-foreground', className)}
      {...props}
    />
  )
)
CardTitle.displayName = 'CardTitle'

const CardDescription = forwardRef<HTMLParagraphElement, HTMLAttributes<HTMLParagraphElement>>(
  ({ className, ...props }, ref) => (
    <p ref={ref} className={cn('text-sm leading-relaxed text-muted-foreground', className)} {...props} />
  )
)
CardDescription.displayName = 'CardDescription'

const CardContent = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('px-5 pb-5 sm:px-6 sm:pb-6', className)} {...props} />
  )
)
CardContent.displayName = 'CardContent'

const CardFooter = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn('flex items-center gap-2 border-t border-border/70 px-5 py-3.5 sm:px-6', className)}
      {...props}
    />
  )
)
CardFooter.displayName = 'CardFooter'

export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter }
