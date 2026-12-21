import {
  cloneElement,
  forwardRef,
  isValidElement,
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react'
import { Link, type LinkProps } from 'react-router-dom'
import { cva, type VariantProps } from 'class-variance-authority'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap font-semibold outline-none cursor-pointer transition-[background-color,border-color,color,box-shadow,transform,opacity] duration-150 active:scale-[0.97] active:duration-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-primary-foreground shadow-xs hover:bg-brand-hover',
        default: 'bg-primary text-primary-foreground shadow-xs hover:bg-brand-hover',
        secondary: 'bg-secondary text-secondary-foreground border border-border/70 hover:bg-secondary/80',
        outline: 'border border-border bg-card text-foreground shadow-xs hover:bg-muted/70',
        ghost: 'text-muted-foreground hover:bg-muted hover:text-foreground',
        soft: 'bg-brand-soft text-brand-foreground border border-brand-line/70 hover:bg-brand-soft/80',
        danger: 'bg-destructive text-destructive-foreground shadow-xs hover:bg-destructive/90',
        destructive: 'bg-destructive text-destructive-foreground shadow-xs hover:bg-destructive/90',
        'danger-outline':
          'border border-destructive/35 bg-card text-destructive hover:bg-danger-soft',
        link: 'text-primary underline-offset-4 hover:underline active:scale-100 px-0 h-auto',
      },
      size: {
        sm: 'h-8.5 rounded-lg px-3 text-xs',
        md: 'h-10 rounded-xl px-4 text-sm',
        default: 'h-10 rounded-xl px-4 text-sm',
        lg: 'h-11 rounded-xl px-6 text-sm',
        icon: 'h-10 w-10 rounded-xl p-0',
        'icon-sm': 'h-9 w-9 rounded-lg p-0',
      },
      radius: {
        default: '',
        pill: 'rounded-full',
        rounded: 'rounded-2xl',
        sm: 'rounded-md',
        none: 'rounded-none',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
      radius: 'default',
    },
  }
)

export type ButtonVariant = NonNullable<VariantProps<typeof buttonVariants>['variant']>
export type ButtonSize = NonNullable<VariantProps<typeof buttonVariants>['size']>
export type ButtonRadius = NonNullable<VariantProps<typeof buttonVariants>['radius']>

interface BaseButtonCustomProps {
  variant?: ButtonVariant
  size?: ButtonSize
  radius?: ButtonRadius
  pill?: boolean
  block?: boolean
  stackMobile?: boolean
  loading?: boolean
  disabled?: boolean
  asChild?: boolean
  iconLeft?: ReactNode
  iconRight?: ReactNode
  children: ReactNode
}

export type ButtonAsButton = BaseButtonCustomProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof BaseButtonCustomProps> & {
    to?: never
    href?: never
  }

export type ButtonAsLink = BaseButtonCustomProps &
  Omit<LinkProps, keyof BaseButtonCustomProps> & {
    to: string
    href?: never
  }

export type ButtonAsAnchor = BaseButtonCustomProps &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof BaseButtonCustomProps> & {
    href: string
    to?: never
  }

export type ButtonProps = ButtonAsButton | ButtonAsLink | ButtonAsAnchor

const Button = forwardRef<HTMLButtonElement | HTMLAnchorElement, ButtonProps>(function Button(
  props,
  ref
) {
  const {
    variant = 'primary',
    size = 'md',
    radius = 'default',
    pill = false,
    block = false,
    stackMobile = false,
    loading = false,
    disabled = false,
    asChild = false,
    iconLeft,
    iconRight,
    className = '',
    children,
    ...rest
  } = props

  const resolvedRadius = pill ? 'pill' : radius
  const classes = cn(
    buttonVariants({ variant, size, radius: resolvedRadius }),
    block && 'w-full',
    stackMobile && 'w-full sm:w-auto',
    loading && 'cursor-wait',
    className
  )

  if (asChild && isValidElement<{ className?: string }>(children)) {
    const child = children as ReactElement<{ className?: string }>
    return cloneElement(child, {
      className: cn(classes, child.props.className),
    })
  }

  const content = (
    <>
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
      ) : (
        iconLeft && <span className="inline-flex shrink-0 items-center">{iconLeft}</span>
      )}
      <span>{children}</span>
      {!loading && iconRight && (
        <span className="inline-flex shrink-0 items-center">{iconRight}</span>
      )}
    </>
  )

  if ('to' in props && props.to) {
    const { to, onClick, ...linkRest } = rest as Omit<LinkProps, keyof BaseButtonCustomProps> & {
      to: string
    }
    return (
      <Link
        ref={ref as Ref<HTMLAnchorElement>}
        to={to}
        className={classes}
        aria-disabled={disabled || loading ? true : undefined}
        tabIndex={disabled || loading ? -1 : undefined}
        onClick={(e) => {
          if (disabled || loading) {
            e.preventDefault()
            return
          }
          onClick?.(e)
        }}
        {...linkRest}
      >
        {content}
      </Link>
    )
  }

  if ('href' in props && props.href) {
    const { href, onClick, ...anchorRest } = rest as Omit<
      AnchorHTMLAttributes<HTMLAnchorElement>,
      keyof BaseButtonCustomProps
    > & { href: string }
    return (
      <a
        ref={ref as Ref<HTMLAnchorElement>}
        href={href}
        className={classes}
        aria-disabled={disabled || loading ? true : undefined}
        tabIndex={disabled || loading ? -1 : undefined}
        onClick={(e) => {
          if (disabled || loading) {
            e.preventDefault()
            return
          }
          onClick?.(e)
        }}
        {...anchorRest}
      >
        {content}
      </a>
    )
  }

  const { type = 'button', ...buttonRest } = rest as ButtonHTMLAttributes<HTMLButtonElement>
  return (
    <button
      ref={ref as Ref<HTMLButtonElement>}
      type={type}
      className={classes}
      disabled={disabled || loading}
      {...buttonRest}
    >
      {content}
    </button>
  )
})
Button.displayName = 'Button'

export { Button, buttonVariants }
