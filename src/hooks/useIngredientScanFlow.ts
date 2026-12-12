// src/hooks/useIngredientScanFlow.ts
// Stateful flow hook for Ingredient Scan: stage transitions, quick-correction & derived lists.

import { useState, useRef, useEffect, useMemo, useCallback } from 'react'
import { useAuthStore } from '@/store/authStore'
import { useInvokeAI } from '@/hooks/useInvokeAI'
import { hasPaidAiQuota, getFeatureCreditCost } from '@/utils/subscriptionHelpers'
import { deriveSkinPassport } from '@/utils/faceScanHelpers'
import { fetchLatestCoinBalance, resolveEffectiveUserId } from '@/lib/faceScanPersistence'
import { executeIngredientScanRequest, persistIngredientScan } from '@/lib/ingredientScanPersistence'
import { useIngredientImageUpload } from '@/hooks/useIngredientImageUpload'
import {
  INGREDIENT_EDUCATION_TIPS,
  deriveIngredientCounts,
  extractHeroActives,
  getIngredientScanStagesText,
  normalizeIngredientBreakdown,
  sanitizeIngredientCustomText,
  type BadgeFilter,
  type IngredientAnalysisResult,
  type ScanStage,
} from '@/utils/ingredientScanHelpers'

export function useIngredientScanFlow() {
  const { user, session, profile, activeSkinProfile, coinBalance, setCoinBalance, subscription } =
    useAuthStore()
  const { invoke, pendingCoinConfirm, confirmCoinUsage, cancelCoinUsage, askCoinConfirmation, getLastError } =
    useInvokeAI()

  const currentCoins = coinBalance?.balance ?? 0
  const ingredientCost = getFeatureCreditCost('ingredient_scan')
  const hasPaidQuota = hasPaidAiQuota(subscription)
  const isFreeTierOutOfCredits = !hasPaidQuota && currentCoins < ingredientCost
  const passport = useMemo(() => deriveSkinPassport(activeSkinProfile), [activeSkinProfile])

  const [stage, setStage] = useState<ScanStage>('upload')
  const [filterBadge, setFilterBadge] = useState<BadgeFilter>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [viewMode, setViewMode] = useState<'chips' | 'cards'>('chips')
  const [isEditingText, setIsEditingText] = useState(false)
  const [editableText, setEditableText] = useState('')
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [scanResult, setScanResult] = useState<IngredientAnalysisResult | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [saveWarning, setSaveWarning] = useState<string | null>(null)
  const [scanTextIndex, setScanTextIndex] = useState(0)
  const [tipIndex, setTipIndex] = useState(0)
  const [showGuideSheet, setShowGuideSheet] = useState(false)

  const topResultRef = useRef<HTMLDivElement>(null)
  const isMountedRef = useRef(true)
  const isRunningRef = useRef(false)

  const upload = useIngredientImageUpload({
    onValidationError: (msg) => setErrorMsg(msg),
    onFileAccepted: () => {
      setErrorMsg(null)
      setSaveWarning(null)
      setScanResult(null)
    },
  })

  const scanStagesText = useMemo(
    () => getIngredientScanStagesText(passport.userSkinType),
    [passport.userSkinType]
  )

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  useEffect(() => {
    if (stage !== 'scanning') {
      setScanTextIndex(0)
      setTipIndex(0)
      return
    }
    const textInterval = setInterval(() => {
      setScanTextIndex((prev) => (prev < scanStagesText.length - 1 ? prev + 1 : prev))
    }, 2800)
    const tipInterval = setInterval(() => {
      setTipIndex((prev) => (prev + 1) % INGREDIENT_EDUCATION_TIPS.length)
    }, 3800)
    return () => {
      clearInterval(textInterval)
      clearInterval(tipInterval)
    }
  }, [stage, scanStagesText.length])

  useEffect(() => {
    if (stage === 'result') topResultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [stage])

  const handleStartAnalysis = useCallback(
    async (customText?: string) => {
      if (isRunningRef.current) return
      const sanitizedCustomText = customText !== undefined ? sanitizeIngredientCustomText(customText) : undefined

      if (customText !== undefined && !sanitizedCustomText) {
        setErrorMsg('Teks komposisi yang dimasukkan kosong atau tidak valid.')
        return
      }
      if (!upload.imageBase64 && !sanitizedCustomText) {
        setErrorMsg('Pilih atau ambil foto label kemasan produk skincare terlebih dahulu.')
        return
      }

      const isQuickCorrection = Boolean(sanitizedCustomText && scanResult !== null)
      let shouldUseCoins = false
      if (!hasPaidQuota) {
        const label = isQuickCorrection
          ? `Hitung Ulang Komposisi (${ingredientCost} Credits)`
          : 'Analisis Komposisi Produk'
        if (!(await askCoinConfirmation(ingredientCost, label))) return
        shouldUseCoins = currentCoins >= ingredientCost
      }

      isRunningRef.current = true
      setErrorMsg(null)
      setSaveWarning(null)
      setIsAnalyzing(true)
      setIsEditingText(false)
      setStage('scanning')

      const restoreOnFailure = (msg: string | null) => {
        if (!isMountedRef.current) return
        setErrorMsg(msg)
        setStage(isQuickCorrection ? 'result' : 'upload')
        if (isQuickCorrection) setIsEditingText(true)
      }

      try {
        const outcome = await executeIngredientScanRequest({
          invoke,
          getLastError,
          sanitizedCustomText,
          imageBase64: upload.imageBase64,
          activeSkinProfile,
          passport,
          useCoins: shouldUseCoins,
          ingredientCost,
        })

        if (!outcome.ok) {
          if (outcome.refreshBalance) {
            const uid = user?.id || session?.user?.id
            if (uid) void fetchLatestCoinBalance(uid).then((b) => b && isMountedRef.current && setCoinBalance(b))
          }
          return restoreOnFailure(outcome.error)
        }

        if (isMountedRef.current) {
          setScanResult(outcome.result)
          setEditableText(
            outcome.result.extracted_raw_text ||
              outcome.normalizedList.map((i) => i.name).join(', ') ||
              sanitizedCustomText ||
              ''
          )
          setFilterBadge('all')
          setSearchQuery('')
          setStage('result')
        }

        const uid = await resolveEffectiveUserId(user?.id || session?.user?.id || profile?.id)
        if (uid) {
          const persisted = await persistIngredientScan({
            userId: uid,
            result: outcome.result,
            normalizedBreakdown: outcome.normalizedList,
            heroActives: outcome.heroActives,
            skinConcerns: activeSkinProfile?.skin_concerns || [],
          })
          if (isMountedRef.current && persisted.warning) setSaveWarning(persisted.warning)
        }
      } catch (err: unknown) {
        console.error('[useIngredientScanFlow] Analysis error:', err)
        restoreOnFailure(
          err instanceof Error && err.message
            ? err.message
            : 'Gagal menganalisis komposisi produk. Silakan coba lagi.'
        )
      } finally {
        isRunningRef.current = false
        if (isMountedRef.current) setIsAnalyzing(false)
      }
    },
    [
      activeSkinProfile, askCoinConfirmation, currentCoins, getLastError, hasPaidQuota,
      ingredientCost, invoke, passport, profile?.id, scanResult, session?.user?.id,
      setCoinBalance, upload.imageBase64, user?.id,
    ]
  )

  const handleResetFlow = useCallback(() => {
    setStage('upload')
    upload.clearImage()
    setScanResult(null)
    setErrorMsg(null)
    setSaveWarning(null)
    setFilterBadge('all')
    setSearchQuery('')
    setIsEditingText(false)
    setEditableText('')
  }, [upload])

  const displayIngredientsList = useMemo(() => {
    const rawList = scanResult?.ingredients_breakdown || scanResult?.key_ingredients || []
    return normalizeIngredientBreakdown(rawList)
  }, [scanResult?.ingredients_breakdown, scanResult?.key_ingredients])

  const heroActivesList = useMemo(
    () => extractHeroActives(displayIngredientsList, scanResult?.hero_actives),
    [displayIngredientsList, scanResult?.hero_actives]
  )

  const counts = useMemo(() => deriveIngredientCounts(displayIngredientsList), [displayIngredientsList])

  const filteredIngredients = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return displayIngredientsList.filter((item) => {
      const matchesBadge = filterBadge === 'all' || item.badge === filterBadge
      const matchesSearch =
        !query ||
        item.name.toLowerCase().includes(query) ||
        Boolean(item.function && item.function.toLowerCase().includes(query)) ||
        Boolean(item.skinType && item.skinType.toLowerCase().includes(query))
      return matchesBadge && matchesSearch
    })
  }, [displayIngredientsList, filterBadge, searchQuery])

  return {
    passport, currentCoins, ingredientCost, isFreeTierOutOfCredits,
    pendingCoinConfirm, confirmCoinUsage, cancelCoinUsage,
    stage, filterBadge, setFilterBadge, searchQuery, setSearchQuery,
    viewMode, setViewMode, isEditingText, setIsEditingText, editableText, setEditableText,
    isAnalyzing, scanResult, errorMsg, saveWarning, scanStagesText, scanTextIndex, tipIndex,
    showGuideSheet, setShowGuideSheet, topResultRef,
    previewUrl: upload.previewUrl, imageBase64: upload.imageBase64,
    isDragging: upload.isDragging, fileInputRef: upload.fileInputRef,
    handleFileChange: upload.handleFileChange, handleDragOver: upload.handleDragOver,
    handleDragLeave: upload.handleDragLeave, handleDrop: upload.handleDrop, clearImage: upload.clearImage,
    handleStartAnalysis, handleResetFlow,
    displayIngredientsList, heroActivesList, counts, filteredIngredients,
  }
}
