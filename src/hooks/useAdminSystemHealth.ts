import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { invokeSystemHealthProbe } from '@/components/admin/health/systemHealthService'
import {
  EMPTY_TELEMETRY_24H,
  INITIAL_HEALTH_SERVICES,
  type DiagnosticLogEntry,
  type HealthServiceId,
  type ServiceDisplayStatus,
  type ServiceHealthItem,
  type Telemetry24h,
} from '@/components/admin/health/types'
import { downloadJsonFile } from '@/utils/downloadJson'
import { getWibDateKey } from '@/utils/wibTime'

const WIB_TIME_FMT = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
})

function mapStatusToLogType(status: ServiceDisplayStatus): DiagnosticLogEntry['type'] {
  if (status === 'operational') return 'success'
  if (status === 'degraded' || status === 'unconfigured') return 'warn'
  if (status === 'down') return 'error'
  return 'info'
}

export function useAdminSystemHealth() {
  const [services, setServices] = useState<ServiceHealthItem[]>(INITIAL_HEALTH_SERVICES)
  const [telemetry, setTelemetry] = useState<Telemetry24h>(EMPTY_TELEMETRY_24H)
  const [lastCheckedAt, setLastCheckedAt] = useState<string | null>(null)
  const [isDiagnosingAll, setIsDiagnosingAll] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [diagnosticHistory, setDiagnosticHistory] = useState<DiagnosticLogEntry[]>([])

  const eventSeqRef = useRef(0)
  const isMountedRef = useRef(true)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  const appendHistory = useCallback((message: string, type: DiagnosticLogEntry['type']) => {
    if (!isMountedRef.current) return
    const id = `diag-${++eventSeqRef.current}`
    const time = `${WIB_TIME_FMT.format(new Date())} WIB`
    setDiagnosticHistory((prev) => [{ id, time, message, type }, ...prev.slice(0, 19)])
  }, [])

  const runDiagnosticForService = useCallback(
    async (serviceId: HealthServiceId) => {
      setErrorMessage(null)
      setServices((prev) =>
        prev.map((svc) => (svc.id === serviceId ? { ...svc, status: 'testing' } : svc))
      )

      try {
        const res = await invokeSystemHealthProbe(serviceId)
        if (!isMountedRef.current) return

        setTelemetry(res.telemetry_24h)
        setLastCheckedAt(res.checked_at)
        const probed = res.services.find((s) => s.id === serviceId)
        if (probed) {
          setServices((prev) => prev.map((svc) => (svc.id === serviceId ? probed : svc)))
          appendHistory(
            `${probed.name}: ${probed.message ?? probed.status}`,
            mapStatusToLogType(probed.status)
          )
        }
      } catch (err) {
        if (!isMountedRef.current) return
        const msg = err instanceof Error ? err.message : 'Gagal menjalankan probe layanan.'
        const failedAt = new Date().toISOString()
        setErrorMessage(msg)
        setServices((prev) =>
          prev.map((svc) =>
            svc.id === serviceId
              ? { ...svc, status: 'down', latencyMs: null, lastChecked: failedAt, message: msg }
              : svc
          )
        )
        appendHistory(`Probe ${serviceId} gagal: ${msg}`, 'error')
      }
    },
    [appendHistory]
  )

  const runAllDiagnostics = useCallback(async () => {
    setIsDiagnosingAll(true)
    setErrorMessage(null)
    setServices((prev) => prev.map((svc) => ({ ...svc, status: 'testing' })))
    appendHistory('Mengirim probe kesehatan server-side via admin-system-health...', 'info')

    try {
      const res = await invokeSystemHealthProbe('all')
      if (!isMountedRef.current) return

      setTelemetry(res.telemetry_24h)
      setLastCheckedAt(res.checked_at)
      setServices((prev) =>
        prev.map((existing) => res.services.find((s) => s.id === existing.id) ?? existing)
      )

      for (const svc of res.services) {
        appendHistory(`${svc.name}: ${svc.message ?? svc.status}`, mapStatusToLogType(svc.status))
      }
    } catch (err) {
      if (!isMountedRef.current) return
      const msg = err instanceof Error ? err.message : 'Gagal menghubungi admin-system-health.'
      const failedAt = new Date().toISOString()
      setErrorMessage(msg)
      setServices((prev) =>
        prev.map((svc) => ({
          ...svc,
          status: 'down',
          latencyMs: null,
          lastChecked: failedAt,
          message: msg,
        }))
      )
      appendHistory(`Diagnostik server gagal: ${msg}`, 'error')
    } finally {
      if (isMountedRef.current) {
        setIsDiagnosingAll(false)
      }
    }
  }, [appendHistory])

  useEffect(() => {
    void runAllDiagnostics()
  }, [runAllDiagnostics])

  const overallStatus = useMemo<{
    status: ServiceDisplayStatus
    label: string
    desc: string
  }>(() => {
    const hasDown = services.some((s) => s.status === 'down')
    const hasDegraded = services.some((s) => s.status === 'degraded')
    const hasUnconfigured = services.some((s) => s.status === 'unconfigured')
    const isTesting = services.some((s) => s.status === 'testing')

    if (hasDown) {
      return {
        status: 'down',
        label: 'Peringatan: Gangguan Layanan Terdeteksi',
        desc: 'Satu atau lebih dependensi gagal dijangkau atau mengembalikan status error dari server.',
      }
    }
    if (hasDegraded) {
      return {
        status: 'degraded',
        label: 'Perhatian: Latensi Tinggi / Degradasi Terdeteksi',
        desc: 'Layanan masih merespons namun mengalami antrean, batas rate limit, atau latensi melebihi ambang normal.',
      }
    }
    if (hasUnconfigured) {
      return {
        status: 'unconfigured',
        label: 'Konfigurasi Secret / Environment Belum Lengkap',
        desc: 'Sebagian layanan belum memiliki kredensial Vault atau environment Edge Runtime yang aktif.',
      }
    }
    if (isTesting) {
      return {
        status: 'testing',
        label: 'Sedang Menjalankan Probe Kesehatan Server-Side...',
        desc: 'Memverifikasi konektivitas DB, Cloud Storage, Gemini API, Tavily Search, dan Tripay Gateway.',
      }
    }
    return {
      status: 'operational',
      label: 'Semua Layanan Beroperasi Normal (All Systems Operational)',
      desc: 'Seluruh dependensi utama merespons sehat melalui Edge Function admin-system-health.',
    }
  }, [services])

  const handleExportReport = () => {
    const report = {
      exported_at: new Date().toISOString(),
      checked_at: lastCheckedAt,
      overall_status: overallStatus.status,
      telemetry_24h: telemetry,
      services: services.map((s) => ({
        id: s.id,
        name: s.name,
        provider: s.provider,
        status: s.status,
        latency_ms: s.latencyMs,
        probe_mode: s.probeMode,
        message: s.message,
        last_checked: s.lastChecked,
      })),
      recent_events: diagnosticHistory,
    }

    const ok = downloadJsonFile(report, `skincluv-system-health-${getWibDateKey()}.json`)
    if (!ok) {
      setErrorMessage('Gagal mengekspor laporan kesehatan sistem ke berkas JSON.')
    }
  }

  return {
    services,
    telemetry,
    lastCheckedAt,
    isDiagnosingAll,
    errorMessage,
    diagnosticHistory,
    overallStatus,
    runDiagnosticForService,
    runAllDiagnostics,
    handleExportReport,
  }
}
