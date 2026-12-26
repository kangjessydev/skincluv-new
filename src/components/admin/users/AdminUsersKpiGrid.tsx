import { Coins, Crown, Users, Zap } from 'lucide-react'
import { Card } from '@/components/ui'
import type { AdminUsersKpis } from './types'

interface AdminUsersKpiGridProps {
  kpis: AdminUsersKpis
}

export function AdminUsersKpiGrid({ kpis }: AdminUsersKpiGridProps) {
  const freeUsers = Math.max(0, kpis.total_users - kpis.active_subscribers)
  const breakdownParts: string[] =
    kpis.tier_breakdown.length > 0
      ? kpis.tier_breakdown.map((b) => `${b.tier_name.replace(/^Skincluv\s+/i, '')} ${b.count}`)
      : [
          `Comply ${kpis.comply_subscribers}`,
          `Brand Suite ${kpis.brand_suite_subscribers}`,
          ...(kpis.glow_subscribers > 0 ? [`Glow ${kpis.glow_subscribers}`] : []),
          ...(kpis.pro_subscribers > 0 ? [`PRO ${kpis.pro_subscribers}`] : []),
        ]

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Card size="sm" className="flex flex-col gap-1.5">
        <span
          aria-hidden="true"
          className="mb-1.5 flex h-9 w-9 items-center justify-center rounded-xl border border-brand-line/70 bg-brand-soft text-brand-foreground"
        >
          <Users className="h-[18px] w-[18px]" />
        </span>
        <span className="text-xs font-semibold text-muted-foreground">Total Pengguna</span>
        <span className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
          {kpis.total_users.toLocaleString('id-ID')}
        </span>
        <span className="text-xs text-muted-foreground tabular-nums">
          {kpis.staff_count.toLocaleString('id-ID')} staf pengelola terdaftar
        </span>
      </Card>

      <Card size="sm" className="flex flex-col gap-1.5">
        <span
          aria-hidden="true"
          className="mb-1.5 flex h-9 w-9 items-center justify-center rounded-xl border border-gold-line bg-gold-soft text-gold"
        >
          <Crown className="h-[18px] w-[18px]" />
        </span>
        <span className="text-xs font-semibold text-muted-foreground">Subscriber Berbayar</span>
        <span className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
          {kpis.active_subscribers.toLocaleString('id-ID')}
        </span>
        <span className="text-xs text-muted-foreground tabular-nums">
          {breakdownParts.join(' · ')} aktif
        </span>
      </Card>

      <Card size="sm" className="flex flex-col gap-1.5">
        <span
          aria-hidden="true"
          className="mb-1.5 flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-secondary text-muted-foreground"
        >
          <Zap className="h-[18px] w-[18px]" />
        </span>
        <span className="text-xs font-semibold text-muted-foreground">Akun Non-Berbayar</span>
        <span className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
          {freeUsers.toLocaleString('id-ID')}
        </span>
        <span className="text-xs text-muted-foreground">Akses alat gratis &amp; kuota terbatas</span>
      </Card>

      <Card size="sm" className="flex flex-col gap-1.5">
        <span
          aria-hidden="true"
          className="mb-1.5 flex h-9 w-9 items-center justify-center rounded-xl border border-gold-line bg-gold-soft text-gold"
        >
          <Coins className="h-[18px] w-[18px]" />
        </span>
        <span className="text-xs font-semibold text-muted-foreground">
          Total AI Credits Beredar
        </span>
        <span className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
          {kpis.total_credits_circulating.toLocaleString('id-ID')}
        </span>
        <span className="text-xs text-muted-foreground">Saldo AI Credits seluruh akun</span>
      </Card>
    </div>
  )
}
