import {
  AlertCircle,
  CheckCircle2,
  Coins,
  Plus,
  RefreshCw,
  Search,
  Target,
  X,
  Zap,
} from 'lucide-react'
import { useAdminMissions } from '@/hooks/useAdminMissions'
import { MissionsTable } from '@/components/admin/missions/MissionsTable'
import { MissionEditorModal } from '@/components/admin/missions/MissionEditorModal'
import {
  MISSION_TYPE_OPTIONS,
  type MissionStatusFilter,
  type MissionTypeFilter,
} from '@/components/admin/missions/types'
import '@/styles/admin-missions.css'

export default function AdminMissionsPage() {
  const state = useAdminMissions()

  return (
    <div className="admin-page-container cluv-animate-fade">
      <div className="admin-page-header">
        <div className="admin-page-header-title">
          <div className="admin-header-title-row">
            <div className="admin-header-icon-wrap is-teal">
              <Target size={22} />
            </div>
            <h1 className="admin-page-title">Misi Glow (Rewards &amp; Gamifikasi)</h1>
          </div>
          <p className="admin-page-subtitle">
            Kelola misi harian, mingguan, streak, dan reward AI Credits untuk pengguna Skincluv.
          </p>
        </div>

        <div className="admin-page-header-actions">
          <button
            type="button"
            onClick={() => void state.loadMissions()}
            disabled={state.isLoading}
            className="cluv-btn is-outline is-sm"
          >
            <RefreshCw size={14} className={state.isLoading ? 'cluv-animate-spin' : ''} />
            <span>Segarkan</span>
          </button>

          <button type="button" onClick={state.openCreateModal} className="cluv-btn is-primary is-sm">
            <Plus size={16} />
            <span>Misi Baru</span>
          </button>
        </div>
      </div>

      {state.feedback && (
        <div
          className={`cluv-alert ${state.feedback.type === 'success' ? 'is-success' : 'is-danger'} cluv-mb-4`}
          role="status"
        >
          <div className="cluv-alert-icon">
            {state.feedback.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          </div>
          <div className="cluv-alert-content">
            <p className="cluv-alert-message">{state.feedback.message}</p>
          </div>
        </div>
      )}

      <div className="cluv-stat-grid cols-4 cluv-mb-5">
        <div className="cluv-stat-card">
          <div className="cluv-stat-icon-wrap is-teal">
            <Target size={20} />
          </div>
          <div>
            <div className="cluv-stat-label">Total Misi</div>
            <div className="cluv-stat-value cluv-tabular-nums">
              {state.metrics.total.toLocaleString('id-ID')}
            </div>
            <div className="cluv-stat-subtext">Konfigurasi tersimpan</div>
          </div>
        </div>

        <div className="cluv-stat-card">
          <div className="cluv-stat-icon-wrap is-blue">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <div className="cluv-stat-label">Misi Aktif</div>
            <div className="cluv-stat-value cluv-tabular-nums">
              {state.metrics.active.toLocaleString('id-ID')}
            </div>
            <div className="cluv-stat-subtext">Ditampilkan kepada pengguna</div>
          </div>
        </div>

        <div className="cluv-stat-card">
          <div className="cluv-stat-icon-wrap is-purple">
            <Zap size={20} />
          </div>
          <div>
            <div className="cluv-stat-label">Terhubung Trigger</div>
            <div className="cluv-stat-value cluv-tabular-nums">
              {state.metrics.triggered.toLocaleString('id-ID')}
            </div>
            <div className="cluv-stat-subtext">Memiliki `metadata.action` valid</div>
          </div>
        </div>

        <div className="cluv-stat-card">
          <div className="cluv-stat-icon-wrap is-gold">
            <Coins size={20} />
          </div>
          <div>
            <div className="cluv-stat-label">Pool Reward Aktif</div>
            <div className="cluv-stat-value cluv-tabular-nums">
              {state.metrics.activeRewardPool.toLocaleString('id-ID')}
            </div>
            <div className="cluv-stat-subtext">Total AI Credits per siklus</div>
          </div>
        </div>
      </div>

      <div className="cluv-card am-toolbar-card">
        <div className="am-search-wrap">
          <Search size={16} className="am-search-icon" />
          <input
            type="text"
            aria-label="Cari misi glow"
            placeholder="Cari nama misi, slug, deskripsi, atau trigger action..."
            value={state.searchQuery}
            onChange={(e) => state.setSearchQuery(e.target.value)}
            className="am-search-input"
          />
          {state.searchQuery && (
            <button
              type="button"
              onClick={() => state.setSearchQuery('')}
              className="cluv-link is-muted am-clear-btn"
              aria-label="Bersihkan pencarian misi"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <select
          aria-label="Filter tipe misi"
          value={state.typeFilter}
          onChange={(e) => state.setTypeFilter(e.target.value as MissionTypeFilter)}
          className="admin-select admin-select-compact"
        >
          <option value="all">Semua Tipe</option>
          {MISSION_TYPE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter status misi"
          value={state.statusFilter}
          onChange={(e) => state.setStatusFilter(e.target.value as MissionStatusFilter)}
          className="admin-select admin-select-compact"
        >
          <option value="all">Semua Status</option>
          <option value="active">Aktif Saja</option>
          <option value="inactive">Nonaktif Saja</option>
        </select>
      </div>

      <MissionsTable
        missions={state.filteredMissions}
        totalCount={state.missions.length}
        searchQuery={state.searchQuery}
        isLoading={state.isLoading}
        togglingId={state.togglingId}
        onEdit={state.openEditModal}
        onToggleActive={(mission) => void state.handleToggleActive(mission)}
      />

      <MissionEditorModal
        isOpen={state.isModalOpen}
        form={state.form}
        formError={state.formError}
        isSaving={state.isSaving}
        onChange={state.setForm}
        onSubmit={(e) => void state.handleSave(e)}
        onClose={state.closeModal}
      />
    </div>
  )
}
