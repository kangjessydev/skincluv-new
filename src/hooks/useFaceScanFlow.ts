// src/hooks/useFaceScanFlow.ts
// Event-driven 4-gate Face Scan flow with fail-closed validation, refund refresh & StrictMode lock.

import { useState, useRef, useEffect, useCallback } from 'react'
import { useAuthStore } from '@/store/authStore'
import { useInvokeAI } from '@/hooks/useInvokeAI'
import { AI_ERROR_USER_CANCELLED } from '@/hooks/invokeAiHelpers'
import { hasPaidAiQuota, getFeatureCreditCost } from '@/utils/subscriptionHelpers'
import { validateImageQuality } from '@/utils/imageQualityValidator'
import { detectHumanFace, disposeFaceLandmarker } from '@/utils/faceLandmarkDetector'
import {
  fetchLatestCoinBalance,
  persistFaceScanAndProfile,
  resolveEffectiveUserId,
} from '@/lib/faceScanPersistence'
import { useFaceImageUpload } from '@/hooks/useFaceImageUpload'
import {
  FACE_SCAN_STAGES_TEXT,
  FACIAL_EDUCATION_TIPS,
  normalizeFaceAnalysisResult,
  type AnalysisResult,
  type FaceValidationResponse,
  type Stage,
} from '@/utils/faceScanHelpers'

export function useFaceScanFlow() {
  const { user, session, profile, activeSkinProfile, setActiveSkinProfile, coinBalance, setCoinBalance, subscription } =
    useAuthStore()
  const { invoke, pendingCoinConfirm, confirmCoinUsage, cancelCoinUsage, askCoinConfirmation, getLastError } =
    useInvokeAI()

  const currentCoins = coinBalance?.balance ?? 0
  const faceCost = getFeatureCreditCost('face_analysis')
  const isFreeTierOutOfCredits = !hasPaidAiQuota(subscription) && currentCoins < faceCost

  const [stage, setStage] = useState<Stage>('upload')
  const [showGuidelineSheet, setShowGuidelineSheet] = useState(false)
  const [scanTextIndex, setScanTextIndex] = useState(0)
  const [tipIndex, setTipIndex] = useState(0)
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null)
  const [selectedAreaId, setSelectedAreaId] = useState<string>('area_forehead')
  const [createdScanId, setCreatedScanId] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [saveWarning, setSaveWarning] = useState<string | null>(null)

  const topResultRef = useRef<HTMLDivElement>(null)
  const isMountedRef = useRef(true)
  const isRunningRef = useRef(false)
  const textIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const upload = useFaceImageUpload({
    onValidationError: (msg) => setErrorMsg(msg),
    onFileAccepted: () => {
      setErrorMsg(null)
      setSaveWarning(null)
      setAnalysisResult(null)
      setCreatedScanId(null)
    },
  })

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
      if (textIntervalRef.current) clearInterval(textIntervalRef.current)
      disposeFaceLandmarker()
    }
  }, [])

  useEffect(() => {
    if (stage !== 'scanning') return
    const tipInterval = setInterval(() => {
      setTipIndex((prev) => (prev + 1) % FACIAL_EDUCATION_TIPS.length)
    }, 3800)
    return () => clearInterval(tipInterval)
  }, [stage])

  useEffect(() => {
    if (stage === 'result') topResultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [stage])

  const handleClearImage = useCallback(() => {
    upload.clearImage()
    setAnalysisResult(null)
    setCreatedScanId(null)
    setSaveWarning(null)
  }, [upload])

  const handleResetFlow = useCallback(() => {
    setStage('upload')
    upload.clearImage()
    setAnalysisResult(null)
    setErrorMsg(null)
    setSaveWarning(null)
    setCreatedScanId(null)
  }, [upload])

  const executeScanPipeline = useCallback(
    async (forceReanalysisMode: boolean) => {
      if (isRunningRef.current) return
      if (!upload.imageBase64) {
        setErrorMsg('Pilih atau unggah foto wajah terlebih dahulu.')
        return
      }
      if (isFreeTierOutOfCredits) {
        const label = forceReanalysisMode
          ? `Analisis Ulang Wajah (${faceCost} Credits)`
          : 'Analisis Kulit AI'
        const confirmed = await askCoinConfirmation(faceCost, label)
        if (!confirmed) return
      }

      isRunningRef.current = true
      setErrorMsg(null)
      setSaveWarning(null)
      setCreatedScanId(null)
      setScanTextIndex(0)
      setStage('scanning')

      const stopTimer = () => {
        if (textIntervalRef.current) {
          clearInterval(textIntervalRef.current)
          textIntervalRef.current = null
        }
      }
      const abortToUpload = (msg: string | null) => {
        stopTimer()
        if (isMountedRef.current) {
          setErrorMsg(msg)
          setStage('upload')
        }
      }

      try {
        const qualityRes = await validateImageQuality(upload.imageBase64)
        if (!qualityRes.isValid) return abortToUpload(qualityRes.message)

        const faceRes = await detectHumanFace(upload.imageBase64)
        if (!faceRes.isHuman || faceRes.faceCount === 0) {
          return abortToUpload(
            faceRes.rejectionReason ||
              'Foto yang Anda unggah terdeteksi sebagai produk skincare, hewan, atau objek non-manusia.'
          )
        }
        if (!faceRes.isUnobstructed) {
          return abortToUpload(
            faceRes.rejectionReason ||
              'Wajah terdeteksi terhalang ponsel atau masker. Pastikan dahi, mata, hidung, dan dagu terlihat jelas.'
          )
        }

        const valRes = await invoke<FaceValidationResponse>({
          feature_slug: 'face_validation',
          messages: [
            {
              role: 'user',
              content:
                'Verifikasi apakah gambar ini adalah foto wajah manusia yang layak untuk observasi visual kulit.',
            },
          ],
          input_context: { image_base64: upload.imageBase64 },
        })
        if (!valRes) {
          const valErr = getLastError()
          return abortToUpload(
            valErr === AI_ERROR_USER_CANCELLED
              ? null
              : valErr || 'Validasi foto wajah gagal karena kendala koneksi AI. Saldo Credit kamu aman.'
          )
        }
        if (valRes.is_valid_face !== true) {
          return abortToUpload(
            valRes.reason ||
              'Wajah tidak terlihat cukup jelas untuk observasi visual. Gunakan foto dengan pencahayaan alami tanpa filter.'
          )
        }

        await new Promise((resolve) => setTimeout(resolve, 350))
        if (isMountedRef.current) {
          setScanTextIndex(1)
          textIntervalRef.current = setInterval(() => {
            setScanTextIndex((prev) => (prev < FACE_SCAN_STAGES_TEXT.length - 1 ? prev + 1 : prev))
          }, 1800)
        }

        const result = await invoke<AnalysisResult & { is_valid_face?: boolean; reason?: string }>({
          feature_slug: 'face_analysis',
          messages: [{ role: 'user', content: 'Analisis kondisi kulit dari foto wajah yang dilampirkan.' }],
          input_context: { image_base64: upload.imageBase64 },
          force_reanalysis: forceReanalysisMode,
        })
        stopTimer()

        if (!result) {
          const actualErr = getLastError()
          if (actualErr === AI_ERROR_USER_CANCELLED) return abortToUpload(null)
          return abortToUpload(
            actualErr === 'INSUFFICIENT_CREDITS'
              ? `Credits kamu tidak mencukupi untuk Analisis Wajah (butuh ${faceCost} Credits). Selesaikan misi harian atau tingkatkan paket.`
              : actualErr || 'Layanan analisis AI sedang sibuk. Saldo Credit kamu tetap aman. Silakan coba lagi.'
          )
        }

        const invalidPayload =
          result.is_valid_face === false ||
          (typeof result.overall_score !== 'number' && !result.skin_type)
        if (invalidPayload) {
          const uid = user?.id || session?.user?.id
          if (uid) void fetchLatestCoinBalance(uid).then((b) => b && isMountedRef.current && setCoinBalance(b))
          return abortToUpload(
            result.reason || 'Foto belum terbaca sebagai wajah yang jelas. Saldo Credit/kuota kamu telah diamankan.'
          )
        }

        const normalized = normalizeFaceAnalysisResult(result)
        if (isMountedRef.current) {
          setAnalysisResult(normalized)
          if (normalized.area_evaluations?.length) setSelectedAreaId(normalized.area_evaluations[0].id)
          setStage('result')
        }

        const uid = await resolveEffectiveUserId(user?.id || session?.user?.id || profile?.id)
        if (uid) {
          const persisted = await persistFaceScanAndProfile({
            userId: uid,
            normalized,
            forceReanalysis: forceReanalysisMode,
          })
          if (isMountedRef.current) {
            if (persisted.scanId) setCreatedScanId(persisted.scanId)
            if (persisted.syncedProfile) setActiveSkinProfile(persisted.syncedProfile)
            if (persisted.warning) setSaveWarning(persisted.warning)
          }
        }
      } catch (err) {
        console.error('[useFaceScanFlow] Pipeline error:', err)
        abortToUpload('Terjadi kendala saat menganalisis foto. Saldo Credit kamu tidak berkurang. Silakan coba lagi.')
      } finally {
        stopTimer()
        isRunningRef.current = false
      }
    },
    [
      askCoinConfirmation,
      faceCost,
      getLastError,
      invoke,
      isFreeTierOutOfCredits,
      profile?.id,
      session?.user?.id,
      setActiveSkinProfile,
      setCoinBalance,
      upload.imageBase64,
      user?.id,
    ]
  )

  return {
    activeSkinProfile,
    currentCoins,
    faceCost,
    isFreeTierOutOfCredits,
    pendingCoinConfirm,
    confirmCoinUsage,
    cancelCoinUsage,
    stage,
    previewUrl: upload.previewUrl,
    imageBase64: upload.imageBase64,
    isDragging: upload.isDragging,
    fileInputRef: upload.fileInputRef,
    handleFileChange: upload.handleFileChange,
    handleDragOver: upload.handleDragOver,
    handleDragLeave: upload.handleDragLeave,
    handleDrop: upload.handleDrop,
    handleClearImage,
    handleResetFlow,
    showGuidelineSheet,
    setShowGuidelineSheet,
    scanTextIndex,
    tipIndex,
    analysisResult,
    selectedAreaId,
    setSelectedAreaId,
    createdScanId,
    errorMsg,
    saveWarning,
    topResultRef,
    handleStartFlow: () => void executeScanPipeline(false),
    handleForceReanalyze: () => void executeScanPipeline(true),
  }
}
