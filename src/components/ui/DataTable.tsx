// src/components/ui/DataTable.tsx
// Generic Type-Safe DataTable<T> with optional Mobile Card List & Keyboard Sortable Headers

import { type ReactNode } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'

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
  if (align === 'right') return 'is-align-right'
  if (align === 'center') return 'is-align-center'
  return ''
}

function renderSortIcon(active: boolean, direction?: SortDirection): ReactNode {
  if (!active) return <ArrowUpDown size={13} aria-hidden="true" />
  return direction === 'asc' ? (
    <ArrowUp size={13} aria-hidden="true" />
  ) : (
    <ArrowDown size={13} aria-hidden="true" />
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
        <tr key={`skeleton-${idx}`} className="cluv-table-loading-row">
          {columns.map((col) => (
            <td key={col.key}>
              <div className="cluv-table-skeleton-bar" aria-hidden="true" />
            </td>
          ))}
        </tr>
      ))
    }

    if (data.length === 0) {
      return (
        <tr>
          <td colSpan={columns.length} className="cluv-table-empty">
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
          className={clickable ? 'is-clickable' : undefined}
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
        >
          {columns.map((col) => (
            <td
              key={col.key}
              className={[
                getAlignClass(col.align),
                col.numeric ? 'is-numeric' : '',
                col.className ?? '',
              ]
                .filter(Boolean)
                .join(' ')}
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
        className={`cluv-table-wrap ${hasMobile ? 'has-mobile-cards' : ''}`.trim()}
        aria-busy={loading || undefined}
      >
        <table className="cluv-table">
          {caption && <caption className="cluv-sr-only">{caption}</caption>}
          <thead>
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
                    className={[getAlignClass(col.align), col.className ?? '']
                      .filter(Boolean)
                      .join(' ')}
                  >
                    {col.sortable && onSort ? (
                      <button
                        type="button"
                        className="cluv-table-sort-btn"
                        onClick={() => onSort(targetKey)}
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
          className={`cluv-table-mobile-list ${hasMobile ? 'has-mobile-cards' : ''}`.trim()}
          aria-busy={loading || undefined}
        >
          {loading ? (
            Array.from({ length: skeletonRows }, (_, idx) => (
              <div key={`m-skeleton-${idx}`} className="cluv-table-mobile-card">
                <div className="cluv-table-skeleton-bar" aria-hidden="true" />
              </div>
            ))
          ) : data.length === 0 ? (
            <div className="cluv-table-mobile-card cluv-table-empty">{emptyState}</div>
          ) : (
            data.map((row) => {
              const clickable = Boolean(onRowClick)
              return (
                <div
                  key={rowKey(row)}
                  className={`cluv-table-mobile-card ${clickable ? 'is-clickable' : ''}`.trim()}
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
