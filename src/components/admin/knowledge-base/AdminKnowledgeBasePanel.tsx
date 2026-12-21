import { AlertTriangle, BookOpen, GitCompare, Plus, RefreshCw, ShieldAlert } from 'lucide-react'
import { Alert, Button } from '@/components/ui'
import { useAdminKnowledgeBase } from '@/hooks/useAdminKnowledgeBase'
import { ConditionRuleEditorModal } from './ConditionRuleEditorModal'
import { ConditionRulesSection } from './ConditionRulesSection'
import { IngredientEditorModal } from './IngredientEditorModal'
import { IngredientsSection } from './IngredientsSection'
import { InteractionEditorModal } from './InteractionEditorModal'
import { InteractionsSection } from './InteractionsSection'
import { KnowledgeDeleteModal } from './KnowledgeDeleteModal'
import '@/styles/admin-knowledge-base.css'

export function AdminKnowledgeBasePanel() {
  const kb = useAdminKnowledgeBase()

  const addLabel =
    kb.activeTab === 'ingredients'
      ? 'Entri Bahan Baru'
      : kb.activeTab === 'interactions'
        ? 'Aturan Interaksi Baru'
        : 'Aturan Kondisi Baru'

  return (
    <div className="akb-page-container cluv-flex-col cluv-gap-4">
      <div className="cluv-flex cluv-items-center cluv-justify-between cluv-gap-3 cluv-flex-wrap">
        <div>
          <h2 className="cluv-title-card cluv-m-0">Kamus Bahan &amp; Aturan Kombinasi</h2>
          <p className="cluv-caption cluv-text-muted cluv-m-0">
            Referensi bahan kosmetik, interaksi layering, dan aturan kondisi kulit berbasis data
            terverifikasi.
          </p>
        </div>

        <div className="admin-header-actions">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void kb.reload()}
            loading={kb.isLoading}
            iconLeft={!kb.isLoading ? <RefreshCw size={14} aria-hidden="true" /> : undefined}
          >
            Segarkan
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={kb.openNewModal}
            iconLeft={<Plus size={16} aria-hidden="true" />}
          >
            {addLabel}
          </Button>
        </div>
      </div>

      {kb.feedback && (
        <Alert variant={kb.feedback.type === 'success' ? 'success' : 'danger'}>
          {kb.feedback.message}
        </Alert>
      )}

      <div className="cluv-stat-grid cols-4">
        <div className="cluv-stat-card">
          <div className="cluv-stat-header">
            <span className="cluv-stat-label">Bahan Terindeks</span>
            <div className="cluv-stat-icon is-teal">
              <BookOpen size={18} aria-hidden="true" />
            </div>
          </div>
          <div className="cluv-stat-val cluv-tabular-nums">{kb.metrics.totalIngredients}</div>
          <div className="cluv-stat-meta">kamus bahan skincare</div>
        </div>

        <div className="cluv-stat-card">
          <div className="cluv-stat-header">
            <span className="cluv-stat-label">Terlarang / Obat Keras</span>
            <div className="cluv-stat-icon is-rose">
              <AlertTriangle size={18} aria-hidden="true" />
            </div>
          </div>
          <div className="cluv-stat-val cluv-tabular-nums">{kb.metrics.regulatoryFlagged}</div>
          <div className="cluv-stat-meta">penanda regulasi BPOM</div>
        </div>

        <div className="cluv-stat-card">
          <div className="cluv-stat-header">
            <span className="cluv-stat-label">Matriks Interaksi</span>
            <div className="cluv-stat-icon is-gold">
              <GitCompare size={18} aria-hidden="true" />
            </div>
          </div>
          <div className="cluv-stat-val cluv-tabular-nums">{kb.metrics.totalInteractions}</div>
          <div className="cluv-stat-meta">pasangan bahan aktif</div>
        </div>

        <div className="cluv-stat-card">
          <div className="cluv-stat-header">
            <span className="cluv-stat-label">Aturan Kondisi Aktif</span>
            <div className="cluv-stat-icon is-teal">
              <ShieldAlert size={18} aria-hidden="true" />
            </div>
          </div>
          <div className="cluv-stat-val cluv-tabular-nums">
            {kb.metrics.activeRules} / {kb.metrics.totalRules}
          </div>
          <div className="cluv-stat-meta">aturan aktif terverifikasi</div>
        </div>
      </div>

      <div className="akb-tabs-row" role="tablist" aria-label="Kategori Kamus Bahan">
        <button
          type="button"
          role="tab"
          aria-selected={kb.activeTab === 'ingredients'}
          onClick={() => kb.setActiveTab('ingredients')}
          className={`akb-tab-btn ${kb.activeTab === 'ingredients' ? 'is-active' : ''}`}
        >
          <BookOpen size={15} aria-hidden="true" />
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
          <GitCompare size={15} aria-hidden="true" />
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
          <ShieldAlert size={15} aria-hidden="true" />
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
