// src/pages/app/ScanHistoryPage.tsx
// Thin page composer for Skin Journey & Scan History (Invariants 9, 13, 19).

import { ScanFace } from 'lucide-react'
import { useScanHistory } from '@/hooks/useScanHistory'
import { ScanHistoryFilterBar } from '@/components/scans/ScanHistoryFilterBar'
import { ScanHistoryCardsGrid } from '@/components/scans/ScanHistoryCardsGrid'
import FaceScanDetailModal from '@/components/scans/FaceScanDetailModal'
import IngredientScanDetailModal from '@/components/scans/IngredientScanDetailModal'

export default function ScanHistoryPage() {
  const history = useScanHistory()

  return (
    <div className="cluv-canvas-grid cluv-animate-fade">
      <header className="cluv-mb-4">
        <div className="cluv-badge is-teal is-sm cluv-mb-2">
          <ScanFace size={13} />
          <span>SKIN JOURNEY</span>
        </div>
        <h1 className="cluv-title-section cluv-m-0">Skin Journey &amp; Riwayat Analisis</h1>
        <p className="cluv-subtitle cluv-mt-1">
          Pantau perkembangan kondisi kulit dan riwayat analisis formula skincare secara berkala.
        </p>
      </header>

      <ScanHistoryFilterBar
        activeTab={history.activeTab}
        onSwitchTab={history.switchTab}
        searchQuery={history.searchQuery}
        onChangeSearch={history.setSearchQuery}
        faceFilter={history.faceFilter}
        onChangeFaceFilter={history.setFaceFilter}
        ingFilter={history.ingFilter}
        onChangeIngFilter={history.setIngFilter}
        faceCounts={history.faceCounts}
        ingCounts={history.ingCounts}
        isFilterActive={history.isFilterActive}
        activeFilterLabel={history.activeFilterLabel}
        onResetActiveFilter={history.resetActiveFilter}
      />

      <ScanHistoryCardsGrid
        activeTab={history.activeTab}
        loading={history.loading}
        errorMsg={history.errorMsg}
        totalFaceCount={history.scans.length}
        totalIngCount={history.ingredientScans.length}
        latestFaceId={history.scans[0]?.id}
        latestIngId={history.ingredientScans[0]?.id}
        filteredFaceScans={history.filteredFaceScans}
        filteredIngScans={history.filteredIngScans}
        onRetry={() => void history.refetch()}
        onResetSearchAndFilter={history.resetSearchAndFilter}
        onSelectFaceScan={history.setSelectedScan}
        onSelectIngScan={history.setSelectedIngredientScan}
      />

      <FaceScanDetailModal
        scan={history.selectedScan}
        onClose={() => history.setSelectedScan(null)}
      />

      <IngredientScanDetailModal
        scan={history.selectedIngredientScan}
        onClose={() => history.setSelectedIngredientScan(null)}
      />
    </div>
  )
}
