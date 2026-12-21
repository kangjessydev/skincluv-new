// src/pages/app/IngredientScanPage.tsx
// Thin page composer for Ingredient Scan (OCR upload, scanning HUD & Stage 3 breakdown).

import { History } from 'lucide-react'
import CoinConfirmModal from '@/components/ui/CoinConfirmModal'
import { Alert, BottomSheet, Button, PageHeader } from '@/components/ui'
import { useConsumerShellSlot } from '@/components/layout/consumerShellContext'
import { useIngredientScanFlow } from '@/hooks/useIngredientScanFlow'
import { IngredientUploadStage } from '@/components/ingredient-scan/IngredientUploadStage'
import { IngredientScanningHud } from '@/components/ingredient-scan/IngredientScanningHud'
import { IngredientResultHeader } from '@/components/ingredient-scan/IngredientResultHeader'
import { IngredientHighlightsAndLayering } from '@/components/ingredient-scan/IngredientHighlightsAndLayering'
import { IngredientFilterableList } from '@/components/ingredient-scan/IngredientFilterableList'
import { IngredientGuidelinesPanel } from '@/components/ingredient-scan/IngredientGuidelinesPanel'

export type {
  PersonalContraindication,
  LayeringCombo,
  IngredientItem,
  IngredientAnalysisResult,
} from '@/utils/ingredientScanHelpers'

export default function IngredientScanPage() {
  const flow = useIngredientScanFlow()

  useConsumerShellSlot({ isImmersive: flow.stage === 'scanning' })

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 px-4 pt-4 pb-8 animate-in fade-in-0 duration-200 lg:space-y-6 lg:px-8 lg:py-8">
      {flow.pendingCoinConfirm && (
        <CoinConfirmModal
          isOpen={true}
          coinCost={flow.pendingCoinConfirm.coinCost}
          currentBalance={flow.currentCoins}
          featureName={flow.pendingCoinConfirm.featureName || 'Analisis Komposisi AI'}
          onConfirm={flow.confirmCoinUsage}
          onCancel={flow.cancelCoinUsage}
        />
      )}

      <div ref={flow.topResultRef} />

      <PageHeader
        hideTitleOnMobile
        title="Analisis Komposisi"
        subtitle="Analisis profil komposisi & kecocokan bahan untuk kulitmu"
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

      {flow.errorMsg && <Alert variant="danger">{flow.errorMsg}</Alert>}

      {flow.stage === 'upload' && (
        <IngredientUploadStage
          previewUrl={flow.previewUrl}
          imageBase64={flow.imageBase64}
          isDragging={flow.isDragging}
          isAnalyzing={flow.isAnalyzing}
          isFreeTierOutOfCredits={flow.isFreeTierOutOfCredits}
          ingredientCost={flow.ingredientCost}
          currentCoins={flow.currentCoins}
          fileInputRef={flow.fileInputRef}
          passport={flow.passport}
          onFileChange={flow.handleFileChange}
          onDragOver={flow.handleDragOver}
          onDragLeave={flow.handleDragLeave}
          onDrop={flow.handleDrop}
          onClearImage={flow.clearImage}
          onStartFlow={() => void flow.handleStartAnalysis()}
          onOpenGuidelines={() => flow.setShowGuideSheet(true)}
        />
      )}

      {flow.stage === 'scanning' && (
        <IngredientScanningHud
          previewUrl={flow.previewUrl}
          scanStatusText={flow.scanStagesText[flow.scanTextIndex] ?? flow.scanStagesText[0]}
          tipIndex={flow.tipIndex}
        />
      )}

      {flow.stage === 'result' && flow.scanResult && (
        <div className="flex flex-col gap-4">
          <IngredientResultHeader
            previewUrl={flow.previewUrl}
            scanResult={flow.scanResult}
            counts={flow.counts}
            passport={flow.passport}
            saveWarning={flow.saveWarning}
          />

          <IngredientHighlightsAndLayering
            scanResult={flow.scanResult}
            heroActives={flow.heroActivesList}
            rawIngredientsList={flow.displayIngredientsList}
            passport={flow.passport}
            isEditingText={flow.isEditingText}
            editableText={flow.editableText}
            isAnalyzing={flow.isAnalyzing}
            ingredientCost={flow.ingredientCost}
            onToggleEditText={() => flow.setIsEditingText((prev) => !prev)}
            onChangeEditableText={flow.setEditableText}
            onReanalyzeWithText={() => {
              if (flow.editableText.trim()) void flow.handleStartAnalysis(flow.editableText)
            }}
          />

          <IngredientFilterableList
            productName={flow.scanResult.product_name}
            counts={flow.counts}
            filterBadge={flow.filterBadge}
            onChangeFilter={flow.setFilterBadge}
            searchQuery={flow.searchQuery}
            onChangeSearch={flow.setSearchQuery}
            viewMode={flow.viewMode}
            onChangeViewMode={flow.setViewMode}
            filteredIngredients={flow.filteredIngredients}
            onResetFlow={flow.handleResetFlow}
          />
        </div>
      )}

      <BottomSheet
        isOpen={flow.showGuideSheet}
        onClose={() => flow.setShowGuideSheet(false)}
        title="Panduan Label & Profil Kulit"
        subtitle="Cara membaca komposisi kosmetik secara mandiri"
      >
        <IngredientGuidelinesPanel passport={flow.passport} />
      </BottomSheet>
    </div>
  )
}
