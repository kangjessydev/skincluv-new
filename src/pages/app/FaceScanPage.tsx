// src/pages/app/FaceScanPage.tsx
// Thin Face Scanner orchestrator powered by race-safe useFaceScanFlow & modular Cluv UI panels.

import { useMemo } from 'react'
import { AlertCircle, AlertTriangle, History } from 'lucide-react'
import { Alert, BottomSheet, Button } from '@/components/ui'
import CoinConfirmModal from '@/components/ui/CoinConfirmModal'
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

  return (
    <div className="cluv-canvas-grid cluv-animate-fade">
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

      <div className="cluv-hide-mobile cluv-flex-row cluv-justify-between cluv-items-center cluv-flex-wrap cluv-gap-3 cluv-mb-4">
        <div>
          <h1 className="cluv-title-section cluv-m-0">Skin Assessment</h1>
          <p className="cluv-subtitle cluv-mt-1 cluv-m-0">
            Ketahui kondisi kulitmu &amp; cari cara perawatannya
          </p>
        </div>
        <Button variant="outline" size="sm" iconLeft={<History size={15} />} to="/scan-history">
          Riwayat Scan
        </Button>
      </div>

      {flow.errorMsg && (
        <div className="cluv-mb-4">
          <Alert variant="danger" icon={<AlertCircle size={18} />}>
            {flow.errorMsg}
          </Alert>
        </div>
      )}

      {flow.saveWarning && (
        <div className="cluv-mb-4">
          <Alert variant="warning" icon={<AlertTriangle size={18} />}>
            {flow.saveWarning}
          </Alert>
        </div>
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
        <div className="cluv-flex-col cluv-gap-5">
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
