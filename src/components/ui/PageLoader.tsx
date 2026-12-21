import { Skeleton } from './SkeletonLoader'

export default function PageLoader() {
  return (
    <div
      role="status"
      aria-label="Memuat halaman..."
      className="mx-auto flex w-full max-w-5xl flex-col gap-5 p-5 lg:p-8"
    >
      <div className="flex flex-col gap-2">
        <Skeleton className="h-6 w-44 rounded-lg" />
        <Skeleton className="h-3.5 w-64 max-w-full rounded-md" />
      </div>

      <Skeleton className="h-44 w-full rounded-2xl" />

      <div className="flex flex-col gap-3">
        <Skeleton className="h-14 w-full rounded-xl" />
        <Skeleton className="h-14 w-full rounded-xl" />
      </div>
    </div>
  )
}
