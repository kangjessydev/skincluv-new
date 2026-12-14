import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { sanitizeAdminError } from '@/utils/adminPermissions'
import {
  DEFAULT_CONCERN_FILTERS,
  getSkinTypeMeta,
  type CorrelationItem,
  type IntelligenceData,
} from '@/components/admin/market-intelligence/types'
import {
  fetchMarketCorrelations,
  fetchMarketIntelligenceStats,
} from '@/components/admin/market-intelligence/marketIntelligenceService'

export function useAdminMarketIntelligence() {
  const [data, setData] = useState<IntelligenceData | null>(null)
  const [correlations, setCorrelations] = useState<CorrelationItem[]>([])
  const [selectedConcern, setSelectedConcern] = useState<string>('all')
  const [isLoadingStats, setIsLoadingStats] = useState(true)
  const [loadingCorrelations, setLoadingCorrelations] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [correlationError, setCorrelationError] = useState<string | null>(null)

  const statsSeqRef = useRef(0)
  const corrSeqRef = useRef(0)

  const loadStats = useCallback(async () => {
    const seq = ++statsSeqRef.current
    setIsLoadingStats(true)
    setErrorMessage(null)
    try {
      const stats = await fetchMarketIntelligenceStats()
      if (seq === statsSeqRef.current) {
        setData(stats)
      }
    } catch (err) {
      if (seq === statsSeqRef.current) {
        setErrorMessage(sanitizeAdminError(err, 'Gagal mengambil statistik intelijen pasar.'))
      }
    } finally {
      if (seq === statsSeqRef.current) {
        setIsLoadingStats(false)
      }
    }
  }, [])

  const loadCorrelations = useCallback(async (concern: string) => {
    const seq = ++corrSeqRef.current
    setLoadingCorrelations(true)
    setCorrelationError(null)
    try {
      const rows = await fetchMarketCorrelations(concern)
      if (seq === corrSeqRef.current) {
        setCorrelations(rows)
      }
    } catch (err) {
      if (seq === corrSeqRef.current) {
        setCorrelationError(sanitizeAdminError(err, 'Gagal memuat matriks korelasi pasar.'))
      }
    } finally {
      if (seq === corrSeqRef.current) {
        setLoadingCorrelations(false)
      }
    }
  }, [])

  useEffect(() => {
    void loadStats()
  }, [loadStats])

  useEffect(() => {
    void loadCorrelations(selectedConcern)
  }, [loadCorrelations, selectedConcern])

  const refreshAll = useCallback(async () => {
    await Promise.all([loadStats(), loadCorrelations(selectedConcern)])
  }, [loadStats, loadCorrelations, selectedConcern])

  const concernFilterOptions = useMemo(() => {
    const seen = new Set<string>(['all'])
    const list = ['all']

    const candidates = [
      ...DEFAULT_CONCERN_FILTERS,
      ...(data?.skin_concerns.map((c) => c.concern) ?? []),
    ]

    for (const raw of candidates) {
      const clean = raw.trim()
      const key = clean.toLowerCase()
      if (clean && !seen.has(key)) {
        seen.add(key)
        list.push(clean)
      }
    }
    return list
  }, [data])

  const kpiSummary = useMemo(() => {
    const telemetry = data?.ai_telemetry
    const totalProfiles = data?.total_profiles ?? 0
    const totalReq = telemetry?.total_requests ?? 0
    const successCount = telemetry?.success_count ?? 0
    const avgLatencyMs = telemetry?.avg_latency_ms ?? 0
    const positiveFb = telemetry?.positive_feedback ?? 0
    const negativeFb = telemetry?.negative_feedback ?? 0
    const totalFeedback = positiveFb + negativeFb

    const successRateLabel =
      totalReq > 0 ? `${((successCount / totalReq) * 100).toFixed(1)}%` : '—'
    const successSubtext =
      totalReq > 0
        ? `${successCount.toLocaleString('id-ID')} dari ${totalReq.toLocaleString('id-ID')} sukses`
        : 'Belum ada permintaan AI'

    const latencyLabel =
      successCount > 0 && avgLatencyMs > 0 ? `${(avgLatencyMs / 1000).toFixed(2)}s` : '—'
    const latencySubtext =
      successCount > 0 && avgLatencyMs > 0
        ? 'Rata-rata pemrosesan AI sukses'
        : 'Belum ada sampel latensi'

    const satisfactionLabel =
      totalFeedback > 0 ? `${((positiveFb / totalFeedback) * 100).toFixed(1)}%` : '—'
    const satisfactionSubtext =
      totalFeedback > 0
        ? `${positiveFb.toLocaleString('id-ID')} dari ${totalFeedback.toLocaleString('id-ID')} rating positif`
        : 'Belum ada feedback pengguna'

    return {
      totalProfiles,
      successRateLabel,
      successSubtext,
      latencyLabel,
      latencySubtext,
      satisfactionLabel,
      satisfactionSubtext,
    }
  }, [data])

  const insights = useMemo(() => {
    const topType = data?.skin_types[0]
    const skinTypeSummary = topType
      ? `Mayoritas profil aktif tercatat bertipe ${getSkinTypeMeta(topType.skin_type).label} (${topType.percentage}% / ${topType.count.toLocaleString('id-ID')} profil). Prioritaskan kurasi produk yang kompatibel pada kategori dominan.`
      : 'Ringkasan demografi akan terisi otomatis setelah pengguna menyimpan Profil Kulit aktif.'

    const topConcernNames = (data?.skin_concerns ?? []).slice(0, 3).map((item) => item.concern)
    const concernSummary =
      topConcernNames.length > 0
        ? `Tiga fokus perawatan tertinggi saat ini: ${topConcernNames.join(', ')}. Jadikan daftar ini acuan kurasi bahan aktif dan katalog.`
        : 'Peringkat keluhan utama akan terbentuk otomatis setelah profil pengguna mulai terkumpul.'

    return { skinTypeSummary, concernSummary }
  }, [data])

  return {
    data,
    correlations,
    selectedConcern,
    setSelectedConcern,
    concernFilterOptions,
    kpiSummary,
    insights,
    isLoadingStats,
    loadingCorrelations,
    isRefreshing: isLoadingStats || loadingCorrelations,
    errorMessage,
    correlationError,
    refreshAll,
  }
}
