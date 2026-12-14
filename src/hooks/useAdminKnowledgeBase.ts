import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  deleteKnowledgeRecord,
  fetchAllKnowledgeData,
  saveConditionRuleRecord,
  saveIngredientRecord,
  saveInteractionRecord,
  toggleConditionRuleActive,
} from '@/components/admin/knowledge-base/knowledgeBaseService'
import {
  EMPTY_INGREDIENT_FORM,
  EMPTY_INTERACTION_FORM,
  EMPTY_RULE_FORM,
  conditionRuleToForm,
  ingredientToForm,
  interactionToForm,
  type ConditionRule,
  type ConditionRuleFormState,
  type IngredientFormState,
  type IngredientInteraction,
  type InteractionFormState,
  type KnowledgeDeleteTarget,
  type KnowledgeFeedback,
  type KnowledgeTab,
} from '@/components/admin/knowledge-base/types'
import type { SkincareIngredient } from '@/types/database'
import { sanitizeAdminError } from '@/utils/adminPermissions'

export function useAdminKnowledgeBase() {
  const [activeTab, setActiveTab] = useState<KnowledgeTab>('ingredients')
  const [ingredients, setIngredients] = useState<SkincareIngredient[]>([])
  const [interactions, setInteractions] = useState<IngredientInteraction[]>([])
  const [rules, setRules] = useState<ConditionRule[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [togglingRuleId, setTogglingRuleId] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<KnowledgeFeedback | null>(null)
  const [modalError, setModalError] = useState<string | null>(null)

  const [ingSearch, setIngSearch] = useState('')
  const [ingCategoryFilter, setIngCategoryFilter] = useState('all')
  const [ingSafetyFilter, setIngSafetyFilter] = useState('all')
  const [intSearch, setIntSearch] = useState('')
  const [intSeverityFilter, setIntSeverityFilter] = useState('all')
  const [ruleSearch, setRuleSearch] = useState('')
  const [ruleSeverityFilter, setRuleSeverityFilter] = useState('all')

  const [isIngModalOpen, setIsIngModalOpen] = useState(false)
  const [ingForm, setIngForm] = useState<IngredientFormState>(EMPTY_INGREDIENT_FORM)
  const [isIntModalOpen, setIsIntModalOpen] = useState(false)
  const [intForm, setIntForm] = useState<InteractionFormState>(EMPTY_INTERACTION_FORM)
  const [isRuleModalOpen, setIsRuleModalOpen] = useState(false)
  const [ruleForm, setRuleForm] = useState<ConditionRuleFormState>(EMPTY_RULE_FORM)
  const [deleteTarget, setDeleteTarget] = useState<KnowledgeDeleteTarget | null>(null)

  const requestSeqRef = useRef(0)

  useEffect(() => {
    if (!feedback) return
    const timer = window.setTimeout(() => setFeedback(null), 5000)
    return () => window.clearTimeout(timer)
  }, [feedback])

  const loadAll = useCallback(async () => {
    const seq = ++requestSeqRef.current
    setIsLoading(true)
    try {
      const data = await fetchAllKnowledgeData()
      if (seq !== requestSeqRef.current) return
      setIngredients(data.ingredients)
      setInteractions(data.interactions)
      setRules(data.rules)
    } catch (err) {
      if (seq !== requestSeqRef.current) return
      setFeedback({ type: 'error', message: sanitizeAdminError(err, 'Gagal memuat Knowledge Base AI.') })
    } finally {
      if (seq === requestSeqRef.current) setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  useEffect(() => {
    if (!isIngModalOpen && !isIntModalOpen && !isRuleModalOpen && !deleteTarget) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (deleteTarget && !isDeleting) {
        setDeleteTarget(null)
      } else if (!isSaving) {
        setIsIngModalOpen(false)
        setIsIntModalOpen(false)
        setIsRuleModalOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isIngModalOpen, isIntModalOpen, isRuleModalOpen, deleteTarget, isSaving, isDeleting])

  const filteredIngredients = useMemo(() => {
    const q = ingSearch.trim().toLowerCase()
    return ingredients.filter((item) => {
      if (ingCategoryFilter !== 'all' && item.category !== ingCategoryFilter) return false
      if (ingSafetyFilter !== 'all' && item.safety_rating !== ingSafetyFilter) return false
      if (!q) return true
      return (
        item.canonical_name.toLowerCase().includes(q) ||
        (item.inci_name?.toLowerCase().includes(q) ?? false) ||
        (item.description?.toLowerCase().includes(q) ?? false) ||
        item.aliases.some((a) => a.toLowerCase().includes(q))
      )
    })
  }, [ingredients, ingSearch, ingCategoryFilter, ingSafetyFilter])

  const filteredInteractions = useMemo(() => {
    const q = intSearch.trim().toLowerCase()
    return interactions.filter((item) => {
      if (intSeverityFilter !== 'all' && item.severity !== intSeverityFilter) return false
      if (!q) return true
      return (
        item.ingredient_a.toLowerCase().includes(q) ||
        item.ingredient_b.toLowerCase().includes(q) ||
        item.risk_title.toLowerCase().includes(q) ||
        item.risk_description.toLowerCase().includes(q)
      )
    })
  }, [interactions, intSearch, intSeverityFilter])

  const filteredRules = useMemo(() => {
    const q = ruleSearch.trim().toLowerCase()
    return rules.filter((item) => {
      if (ruleSeverityFilter !== 'all' && item.severity !== ruleSeverityFilter) return false
      if (!q) return true
      return (
        item.condition_flag.toLowerCase().includes(q) ||
        item.ingredient_category.toLowerCase().includes(q) ||
        item.risk_title.toLowerCase().includes(q) ||
        item.clinical_rationale.toLowerCase().includes(q)
      )
    })
  }, [rules, ruleSearch, ruleSeverityFilter])

  const metrics = useMemo(
    () => ({
      totalIngredients: ingredients.length,
      regulatoryFlagged: ingredients.filter((i) => i.is_banned_substance || i.is_drug_only).length,
      totalInteractions: interactions.length,
      activeRules: rules.filter((r) => r.is_active).length,
      totalRules: rules.length,
    }),
    [ingredients, interactions, rules]
  )

  const runModalSave = async (
    task: () => Promise<string>,
    closeModal: () => void,
    fallbackMsg: string
  ) => {
    setIsSaving(true)
    setModalError(null)
    try {
      const successMessage = await task()
      setFeedback({ type: 'success', message: successMessage })
      closeModal()
      await loadAll()
    } catch (err) {
      setModalError(sanitizeAdminError(err, fallbackMsg))
    } finally {
      setIsSaving(false)
    }
  }

  const openNewModal = () => {
    setModalError(null)
    if (activeTab === 'ingredients') {
      setIngForm(EMPTY_INGREDIENT_FORM)
      setIsIngModalOpen(true)
    } else if (activeTab === 'interactions') {
      setIntForm(EMPTY_INTERACTION_FORM)
      setIsIntModalOpen(true)
    } else {
      setRuleForm(EMPTY_RULE_FORM)
      setIsRuleModalOpen(true)
    }
  }

  const handleSaveIngredient = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!ingForm.canonical_name.trim()) {
      setModalError('Nama bahan kanonikal wajib diisi.')
      return
    }
    await runModalSave(
      async () => {
        const { created, name } = await saveIngredientRecord(ingForm)
        return created ? `Bahan "${name}" ditambahkan.` : `Bahan "${name}" diperbarui.`
      },
      () => setIsIngModalOpen(false),
      'Gagal menyimpan data bahan.'
    )
  }

  const handleSaveInteraction = async (e: React.FormEvent) => {
    e.preventDefault()
    const a = intForm.ingredient_a.trim()
    const b = intForm.ingredient_b.trim()
    if (!a || !b || !intForm.risk_title.trim() || !intForm.risk_description.trim() || !intForm.clinical_action.trim()) {
      setModalError('Bahan A, Bahan B, judul risiko, deskripsi, dan panduan layering wajib diisi.')
      return
    }
    if (a.toLowerCase() === b.toLowerCase()) {
      setModalError('Bahan A dan Bahan B tidak boleh sama.')
      return
    }
    await runModalSave(
      async () => {
        const { created, pairLabel } = await saveInteractionRecord(intForm)
        return created ? `Interaksi ${pairLabel} ditambahkan.` : `Interaksi ${pairLabel} diperbarui.`
      },
      () => setIsIntModalOpen(false),
      'Gagal menyimpan interaksi bahan.'
    )
  }

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!ruleForm.condition_flag.trim() || !ruleForm.ingredient_category.trim() || !ruleForm.risk_title.trim() || !ruleForm.clinical_rationale.trim()) {
      setModalError('Condition flag, kategori bahan, judul risiko, dan penjelasan risiko wajib diisi.')
      return
    }
    await runModalSave(
      async () => {
        const { created, ruleLabel } = await saveConditionRuleRecord(ruleForm)
        return created ? `Aturan ${ruleLabel} ditambahkan.` : `Aturan ${ruleLabel} diperbarui.`
      },
      () => setIsRuleModalOpen(false),
      'Gagal menyimpan aturan kondisi kulit.'
    )
  }

  const handleToggleRule = async (rule: ConditionRule) => {
    setTogglingRuleId(rule.id)
    try {
      await toggleConditionRuleActive(rule.id, !rule.is_active)
      setRules((prev) => prev.map((r) => (r.id === rule.id ? { ...r, is_active: !rule.is_active } : r)))
      setFeedback({ type: 'success', message: `Aturan ${rule.condition_flag} × ${rule.ingredient_category} ${!rule.is_active ? 'diaktifkan' : 'dinonaktifkan'}.` })
    } catch (err) {
      setFeedback({ type: 'error', message: sanitizeAdminError(err, 'Gagal mengubah status aktif aturan.') })
    } finally {
      setTogglingRuleId(null)
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setIsDeleting(true)
    try {
      await deleteKnowledgeRecord(deleteTarget)
      setFeedback({ type: 'success', message: `Entri "${deleteTarget.label}" berhasil dihapus.` })
      setDeleteTarget(null)
      await loadAll()
    } catch (err) {
      setFeedback({ type: 'error', message: sanitizeAdminError(err, 'Gagal menghapus entri.') })
    } finally {
      setIsDeleting(false)
    }
  }

  return {
    activeTab, setActiveTab, filteredIngredients, filteredInteractions, filteredRules, metrics,
    isLoading, isSaving, isDeleting, togglingRuleId, feedback, modalError,
    ingSearch, setIngSearch, ingCategoryFilter, setIngCategoryFilter, ingSafetyFilter, setIngSafetyFilter,
    intSearch, setIntSearch, intSeverityFilter, setIntSeverityFilter, ruleSearch, setRuleSearch, ruleSeverityFilter, setRuleSeverityFilter,
    isIngModalOpen, setIsIngModalOpen, ingForm, setIngForm, isIntModalOpen, setIsIntModalOpen, intForm, setIntForm,
    isRuleModalOpen, setIsRuleModalOpen, ruleForm, setRuleForm, deleteTarget, setDeleteTarget,
    openNewModal,
    startEditIngredient: (ing: SkincareIngredient) => { setModalError(null); setIngForm(ingredientToForm(ing)); setIsIngModalOpen(true) },
    startEditInteraction: (item: IngredientInteraction) => { setModalError(null); setIntForm(interactionToForm(item)); setIsIntModalOpen(true) },
    startEditRule: (item: ConditionRule) => { setModalError(null); setRuleForm(conditionRuleToForm(item)); setIsRuleModalOpen(true) },
    handleSaveIngredient, handleSaveInteraction, handleSaveRule, handleToggleRule, confirmDelete, reload: loadAll,
  }
}
