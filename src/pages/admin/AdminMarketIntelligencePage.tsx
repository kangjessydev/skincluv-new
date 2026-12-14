import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  PieChart,
  RefreshCw,
  ThumbsUp,
  TrendingUp,
} from 'lucide-react'
import { useAdminMarketIntelligence } from '@/hooks/useAdminMarketIntelligence'
import { DemographicsGrid } from '@/components/admin/market-intelligence/DemographicsGrid'
import { TopProductsAndCorrelations } from '@/components/admin/market-intelligence/TopProductsAndCorrelations'
import '@/styles/admin-market-intelligence.css'

export default function AdminMarketIntelligencePage() {
  const state = useAdminMarketIntelligence()

  return (
    <div className="admin-page-container cluv-animate-fade">
      <div className="admin-page-header">
        <div className="admin-page-header-title">
          <div className="ami-badge-row">
            <span className="cluv-badge is-sm is-teal">
              <TrendingUp size={12} /> Riset Pasar Agregat
            </span>
            <span className="cluv-badge is-sm is-purple">UU PDP Compliant</span>
          </div>
          <h1 className="admin-page-title">Tren Pasar &amp; Demografi Kulit</h1>
          <p className="admin-page-subtitle">
            Statistik agregat anonim tanpa identitas personal untuk strategi kurasi katalog, tren formula, dan pemantauan mutu AI.
          </p>
        </div>

        <div className="admin-page-header-actions">
          <button
            type="button"
            className="cluv-btn is-outline is-sm"
            onClick={() => void state.refreshAll()}
            disabled={state.isRefreshing}
          >
            <RefreshCw size={15} className={state.isRefreshing ? 'cluv-animate-spin' : ''} />
            <span>Segarkan Data</span>
          </button>
        </div>
      </div>

      {state.errorMessage && (
        <div className="cluv-alert is-danger cluv-mb-4" role="alert">
          <div className="cluv-alert-icon">
            <AlertTriangle size={18} />
          </div>
          <div className="cluv-alert-content">
            <p className="cluv-alert-message">{state.errorMessage}</p>
          </div>
        </div>
      )}

      <div className="cluv-stat-grid cols-4 cluv-mb-6">
        <div className="cluv-stat-card">
          <div className="cluv-stat-icon-wrap is-blue">
            <PieChart size={18} />
          </div>
          <div>
            <div className="cluv-stat-label">Profil Aktif</div>
            <div className="cluv-stat-value cluv-tabular-nums">
              {state.kpiSummary.totalProfiles.toLocaleString('id-ID')}
            </div>
            <div className="cluv-stat-subtext">
              {state.kpiSummary.totalProfiles > 0
                ? 'Sampel agregat profil kulit aktif'
                : 'Belum ada profil kulit aktif'}
            </div>
          </div>
        </div>

        <div className="cluv-stat-card">
          <div className="cluv-stat-icon-wrap is-teal">
            <CheckCircle2 size={18} />
          </div>
          <div>
            <div className="cluv-stat-label">Success Rate AI</div>
            <div className="cluv-stat-value cluv-tabular-nums">
              {state.kpiSummary.successRateLabel}
            </div>
            <div className="cluv-stat-subtext cluv-tabular-nums">
              {state.kpiSummary.successSubtext}
            </div>
          </div>
        </div>

        <div className="cluv-stat-card">
          <div className="cluv-stat-icon-wrap is-purple">
            <Clock size={18} />
          </div>
          <div>
            <div className="cluv-stat-label">Kecepatan Respons</div>
            <div className="cluv-stat-value cluv-tabular-nums">
              {state.kpiSummary.latencyLabel}
            </div>
            <div className="cluv-stat-subtext">{state.kpiSummary.latencySubtext}</div>
          </div>
        </div>

        <div className="cluv-stat-card">
          <div className="cluv-stat-icon-wrap is-gold">
            <ThumbsUp size={18} />
          </div>
          <div>
            <div className="cluv-stat-label">Kepuasan Respons</div>
            <div className="cluv-stat-value cluv-tabular-nums">
              {state.kpiSummary.satisfactionLabel}
            </div>
            <div className="cluv-stat-subtext cluv-tabular-nums">
              {state.kpiSummary.satisfactionSubtext}
            </div>
          </div>
        </div>
      </div>

      <DemographicsGrid
        skinTypes={state.data?.skin_types ?? []}
        skinConcerns={state.data?.skin_concerns ?? []}
        skinTypeInsight={state.insights.skinTypeSummary}
        concernInsight={state.insights.concernSummary}
      />

      <TopProductsAndCorrelations
        topProducts={state.data?.top_products ?? []}
        correlations={state.correlations}
        selectedConcern={state.selectedConcern}
        concernFilterOptions={state.concernFilterOptions}
        loadingCorrelations={state.loadingCorrelations}
        correlationError={state.correlationError}
        onSelectConcern={state.setSelectedConcern}
      />
    </div>
  )
}
