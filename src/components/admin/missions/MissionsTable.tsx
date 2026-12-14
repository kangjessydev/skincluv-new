import { Pencil, Power, RefreshCw, Target } from 'lucide-react'
import { formatWibShortDate } from '@/utils/ledgerFormatters'
import {
  extractMissionMeta,
  getMissionActionLabel,
  getMissionTypeMeta,
  type AdminMission,
} from './types'

interface MissionsTableProps {
  missions: AdminMission[]
  totalCount: number
  searchQuery: string
  isLoading: boolean
  togglingId: string | null
  onEdit: (mission: AdminMission) => void
  onToggleActive: (mission: AdminMission) => void
}

export function MissionsTable({
  missions,
  totalCount,
  searchQuery,
  isLoading,
  togglingId,
  onEdit,
  onToggleActive,
}: MissionsTableProps) {
  return (
    <div className="cluv-card admin-table-card-body">
      <div className="am-table-header">
        <div className="am-table-heading">
          <Target size={18} className="cluv-text-teal" />
          <h2 className="am-table-title">
            Semua Misi Terdaftar (<span className="cluv-tabular-nums">{missions.length}</span> dari{' '}
            <span className="cluv-tabular-nums">{totalCount}</span>)
          </h2>
        </div>
        <span className="am-table-meta">Maks. 200 misi</span>
      </div>

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Nama &amp; Slug</th>
              <th>Tipe</th>
              <th>Trigger Otomatis</th>
              <th className="admin-th-center">Reward</th>
              <th className="admin-th-center">Target &amp; Cooldown</th>
              <th className="admin-th-center">Status</th>
              <th className="admin-th-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && missions.length === 0 ? (
              <tr>
                <td colSpan={7} className="admin-loading-cell">
                  <RefreshCw size={22} className="cluv-animate-spin am-spin-icon" />
                  <div>Memuat konfigurasi Misi Glow...</div>
                </td>
              </tr>
            ) : missions.length === 0 ? (
              <tr>
                <td colSpan={7} className="admin-empty-cell">
                  {searchQuery.trim()
                    ? 'Tidak ada misi yang cocok dengan filter dan pencarian.'
                    : 'Belum ada misi terdaftar.'}
                </td>
              </tr>
            ) : (
              missions.map((mission) => {
                const typeMeta = getMissionTypeMeta(mission.type)
                const { action, streakDays } = extractMissionMeta(mission.metadata)
                const isBusy = togglingId === mission.id

                return (
                  <tr
                    key={mission.id}
                    className={`admin-table-row ${mission.is_active ? '' : 'is-inactive'}`}
                  >
                    <td>
                      <div className="am-mission-name">{mission.name}</div>
                      <div className="am-slug-row">
                        <code className="admin-mission-code">{mission.slug}</code>
                        <span className="admin-td-muted cluv-tabular-nums">
                          {formatWibShortDate(mission.created_at)}
                        </span>
                      </div>
                      {mission.description && <p className="am-mission-desc">{mission.description}</p>}
                    </td>

                    <td>
                      <span className={`cluv-badge ${typeMeta.badgeClass} is-sm`}>{typeMeta.label}</span>
                    </td>

                    <td>
                      <span className={`cluv-badge ${action ? 'is-teal' : 'is-neutral'} is-sm`}>
                        {getMissionActionLabel(action)}
                      </span>
                      {streakDays && (
                        <div className="am-streak-hint cluv-tabular-nums">{streakDays} hari berturut</div>
                      )}
                    </td>

                    <td className="admin-td-center">
                      <strong className="am-reward-val cluv-tabular-nums">
                        +{mission.coin_reward.toLocaleString('id-ID')} AI Credits
                      </strong>
                    </td>

                    <td className="admin-td-center cluv-tabular-nums">
                      <div className="am-target-val">{mission.target_count}x</div>
                      <div className="admin-td-muted">
                        {mission.cooldown_hours ? `${mission.cooldown_hours} jam` : 'Tanpa cooldown'}
                      </div>
                    </td>

                    <td className="admin-td-center">
                      <span className={`cluv-badge ${mission.is_active ? 'is-teal' : 'is-neutral'} is-sm`}>
                        {mission.is_active ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>

                    <td className="admin-td-right">
                      <div className="admin-inline-actions">
                        <button
                          type="button"
                          onClick={() => onToggleActive(mission)}
                          disabled={isBusy || Boolean(togglingId)}
                          className="cluv-btn is-outline is-sm admin-btn-compact"
                          title={mission.is_active ? 'Nonaktifkan misi' : 'Aktifkan misi'}
                        >
                          <Power size={12} />
                          <span>{isBusy ? '...' : mission.is_active ? 'Off' : 'On'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onEdit(mission)}
                          className="cluv-btn is-outline is-sm admin-btn-compact"
                        >
                          <Pencil size={12} />
                          <span>Edit</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
