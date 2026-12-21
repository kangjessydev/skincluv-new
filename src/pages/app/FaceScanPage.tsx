// src/pages/app/FaceScanPage.tsx
// Thin Face Scanner orchestrator powered by race-safe useFaceScanFlow & unified Tailwind UI panels.

import { useMemo } from 'react'
import { AlertCircle, AlertTriangle, History } from 'lucide-react'
import { Alert, BottomSheet, Button, PageHeader } from '@/components/ui'
import CoinConfirmModal from '@/components/ui/CoinConfirmModal'
import { useConsumerShellSlot } from '@/components/layout/consumerShellContext'
import { useFaceScanFlow } from '@/hooks/useFaceScanFlow'
import { deriveSkinPassport } from '@/utils/faceScanHelpers'
import { FaceUploadStage } from '@/components/face-scan/FaceUploadStage'
import { FaceGuidelinesPanel } from '@/components/face-scan/FaceGuidelinesPanel'
import { FaceScanningHud } from '@/components/face-scan/FaceScanningHud'
import { FaceResultHero } from '@/components/face-scan/FaceResultHero'
import { FaceAreaEvaluationCard } from '@/components/face-scan/FaceAreaEvaluationCard'
import { FaceRecommendationsCard } from '@/components/face-scan/FaceRecommendationsCard'
import { FaceHabitsCard } from '@/components/face-scan/FaceHabitsCard'

export default function FaceScanPage() {
  const flow = useFaceScanFlow()

  const passport = useMemo(
    () => deriveSkinPassport(flow.activeSkinProfile),
    [flow.activeSkinProfile]
  )

  useConsumerShellSlot({ isImmersive: flow.stage === 'scanning' })

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 px-4 pt-4 pb-8 animate-in fade-in-0 duration-200 lg:space-y-6 lg:px-8 lg:py-8">
      {flow.pendingCoinConfirm && (
        <CoinConfirmModal
          isOpen={true}
          coinCost={flow.pendingCoinConfirm.coinCost}
          currentBalance={flow.currentCoins}
          featureName={flow.pendingCoinConfirm.featureName || 'Analisis Kulit AI'}
          onConfirm={flow.confirmCoinUsage}
          onCancel={flow.cancelCoinUsage}
        />
      )}

      <div ref={flow.topResultRef} />

      <PageHeader
        hideTitleOnMobile
        title="Skin Assessment"
        subtitle="Ketahui kondisi kulitmu & cari cara perawatannya"
        actions={
          <Button
            variant="outline"
            size="sm"
            iconLeft={<History className="h-3.5 w-3.5" aria-hidden="true" />}
            to="/scan-history"
          >
            Riwayat Scan
          </Button>
        }
      />

      {flow.errorMsg && (
        <Alert variant="danger" icon={<AlertCircle className="h-4.5 w-4.5" aria-hidden="true" />}>
          {flow.errorMsg}
        </Alert>
      )}

      {flow.saveWarning && (
        <Alert variant="warning" icon={<AlertTriangle className="h-4.5 w-4.5" aria-hidden="true" />}>
          {flow.saveWarning}
        </Alert>
      )}

      {flow.stage === 'upload' && (
        <FaceUploadStage
          previewUrl={flow.previewUrl}
          imageBase64={flow.imageBase64}
          isDragging={flow.isDragging}
          isFreeTierOutOfCredits={flow.isFreeTierOutOfCredits}
          faceCost={flow.faceCost}
          currentCoins={flow.currentCoins}
          fileInputRef={flow.fileInputRef}
          passport={passport}
          onFileChange={flow.handleFileChange}
          onDragOver={flow.handleDragOver}
          onDragLeave={flow.handleDragLeave}
          onDrop={flow.handleDrop}
          onClearImage={flow.handleClearImage}
          onStartFlow={flow.handleStartFlow}
          onOpenGuidelines={() => flow.setShowGuidelineSheet(true)}
        />
      )}

      {flow.stage === 'scanning' && (
        <FaceScanningHud
          previewUrl={flow.previewUrl}
          scanTextIndex={flow.scanTextIndex}
          tipIndex={flow.tipIndex}
        />
      )}

      {flow.stage === 'result' && flow.analysisResult && (
        <div className="flex flex-col gap-5">
          <FaceResultHero
            analysisResult={flow.analysisResult}
            userSkinType={passport.userSkinType}
            previewUrl={flow.previewUrl}
            faceCost={flow.faceCost}
            onResetFlow={flow.handleResetFlow}
            onForceReanalyze={flow.handleForceReanalyze}
          />

          <FaceAreaEvaluationCard
            areaEvaluations={flow.analysisResult.area_evaluations ?? []}
            selectedAreaId={flow.selectedAreaId}
            onSelectArea={flow.setSelectedAreaId}
          />

          <FaceRecommendationsCard
            heroIngredients={flow.analysisResult.recommended_ingredients ?? []}
            createdScanId={flow.createdScanId}
          />

          <FaceHabitsCard
            tipsDo={flow.analysisResult.tips_do ?? []}
            tipsReduce={flow.analysisResult.tips_reduce ?? []}
            tipsAvoid={flow.analysisResult.tips_avoid ?? []}
            createdScanId={flow.createdScanId}
            onResetFlow={flow.handleResetFlow}
          />
        </div>
      )}

      <BottomSheet
        isOpen={flow.showGuidelineSheet}
        onClose={() => flow.setShowGuidelineSheet(false)}
        title="Panduan Kualitas Foto Wajah"
        subtitle="Observasi kosmetik akurat tanpa filter & distorsi"
      >
        <FaceGuidelinesPanel passport={passport} />
      </BottomSheet>
    </div>
  )
}
