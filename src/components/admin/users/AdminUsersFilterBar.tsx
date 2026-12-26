import { Crown, Filter, Search, X, Zap } from 'lucide-react'
import { Card, Input, Select } from '@/components/ui'
import { cn } from '@/lib/utils'
import type { AdminUsersKpis, UserRoleFilter, UserTierFilter } from './types'

interface AdminUsersFilterBarProps {
  searchQuery: string
  onSearchChange: (val: string) => void
  tierFilter: UserTierFilter
  onTierFilterChange: (tier: UserTierFilter) => void
  roleFilter: UserRoleFilter
  onRoleFilterChange: (role: UserRoleFilter) => void
  kpis: AdminUsersKpis
}

export function AdminUsersFilterBar({
  searchQuery,
  onSearchChange,
  tierFilter,
  onTierFilterChange,
  roleFilter,
  onRoleFilterChange,
  kpis,
}: AdminUsersFilterBarProps) {
  const freeUsers = Math.max(0, kpis.total_users - kpis.active_subscribers)

  const chipClass = (active: boolean) =>
    cn(
      'inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-xs font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
      active
        ? 'border-brand-line bg-brand-soft text-brand-foreground'
        : 'border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground'
    )

  return (
    <Card size="sm">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="w-full xl:max-w-sm">
          <Input
            type="text"
            aria-label="Cari nama, username, atau UID"
            placeholder="Cari nama, username, UID…"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            leadingIcon={<Search className="h-4 w-4" />}
            trailingIcon={
              searchQuery ? (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Bersihkan pencarian"
                  className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : undefined
            }
          />
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Filter paket akses"
          >
            <button
              type="button"
              className={chipClass(tierFilter === 'ALL')}
              onClick={() => onTierFilterChange('ALL')}
            >
              Semua ({kpis.total_users.toLocaleString('id-ID')})
            </button>
            <button
              type="button"
              className={chipClass(tierFilter === 'COMPLY_MONTHLY')}
              onClick={() => onTierFilterChange('COMPLY_MONTHLY')}
            >
              <Zap className="h-3 w-3" aria-hidden="true" /> Comply ({kpis.comply_subscribers})
            </button>
            <button
              type="button"
              className={chipClass(tierFilter === 'BRAND_SUITE_MONTHLY')}
              onClick={() => onTierFilterChange('BRAND_SUITE_MONTHLY')}
            >
              <Crown className="h-3 w-3" aria-hidden="true" /> Brand Suite ({kpis.brand_suite_subscribers})
            </button>
            {kpis.pro_subscribers > 0 && (
              <button
                type="button"
                className={chipClass(tierFilter === 'PRO')}
                onClick={() => onTierFilterChange('PRO')}
              >
                <Crown className="h-3 w-3" aria-hidden="true" /> PRO ({kpis.pro_subscribers})
              </button>
            )}
            {kpis.glow_subscribers > 0 && (
              <button
                type="button"
                className={chipClass(tierFilter === 'GLOW')}
                onClick={() => onTierFilterChange('GLOW')}
              >
                <Zap className="h-3 w-3" aria-hidden="true" /> Glow ({kpis.glow_subscribers})
              </button>
            )}
            <button
              type="button"
              className={chipClass(tierFilter === 'FREE')}
              onClick={() => onTierFilterChange('FREE')}
            >
              Free ({freeUsers.toLocaleString('id-ID')})
            </button>
          </div>

          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <Select
              aria-label="Filter hak akses role"
              value={roleFilter}
              onChange={(e) => onRoleFilterChange(e.target.value as UserRoleFilter)}
              className="h-9 min-w-[170px] text-xs font-medium"
            >
              <option value="ALL">Semua Role</option>
              <option value="CUSTOMER">Customer Biasa</option>
              <option value="SUPER">Super Admin</option>
              <option value="TECH">Tech Lead</option>
              <option value="BUSINESS">Business Lead</option>
              <option value="SUPPORT">Customer Support</option>
              <option value="CLINICAL">Formula Reviewer</option>
              <option value="ADMIN">Semua Staf</option>
            </Select>
          </div>
        </div>
      </div>
    </Card>
  )
}
