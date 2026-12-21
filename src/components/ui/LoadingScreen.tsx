import { Skeleton } from './SkeletonLoader'

export default function LoadingScreen() {
  return (
    <div
      role="status"
      aria-label="Memuat aplikasi..."
      className="flex min-h-dvh w-full flex-col bg-background"
    >
      <div className="flex h-16 items-center justify-between border-b border-border bg-card px-5 lg:px-8">
        <Skeleton className="h-7 w-28 rounded-lg" />
        <div className="flex items-center gap-3">
          <Skeleton className="h-8 w-20 rounded-full" />
          <Skeleton className="h-9 w-9 rounded-full" />
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-5 lg:p-8">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-7 w-56 rounded-lg" />
          <Skeleton className="h-4 w-80 max-w-full rounded-md" />
        </div>

        <Skeleton className="h-36 w-full rounded-2xl" />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Skeleton className="h-44 w-full rounded-2xl" />
          <Skeleton className="h-44 w-full rounded-2xl" />
          <Skeleton className="h-44 w-full rounded-2xl" />
        </div>
      </div>
    </div>
  )
}
