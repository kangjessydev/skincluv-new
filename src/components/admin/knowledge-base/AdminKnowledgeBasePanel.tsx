import { AlertTriangle, BookOpen, GitCompare, Plus, RefreshCw, ShieldAlert } from 'lucide-react'
import { Alert, Button, Card, Tabs, type TabItem } from '@/components/ui'
import { useAdminKnowledgeBase } from '@/hooks/useAdminKnowledgeBase'
import { ConditionRuleEditorModal } from './ConditionRuleEditorModal'
import { ConditionRulesSection } from './ConditionRulesSection'
import { IngredientEditorModal } from './IngredientEditorModal'
import { IngredientsSection } from './IngredientsSection'
import { InteractionEditorModal } from './InteractionEditorModal'
import { InteractionsSection } from './InteractionsSection'
import { KnowledgeDeleteModal } from './KnowledgeDeleteModal'
import type { KnowledgeTab } from './types'

export function AdminKnowledgeBasePanel() {
  const kb = useAdminKnowledgeBase()

  const addLabel =
    kb.activeTab === 'ingredients'
      ? 'Entri Bahan Baru'
      : kb.activeTab === 'interactions'
        ? 'Aturan Interaksi Baru'
        : 'Aturan Kondisi Baru'

  const tabItems: readonly TabItem<KnowledgeTab>[] = [
    {
      value: 'ingredients',
      label: 'Kamus Bahan',
      icon: <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />,
      count: kb.metrics.totalIngredients,
    },
    {
      value: 'interactions',
      label: 'Interaksi Bahan',
      icon: <GitCompare className="h-3.5 w-3.5" aria-hidden="true" />,
      count: kb.metrics.totalInteractions,
    },
    {
      value: 'rules',
      label: 'Aturan Kondisi Kulit',
      icon: <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />,
      count: kb.metrics.totalRules,
    },
  ]

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-foreground">
            Kamus Bahan &amp; Aturan Kombinasi
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Referensi bahan kosmetik, interaksi layering, dan aturan kondisi kulit berbasis data
            terverifikasi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void kb.reload()}
            loading={kb.isLoading}
            iconLeft={!kb.isLoading ? <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> : undefined}
          >
            Segarkan
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={kb.openNewModal}
            iconLeft={<Plus className="h-4 w-4" aria-hidden="true" />}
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card size="sm" className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Bahan Terindeks</span>
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-brand-line/70 bg-brand-soft text-brand-foreground"
            >
              <BookOpen className="h-4 w-4" />
            </span>
          </div>
          <div className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
            {kb.metrics.totalIngredients}
          </div>
          <div className="text-xs text-muted-foreground">kamus bahan skincare</div>
        </Card>

        <Card size="sm" className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">
              Terlarang / Obat Keras
            </span>
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-destructive/25 bg-danger-soft text-destructive"
            >
              <AlertTriangle className="h-4 w-4" />
            </span>
          </div>
          <div className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
            {kb.metrics.regulatoryFlagged}
          </div>
          <div className="text-xs text-muted-foreground">penanda regulasi BPOM</div>
        </Card>

        <Card size="sm" className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Matriks Interaksi</span>
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-gold-line bg-gold-soft text-gold"
            >
              <GitCompare className="h-4 w-4" />
            </span>
          </div>
          <div className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
            {kb.metrics.totalInteractions}
          </div>
          <div className="text-xs text-muted-foreground">pasangan bahan aktif</div>
        </Card>

        <Card size="sm" className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">
              Aturan Kondisi Aktif
            </span>
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-brand-line/70 bg-brand-soft text-brand-foreground"
            >
              <ShieldAlert className="h-4 w-4" />
            </span>
          </div>
          <div className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
            {kb.metrics.activeRules} / {kb.metrics.totalRules}
          </div>
          <div className="text-xs text-muted-foreground">aturan aktif terverifikasi</div>
        </Card>
      </div>

      <Tabs
        items={tabItems}
        value={kb.activeTab}
        onValueChange={kb.setActiveTab}
        variant="underline"
        ariaLabel="Kategori Kamus Bahan"
      />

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
