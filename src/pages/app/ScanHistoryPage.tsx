// src/pages/app/ScanHistoryPage.tsx
// Thin page composer for Skin Journey & Scan History (Invariants 9, 13, 19).

import { ScanFace } from 'lucide-react'
import { Badge, PageHeader } from '@/components/ui'
import { useScanHistory } from '@/hooks/useScanHistory'
import { ScanHistoryFilterBar } from '@/components/scans/ScanHistoryFilterBar'
import { ScanHistoryCardsGrid } from '@/components/scans/ScanHistoryCardsGrid'
import FaceScanDetailModal from '@/components/scans/FaceScanDetailModal'
import IngredientScanDetailModal from '@/components/scans/IngredientScanDetailModal'

export default function ScanHistoryPage() {
  const history = useScanHistory()

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 px-4 pt-4 pb-8 animate-in fade-in-0 duration-200 lg:space-y-6 lg:px-8 lg:py-8">
      <PageHeader
        hideTitleOnMobile
        title="Skin Journey & Riwayat Analisis"
        subtitle="Pantau perkembangan kondisi kulit dan riwayat analisis formula skincare secara berkala."
        badge={
          <Badge
            variant="brand"
            size="sm"
            icon={<ScanFace className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            SKIN JOURNEY
          </Badge>
        }
      />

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
