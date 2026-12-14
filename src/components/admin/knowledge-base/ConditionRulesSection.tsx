import {
  Edit2,
  Eye,
  EyeOff,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react'
import { getRuleSeverityMeta, type ConditionRule } from './types'

interface ConditionRulesSectionProps {
  rules: ConditionRule[]
  isLoading: boolean
  togglingRuleId: string | null
  searchQuery: string
  onSearchChange: (value: string) => void
  severityFilter: string
  onSeverityChange: (value: string) => void
  onToggleActive: (rule: ConditionRule) => void
  onEdit: (rule: ConditionRule) => void
  onRequestDelete: (rule: ConditionRule) => void
}

function RuleSeverityBadge({ severity }: { severity: string }) {
  const meta = getRuleSeverityMeta(severity)
  return <span className={`cluv-badge ${meta.badgeClass}`}>{meta.label}</span>
}

export function ConditionRulesSection({
  rules,
  isLoading,
  togglingRuleId,
  searchQuery,
  onSearchChange,
  severityFilter,
  onSeverityChange,
  onToggleActive,
  onEdit,
  onRequestDelete,
}: ConditionRulesSectionProps) {
  return (
    <>
      <div className="cluv-card akb-filter-card">
        <div className="akb-search-wrap">
          <Search size={16} className="akb-search-icon" />
          <input
            type="text"
            placeholder="Cari flag kondisi kulit, kategori bahan, atau judul risiko..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="akb-search-input"
            aria-label="Cari aturan kondisi kulit"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="cluv-link is-muted"
              aria-label="Bersihkan pencarian aturan"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="akb-filter-group">
          <select
            value={severityFilter}
            onChange={(e) => onSeverityChange(e.target.value)}
            className="akb-filter-select"
            aria-label="Filter keparahan aturan kondisi"
          >
            <option value="all">Semua Tingkat Aturan</option>
            <option value="forbidden_absolute">Dilarang Mutlak</option>
            <option value="forbidden_temporarily">Tunda Sementara</option>
            <option value="caution">Perlu Perhatian</option>
          </select>
        </div>
      </div>

      <div className="cluv-card akb-table-card">
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th className="akb-th-left">Flag Kondisi &amp; Kategori Bahan</th>
                <th className="akb-th-center">Tingkat Guardrail</th>
                <th className="akb-th-left">Judul Risiko &amp; Alternatif</th>
                <th className="akb-th-center">Status</th>
                <th className="akb-th-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="akb-empty-cell">
                    <RefreshCw size={24} className="cluv-animate-spin akb-empty-icon" />
                    <div>Memuat aturan deterministik kondisi kulit...</div>
                  </td>
                </tr>
              ) : rules.length === 0 ? (
                <tr>
                  <td colSpan={5} className="akb-empty-cell">
                    <ShieldAlert size={32} className="akb-empty-icon is-muted" />
                    <div className="akb-empty-title">Tidak ada aturan kondisi yang cocok</div>
                    <div className="akb-empty-sub">
                      Tambahkan pemetaan kondisi kulit × kategori bahan untuk engine deterministik.
                    </div>
                  </td>
                </tr>
              ) : (
                rules.map((rule) => {
                  const isToggling = togglingRuleId === rule.id
                  return (
                    <tr key={rule.id} className={!rule.is_active ? 'akb-row-inactive' : ''}>
                      <td>
                        <div className="akb-flag-row">
                          <code className="akb-code-tag">{rule.condition_flag}</code>
                          <code className="akb-code-tag">{rule.ingredient_category}</code>
                        </div>
                        {rule.source_ref && (
                          <div className="akb-aliases-text">Sumber: {rule.source_ref}</div>
                        )}
                      </td>

                      <td className="akb-td-center">
                        <RuleSeverityBadge severity={rule.severity} />
                      </td>

                      <td>
                        <div className="akb-ingredient-name">{rule.risk_title}</div>
                        <div className="akb-desc-text" title={rule.clinical_rationale}>
                          {rule.clinical_rationale}
                        </div>
                        {rule.safe_alternative && (
                          <div className="akb-aliases-text" title={rule.safe_alternative}>
                            Alternatif lembut: {rule.safe_alternative}
                          </div>
                        )}
                      </td>

                      <td className="akb-td-center">
                        <span
                          className={`cluv-badge is-sm ${
                            rule.is_active ? 'is-teal' : 'is-neutral'
                          }`}
                        >
                          {rule.is_active ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>

                      <td className="akb-td-right">
                        <div className="akb-row-actions">
                          <button
                            type="button"
                            onClick={() => onToggleActive(rule)}
                            disabled={isToggling}
                            className="cluv-btn is-outline is-sm"
                            title={rule.is_active ? 'Nonaktifkan aturan' : 'Aktifkan aturan'}
                            aria-label={
                              rule.is_active
                                ? `Nonaktifkan aturan ${rule.condition_flag}`
                                : `Aktifkan aturan ${rule.condition_flag}`
                            }
                          >
                            {rule.is_active ? <EyeOff size={13} /> : <Eye size={13} />}
                          </button>
                          <button
                            type="button"
                            onClick={() => onEdit(rule)}
                            className="cluv-btn is-outline is-sm"
                          >
                            <Edit2 size={13} /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => onRequestDelete(rule)}
                            className="cluv-btn is-outline is-sm akb-btn-danger-outline"
                            aria-label={`Hapus aturan ${rule.condition_flag} ${rule.ingredient_category}`}
                            title="Hapus aturan"
                          >
                            <Trash2 size={13} />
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
    </>
  )
}
