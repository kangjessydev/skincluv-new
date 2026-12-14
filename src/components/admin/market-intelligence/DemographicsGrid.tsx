import { Flame, PieChart, Sparkles, Zap } from 'lucide-react'
import {
  clampPercent,
  getSkinTypeMeta,
  type SkinConcernItem,
  type SkinTypeItem,
} from './types'

interface DemographicsGridProps {
  skinTypes: SkinTypeItem[]
  skinConcerns: SkinConcernItem[]
  skinTypeInsight: string
  concernInsight: string
}

export function DemographicsGrid({
  skinTypes,
  skinConcerns,
  skinTypeInsight,
  concernInsight,
}: DemographicsGridProps) {
  return (
    <div className="ami-two-col">
      <div className="cluv-card">
        <div className="cluv-mb-4">
          <div className="cluv-flex cluv-items-center cluv-gap-2">
            <PieChart size={18} className="cluv-text-teal" />
            <h2 className="ami-section-title">Distribusi Jenis Kulit Konsumen</h2>
          </div>
          <p className="ami-section-desc">
            Proporsi jenis kulit pengguna aktif yang tersimpan pada profil kulit.
          </p>
        </div>

        <div className="ami-demo-list">
          {skinTypes.length === 0 ? (
            <div className="cluv-text-muted cluv-text-center cluv-py-4">
              Belum ada data jenis kulit yang tercatat.
            </div>
          ) : (
            skinTypes.map((st) => {
              const info = getSkinTypeMeta(st.skin_type)
              const widthPct = clampPercent(st.percentage)
              return (
                <div key={st.skin_type} className="cluv-w-full">
                  <div className="ami-demo-meta">
                    <div className="cluv-flex cluv-items-center cluv-gap-2">
                      <span className={`ami-demo-dot ${info.toneClass}`} />
                      <span className="ami-item-label">{info.label}</span>
                    </div>
                    <span className="ami-demo-percent cluv-tabular-nums">
                      <strong>{st.percentage}%</strong> ({st.count.toLocaleString('id-ID')} profil)
                    </span>
                  </div>
                  <div className="cluv-progress-track">
                    <div
                      className={`cluv-progress-bar ami-demo-bar ${info.toneClass}`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              )
            })
          )}
        </div>

        <div className="ami-insight-box">
          <Sparkles size={16} className="cluv-text-teal cluv-flex-shrink-0" />
          <span>{skinTypeInsight}</span>
        </div>
      </div>

      <div className="cluv-card">
        <div className="cluv-mb-4">
          <div className="cluv-flex cluv-items-center cluv-gap-2">
            <Flame size={18} className="cluv-text-amber" />
            <h2 className="ami-section-title">Top 10 Kondisi Kulit Paling Sering Dicatat</h2>
          </div>
          <p className="ami-section-desc">
            Fokus perawatan kulit utama berdasarkan profil agregat tanpa identitas.
          </p>
        </div>

        <div className="ami-concerns-list">
          {skinConcerns.length === 0 ? (
            <div className="cluv-text-muted cluv-text-center cluv-py-4">
              Belum ada data kondisi kulit yang tercatat.
            </div>
          ) : (
            skinConcerns.map((sc, rankIndex) => {
              const rankClass =
                rankIndex === 0 ? 'ami-rank-1' : rankIndex === 1 ? 'ami-rank-2' : 'ami-rank-other'
              const widthPct = clampPercent(sc.percentage)
              return (
                <div key={sc.concern} className="ami-concern-row">
                  <span className={`ami-rank-badge cluv-tabular-nums ${rankIndex < 3 ? 'is-top' : ''}`}>
                    {rankIndex + 1}
                  </span>
                  <div className="ami-concern-body">
                    <div className="ami-concern-heading-row">
                      <span className="ami-item-label is-compact">{sc.concern}</span>
                      <span className="ami-concern-pct cluv-tabular-nums">
                        {sc.percentage}% ({sc.count.toLocaleString('id-ID')})
                      </span>
                    </div>
                    <div className="cluv-progress-track is-sm">
                      <div
                        className={`cluv-progress-bar ${rankClass}`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>

        <div className="ami-insight-box is-amber">
          <Zap size={16} className="cluv-text-gold cluv-flex-shrink-0" />
          <span>{concernInsight}</span>
        </div>
      </div>
    </div>
  )
}
