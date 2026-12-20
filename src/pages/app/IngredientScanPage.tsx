// src/pages/app/IngredientScanPage.tsx
// Thin page composer for Ingredient Scan (OCR upload, scanning HUD & Stage 3 breakdown).

import { History } from 'lucide-react'
import CoinConfirmModal from '@/components/ui/CoinConfirmModal'
import { Alert, BottomSheet, Button } from '@/components/ui'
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

  return (
    <div className="cluv-canvas-grid cluv-animate-fade">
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

      <div className="cluv-hide-mobile cluv-flex-row cluv-justify-between cluv-items-center cluv-flex-wrap cluv-gap-3 cluv-mb-4">
        <div>
          <h1 className="cluv-title-section cluv-m-0 cluv-flex-row cluv-items-center cluv-gap-2">
            Analisis Komposisi
          </h1>
          <p className="cluv-subtitle cluv-mt-1 cluv-m-0">
            Analisis profil komposisi &amp; kecocokan bahan untuk kulitmu
          </p>
        </div>
        <Button variant="outline" size="sm" iconLeft={<History size={15} />} to="/scan-history">
          Riwayat Scan
        </Button>
      </div>

      {flow.errorMsg && (
        <Alert variant="danger" className="cluv-mb-4">
          {flow.errorMsg}
        </Alert>
      )}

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
        <div className="cluv-flex-col cluv-gap-4">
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
