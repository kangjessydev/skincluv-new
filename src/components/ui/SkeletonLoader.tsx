import { type CSSProperties, type HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  width?: string | number
  height?: string | number
  radius?: string
}

export function Skeleton({ width, height, radius, className, style, ...rest }: SkeletonProps) {
  const dynamicStyle: CSSProperties | undefined =
    width !== undefined || height !== undefined || radius !== undefined || style
      ? {
          ...(width !== undefined ? { width: typeof width === 'number' ? `${width}px` : width } : {}),
          ...(height !== undefined
            ? { height: typeof height === 'number' ? `${height}px` : height }
            : {}),
          ...(radius !== undefined ? { borderRadius: radius } : {}),
          ...style,
        }
      : undefined

  return (
    <div
      aria-hidden="true"
      className={cn('block animate-pulse rounded-lg bg-muted', className)}
      style={dynamicStyle}
      {...rest}
    />
  )
}

export function SkeletonText({ lines = 1, className = '' }: { lines?: number; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          className={cn('h-3.5', i === lines - 1 && lines > 1 ? 'w-2/3' : 'w-full')}
        />
      ))}
    </div>
  )
}

export function SkeletonCard({ height = 200 }: { height?: number }) {
  return (
    <div className="flex flex-col gap-3">
      <Skeleton height={height} className="w-full rounded-2xl" />
      <SkeletonText lines={2} />
    </div>
  )
}
