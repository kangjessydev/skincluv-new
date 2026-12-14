import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  GitCompare,
  Plus,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react'
import { ConditionRuleEditorModal } from '@/components/admin/knowledge-base/ConditionRuleEditorModal'
import { ConditionRulesSection } from '@/components/admin/knowledge-base/ConditionRulesSection'
import { IngredientEditorModal } from '@/components/admin/knowledge-base/IngredientEditorModal'
import { IngredientsSection } from '@/components/admin/knowledge-base/IngredientsSection'
import { InteractionEditorModal } from '@/components/admin/knowledge-base/InteractionEditorModal'
import { InteractionsSection } from '@/components/admin/knowledge-base/InteractionsSection'
import { KnowledgeDeleteModal } from '@/components/admin/knowledge-base/KnowledgeDeleteModal'
import { useAdminKnowledgeBase } from '@/hooks/useAdminKnowledgeBase'
import '@/styles/admin-knowledge-base.css'

export default function AdminKnowledgeBasePage() {
  const kb = useAdminKnowledgeBase()

  const addLabel =
    kb.activeTab === 'ingredients'
      ? 'Entri Bahan Baru'
      : kb.activeTab === 'interactions'
        ? 'Aturan Interaksi Baru'
        : 'Aturan Kondisi Baru'

  return (
    <div className="admin-page-container akb-page-container cluv-animate-fade">
      <div className="admin-page-header">
        <div>
          <div className="admin-header-title-row">
            <div className="admin-header-icon-wrap">
              <BookOpen size={22} />
            </div>
            <h1 className="admin-page-title">Knowledge Base &amp; Aturan Deterministik AI</h1>
          </div>
          <p className="admin-page-subtitle">
            Kamus bahan kosmetik, matriks interaksi layering, dan aturan kondisi kulit deterministik
            (Invarian 6 — anti-halusinasi risiko).
          </p>
        </div>

        <div className="admin-header-actions">
          <button
            type="button"
            onClick={() => void kb.reload()}
            disabled={kb.isLoading}
            className="cluv-btn is-outline is-sm"
          >
            <RefreshCw size={14} className={kb.isLoading ? 'cluv-animate-spin' : ''} /> Segarkan
          </button>
          <button type="button" onClick={kb.openNewModal} className="cluv-btn is-primary is-sm">
            <Plus size={16} /> {addLabel}
          </button>
        </div>
      </div>

      {kb.feedback && (
        <div className={`cluv-alert ${kb.feedback.type === 'success' ? 'is-success' : 'is-danger'}`}>
          {kb.feedback.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{kb.feedback.message}</span>
        </div>
      )}

      <div className="cluv-stat-grid cols-4">
        <div className="cluv-stat-card">
          <div className="cluv-stat-header">
            <span className="cluv-stat-label">Bahan Terindeks</span>
            <div className="cluv-stat-icon is-teal">
              <BookOpen size={18} />
            </div>
          </div>
          <div className="cluv-stat-val cluv-tabular-nums">{kb.metrics.totalIngredients}</div>
          <div className="cluv-stat-meta">kamus bahan skincare</div>
        </div>

        <div className="cluv-stat-card">
          <div className="cluv-stat-header">
            <span className="cluv-stat-label">Terlarang / Obat Keras</span>
            <div className="cluv-stat-icon is-rose">
              <AlertTriangle size={18} />
            </div>
          </div>
          <div className="cluv-stat-val cluv-tabular-nums">{kb.metrics.regulatoryFlagged}</div>
          <div className="cluv-stat-meta">flag regulasi BPOM</div>
        </div>

        <div className="cluv-stat-card">
          <div className="cluv-stat-header">
            <span className="cluv-stat-label">Matriks Interaksi</span>
            <div className="cluv-stat-icon is-gold">
              <GitCompare size={18} />
            </div>
          </div>
          <div className="cluv-stat-val cluv-tabular-nums">{kb.metrics.totalInteractions}</div>
          <div className="cluv-stat-meta">pasangan bahan aktif</div>
        </div>

        <div className="cluv-stat-card">
          <div className="cluv-stat-header">
            <span className="cluv-stat-label">Aturan Kondisi Aktif</span>
            <div className="cluv-stat-icon is-teal">
              <ShieldAlert size={18} />
            </div>
          </div>
          <div className="cluv-stat-val cluv-tabular-nums">
            {kb.metrics.activeRules} / {kb.metrics.totalRules}
          </div>
          <div className="cluv-stat-meta">aturan deterministik</div>
        </div>
      </div>

      <div className="akb-tabs-row" role="tablist" aria-label="Kategori Knowledge Hub">
        <button
          type="button"
          role="tab"
          aria-selected={kb.activeTab === 'ingredients'}
          onClick={() => kb.setActiveTab('ingredients')}
          className={`akb-tab-btn ${kb.activeTab === 'ingredients' ? 'is-active' : ''}`}
        >
          <BookOpen size={15} />
          <span>Kamus Bahan</span>
          <span className="akb-tab-count cluv-tabular-nums">{kb.metrics.totalIngredients}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={kb.activeTab === 'interactions'}
          onClick={() => kb.setActiveTab('interactions')}
          className={`akb-tab-btn ${kb.activeTab === 'interactions' ? 'is-active' : ''}`}
        >
          <GitCompare size={15} />
          <span>Interaksi Bahan</span>
          <span className="akb-tab-count cluv-tabular-nums">{kb.metrics.totalInteractions}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={kb.activeTab === 'rules'}
          onClick={() => kb.setActiveTab('rules')}
          className={`akb-tab-btn ${kb.activeTab === 'rules' ? 'is-active' : ''}`}
        >
          <ShieldAlert size={15} />
          <span>Aturan Kondisi Kulit</span>
          <span className="akb-tab-count cluv-tabular-nums">{kb.metrics.totalRules}</span>
        </button>
      </div>

      {kb.activeTab === 'ingredients' && (
        <IngredientsSection
          ingredients={kb.filteredIngredients}
          isLoading={kb.isLoading}
          searchQuery={kb.ingSearch}
          onSearchChange={kb.setIngSearch}
          categoryFilter={kb.ingCategoryFilter}
          onCategoryChange={kb.setIngCategoryFilter}
          safetyFilter={kb.ingSafetyFilter}
          onSafetyChange={kb.setIngSafetyFilter}
          onEdit={kb.startEditIngredient}
          onRequestDelete={(item) =>
            kb.setDeleteTarget({ kind: 'ingredients', id: item.id, label: item.canonical_name })
          }
        />
      )}

      {kb.activeTab === 'interactions' && (
        <InteractionsSection
          interactions={kb.filteredInteractions}
          isLoading={kb.isLoading}
          searchQuery={kb.intSearch}
          onSearchChange={kb.setIntSearch}
          severityFilter={kb.intSeverityFilter}
          onSeverityChange={kb.setIntSeverityFilter}
          onEdit={kb.startEditInteraction}
          onRequestDelete={(item) =>
            kb.setDeleteTarget({
              kind: 'interactions',
              id: item.id,
              label: `${item.ingredient_a} × ${item.ingredient_b}`,
            })
          }
        />
      )}

      {kb.activeTab === 'rules' && (
        <ConditionRulesSection
          rules={kb.filteredRules}
          isLoading={kb.isLoading}
          togglingRuleId={kb.togglingRuleId}
          searchQuery={kb.ruleSearch}
          onSearchChange={kb.setRuleSearch}
          severityFilter={kb.ruleSeverityFilter}
          onSeverityChange={kb.setRuleSeverityFilter}
          onToggleActive={(rule) => void kb.handleToggleRule(rule)}
          onEdit={kb.startEditRule}
          onRequestDelete={(rule) =>
            kb.setDeleteTarget({
              kind: 'rules',
              id: rule.id,
              label: `${rule.condition_flag} × ${rule.ingredient_category}`,
            })
          }
        />
      )}

      <IngredientEditorModal
        isOpen={kb.isIngModalOpen}
        form={kb.ingForm}
        isSaving={kb.isSaving}
        modalError={kb.modalError}
        onChange={kb.setIngForm}
        onSubmit={(e) => void kb.handleSaveIngredient(e)}
        onClose={() => kb.setIsIngModalOpen(false)}
      />

      <InteractionEditorModal
        isOpen={kb.isIntModalOpen}
        form={kb.intForm}
        isSaving={kb.isSaving}
        modalError={kb.modalError}
        onChange={kb.setIntForm}
        onSubmit={(e) => void kb.handleSaveInteraction(e)}
        onClose={() => kb.setIsIntModalOpen(false)}
      />

      <ConditionRuleEditorModal
        isOpen={kb.isRuleModalOpen}
        form={kb.ruleForm}
        isSaving={kb.isSaving}
        modalError={kb.modalError}
        onChange={kb.setRuleForm}
        onSubmit={(e) => void kb.handleSaveRule(e)}
        onClose={() => kb.setIsRuleModalOpen(false)}
      />

      <KnowledgeDeleteModal
        target={kb.deleteTarget}
        isDeleting={kb.isDeleting}
        onConfirm={() => void kb.confirmDelete()}
        onClose={() => kb.setDeleteTarget(null)}
      />
    </div>
  )
}
