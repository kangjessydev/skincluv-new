import { Coins, Crown, Users, Zap } from 'lucide-react'
import type { AdminUsersKpis } from './types'

interface AdminUsersKpiGridProps {
  kpis: AdminUsersKpis
}

export function AdminUsersKpiGrid({ kpis }: AdminUsersKpiGridProps) {
  const freeUsers = Math.max(0, kpis.total_users - kpis.active_subscribers)

  return (
    <div className="cluv-stat-grid cols-4">
      <div className="cluv-stat-card">
        <div className="cluv-card-icon-wrap is-teal cluv-mb-3">
          <Users size={18} />
        </div>
        <div className="cluv-stat-label">Total Pengguna</div>
        <div className="cluv-stat-value cluv-tabular-nums">
          {kpis.total_users.toLocaleString('id-ID')}
        </div>
        <div className="cluv-stat-subtext cluv-tabular-nums">
          {kpis.staff_count.toLocaleString('id-ID')} staf pengelola terdaftar
        </div>
      </div>

      <div className="cluv-stat-card">
        <div className="cluv-card-icon-wrap is-gold cluv-mb-3">
          <Crown size={18} />
        </div>
        <div className="cluv-stat-label">Subscriber Berbayar</div>
        <div className="cluv-stat-value cluv-tabular-nums">
          {kpis.active_subscribers.toLocaleString('id-ID')}
        </div>
        <div className="cluv-stat-subtext cluv-tabular-nums">
          Glow {kpis.glow_subscribers} · PRO {kpis.pro_subscribers} aktif
        </div>
      </div>

      <div className="cluv-stat-card">
        <div className="cluv-card-icon-wrap is-neutral cluv-mb-3">
          <Zap size={18} />
        </div>
        <div className="cluv-stat-label">Akun Non-Berbayar</div>
        <div className="cluv-stat-value cluv-tabular-nums">
          {freeUsers.toLocaleString('id-ID')}
        </div>
        <div className="cluv-stat-subtext">Akses kuota gratis &amp; Misi Glow</div>
      </div>

      <div className="cluv-stat-card">
        <div className="cluv-card-icon-wrap is-gold cluv-mb-3">
          <Coins size={18} />
        </div>
        <div className="cluv-stat-label">Total AI Credits Beredar</div>
        <div className="cluv-stat-value cluv-tabular-nums">
          {kpis.total_credits_circulating.toLocaleString('id-ID')}
        </div>
        <div className="cluv-stat-subtext">Saldo AI Credits seluruh akun</div>
      </div>
    </div>
  )
}
