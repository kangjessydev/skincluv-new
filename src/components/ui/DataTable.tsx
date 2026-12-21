import { type ReactNode } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'
import { cn } from '@/lib/utils'

export type SortDirection = 'asc' | 'desc'

export interface DataTableColumn<T> {
  key: string
  header: ReactNode
  render: (row: T) => ReactNode
  align?: 'left' | 'center' | 'right'
  numeric?: boolean
  sortable?: boolean
  sortKey?: string
  className?: string
}

export interface DataTableProps<T> {
  columns: readonly DataTableColumn<T>[]
  data: readonly T[]
  rowKey: (row: T) => string
  mobileCardRender?: (row: T) => ReactNode
  emptyState?: ReactNode
  loading?: boolean
  skeletonRows?: number
  onRowClick?: (row: T) => void
  sortBy?: string
  sortDirection?: SortDirection
  onSort?: (key: string) => void
  caption?: string
  className?: string
}

function getAlignClass(align?: 'left' | 'center' | 'right'): string {
  if (align === 'right') return 'text-right'
  if (align === 'center') return 'text-center'
  return 'text-left'
}

function renderSortIcon(active: boolean, direction?: SortDirection): ReactNode {
  if (!active) return <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
  return direction === 'asc' ? (
    <ArrowUp className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
  ) : (
    <ArrowDown className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
  )
}

export function DataTable<T>({
  columns,
  data,
  rowKey,
  mobileCardRender,
  emptyState = 'Belum ada data untuk ditampilkan.',
  loading = false,
  skeletonRows = 4,
  onRowClick,
  sortBy,
  sortDirection,
  onSort,
  caption,
  className = '',
}: DataTableProps<T>) {
  const hasMobile = Boolean(mobileCardRender)

  const renderDesktopBody = () => {
    if (loading) {
      return Array.from({ length: skeletonRows }, (_, idx) => (
        <tr key={`skeleton-${idx}`} className="border-t border-border">
          {columns.map((col) => (
            <td key={col.key} className="px-4 py-3.5">
              <div className="h-4 w-3/4 animate-pulse rounded bg-muted" aria-hidden="true" />
            </td>
          ))}
        </tr>
      ))
    }

    if (data.length === 0) {
      return (
        <tr>
          <td
            colSpan={columns.length}
            className="px-4 py-10 text-center text-sm text-muted-foreground"
          >
            {emptyState}
          </td>
        </tr>
      )
    }

    return data.map((row) => {
      const key = rowKey(row)
      const clickable = Boolean(onRowClick)
      return (
        <tr
          key={key}
          tabIndex={clickable ? 0 : undefined}
          onClick={clickable ? () => onRowClick?.(row) : undefined}
          onKeyDown={
            clickable
              ? (e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onRowClick?.(row)
                  }
                }
              : undefined
          }
          className={cn(
            'border-t border-border transition-colors',
            clickable &&
              'cursor-pointer hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring'
          )}
        >
          {columns.map((col) => (
            <td
              key={col.key}
              className={cn(
                'px-4 py-3 text-sm text-foreground',
                getAlignClass(col.align),
                col.numeric && 'tabular-nums',
                col.className
              )}
            >
              {col.render(row)}
            </td>
          ))}
        </tr>
      )
    })
  }

  return (
    <div className={className}>
      <div
        aria-busy={loading || undefined}
        className={cn(
          'w-full overflow-x-auto rounded-2xl border border-border bg-card shadow-xs',
          hasMobile && 'hidden md:block'
        )}
      >
        <table className="w-full border-collapse">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead className="bg-muted/55">
            <tr>
              {columns.map((col) => {
                const targetKey = col.sortKey ?? col.key
                const isSorted = Boolean(col.sortable && sortBy === targetKey)
                const ariaSort = col.sortable
                  ? isSorted
                    ? sortDirection === 'asc'
                      ? 'ascending'
                      : 'descending'
                    : 'none'
                  : undefined
                return (
                  <th
                    key={col.key}
                    scope="col"
                    aria-sort={ariaSort}
                    className={cn(
                      'px-4 py-3 text-xs font-bold uppercase tracking-wider text-muted-foreground whitespace-nowrap',
                      getAlignClass(col.align),
                      col.className
                    )}
                  >
                    {col.sortable && onSort ? (
                      <button
                        type="button"
                        onClick={() => onSort(targetKey)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <span>{col.header}</span>
                        {renderSortIcon(isSorted, sortDirection)}
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>{renderDesktopBody()}</tbody>
        </table>
      </div>

      {mobileCardRender && (
        <div
          aria-busy={loading || undefined}
          className="flex flex-col gap-3 md:hidden"
        >
          {loading ? (
            Array.from({ length: skeletonRows }, (_, idx) => (
              <div
                key={`m-skeleton-${idx}`}
                className="rounded-2xl border border-border bg-card p-4"
              >
                <div className="h-14 w-full animate-pulse rounded-lg bg-muted" aria-hidden="true" />
              </div>
            ))
          ) : data.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card px-4 py-8 text-center text-sm text-muted-foreground">
              {emptyState}
            </div>
          ) : (
            data.map((row) => {
              const clickable = Boolean(onRowClick)
              return (
                <div
                  key={rowKey(row)}
                  role={clickable ? 'button' : undefined}
                  tabIndex={clickable ? 0 : undefined}
                  onClick={clickable ? () => onRowClick?.(row) : undefined}
                  onKeyDown={
                    clickable
                      ? (e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            onRowClick?.(row)
                          }
                        }
                      : undefined
                  }
                  className={cn(
                    'rounded-2xl border border-border bg-card p-4 shadow-xs',
                    clickable &&
                      'cursor-pointer transition-colors hover:border-brand-line focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                  )}
                >
                  {mobileCardRender(row)}
                </div>
              )
            })
          )}
        </div>
      )}
    </div>
  )
}
