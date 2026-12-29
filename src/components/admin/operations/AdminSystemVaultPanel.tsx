import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Cpu, Eye, EyeOff, KeyRound, PlugZap, Save } from 'lucide-react'
import { Alert, Badge, Button, Card, Input } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { getAdminPermissions } from '@/utils/adminPermissions'
import { invokeSystemHealthProbe } from '@/components/admin/health/systemHealthService'
import { CoreServicesStatusCard } from '@/components/admin/dashboard/CoreServicesStatusCard'
import type { DashboardHealthSummary } from '@/hooks/useAdminDashboardSummary'
import {
  GEMINI_VAULT_SECRET_NAME,
  SINTESIS_DAILY_CAPS_LABEL,
  SINTESIS_RUNTIME_MODEL,
  listVaultSecretsMetadata,
  saveGeminiVaultKey,
  testGeminiVaultConnection,
  type VaultSecretMetadata,
} from './systemVaultService'
import { VaultSecretsListCard } from './VaultSecretsListCard'

export function AdminSystemVaultPanel() {
  const { userRoles, isAdmin } = useAuthStore()
  const permissions = useMemo(() => getAdminPermissions(userRoles, isAdmin), [userRoles, isAdmin])

  const [apiKeyInput, setApiKeyInput] = useState('')
  const [showKey, setShowKey] = useState(false)
  const [isSavingKey, setIsSavingKey] = useState(false)
  const [isTestingConn, setIsTestingConn] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  )

  const [healthSummary, setHealthSummary] = useState<DashboardHealthSummary | null>(null)
  const [isLoadingHealth, setIsLoadingHealth] = useState(permissions.isSuper)
  const [healthError, setHealthError] = useState<string | undefined>(undefined)
  const [savedSecrets, setSavedSecrets] = useState<VaultSecretMetadata[]>([])
  const [isLoadingSecrets, setIsLoadingSecrets] = useState(true)
  const [secretsError, setSecretsError] = useState<string | null>(null)

  const loadVaultSecrets = useCallback(async () => {
    setIsLoadingSecrets(true)
    setSecretsError(null)
    try {
      setSavedSecrets(await listVaultSecretsMetadata())
    } catch (err) {
      setSecretsError(err instanceof Error ? err.message : 'Gagal memuat daftar kunci Vault.')
    } finally {
      setIsLoadingSecrets(false)
    }
  }, [])

  const runHealthProbe = useCallback(async (): Promise<DashboardHealthSummary | null> => {
    if (!permissions.isSuper) return null
    setIsLoadingHealth(true)
    setHealthError(undefined)
    try {
      const probe = await invokeSystemHealthProbe('all')
      const operationalCount = probe.services.filter((s) => s.status === 'operational').length
      const downCount = probe.services.filter((s) => s.status === 'down').length
      const degradedCount = probe.services.length - operationalCount - downCount
      const next: DashboardHealthSummary = {
        operationalCount,
        totalServices: probe.services.length,
        degradedCount,
        downCount,
        avgLatencyMs: probe.telemetry_24h.avg_latency_ms,
        services: probe.services,
      }
      setHealthSummary(next)
      return next
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memeriksa status layanan inti.'
      setHealthError(msg)
      return null
    } finally {
      setIsLoadingHealth(false)
    }
  }, [permissions.isSuper])

  useEffect(() => {
    void loadVaultSecrets()
    if (permissions.isSuper) {
      void runHealthProbe()
    }
  }, [permissions.isSuper, runHealthProbe, loadVaultSecrets])

  const handleSaveKey = async (e: FormEvent) => {
    e.preventDefault()
    if (isSavingKey || !apiKeyInput.trim()) return
    setIsSavingKey(true)
    setFeedback(null)
    try {
      await saveGeminiVaultKey(apiKeyInput)
      setApiKeyInput('')
      setShowKey(false)
      void loadVaultSecrets()
      if (permissions.isSuper) void runHealthProbe()
      setFeedback({ type: 'success', message: `Kunci API "${GEMINI_VAULT_SECRET_NAME}" berhasil dienkripsi dan disimpan ke Supabase Vault.` })
    } catch (err) {
      setFeedback({ type: 'error', message: err instanceof Error ? err.message : 'Gagal menyimpan Kunci API ke Vault.' })
    } finally {
      setIsSavingKey(false)
    }
  }

  const handleTestConnection = async () => {
    if (isTestingConn) return
    setIsTestingConn(true)
    setFeedback(null)
    try {
      if (permissions.isSuper && !apiKeyInput.trim()) {
        const probeSummary = await runHealthProbe()
        if (!probeSummary) throw new Error('Probe admin-system-health gagal merespons.')
        const gemini = probeSummary.services.find((s) => s.id === 'google_gemini')
        const geminiStatus = gemini?.status === 'operational' ? 'Aktif' : 'Perlu Cek'
        setFeedback({
          type: gemini?.status === 'operational' ? 'success' : 'error',
          message: `Tes koneksi selesai: ${probeSummary.operationalCount}/${probeSummary.totalServices} layanan inti aktif · Google Gemini: ${geminiStatus}${gemini?.latencyMs ? ` (${gemini.latencyMs} ms)` : ''}.`,
        })
      } else {
        const res = await testGeminiVaultConnection(apiKeyInput)
        if (permissions.isSuper) void runHealthProbe()
        setFeedback({ type: 'success', message: `Koneksi ${res.modelName} berhasil dalam ${res.latencyMs.toLocaleString('id-ID')} ms.` })
      }
    } catch (err) {
      setFeedback({ type: 'error', message: err instanceof Error ? err.message : 'Tes koneksi layanan gagal.' })
    } finally {
      setIsTestingConn(false)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="text-base font-bold text-foreground">Kunci API Vault &amp; Runtime Sistem</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Simpan atau rotasi Kunci API Google Gemini terenkripsi di Supabase Vault serta uji
          konektivitas 3 layanan inti Sintesis.
        </p>
      </div>

      {feedback && (
        <Alert
          variant={feedback.type === 'success' ? 'success' : 'danger'}
          compact
          onClose={() => setFeedback(null)}
        >
          {feedback.message}
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card size="sm" aria-label="Pengelolaan Kunci API Vault">
          <form onSubmit={(e) => void handleSaveKey(e)} className="space-y-4">
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-brand-line/70 bg-brand-soft text-brand-foreground"
              >
                <KeyRound className="h-[18px] w-[18px]" />
              </span>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-foreground">Kunci API Google Gemini</h3>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Nama Kunci API: <code className="font-mono text-foreground">{GEMINI_VAULT_SECRET_NAME}</code> ·
                  Terenkripsi di Supabase Vault (nilai lama tidak pernah ditampilkan ulang).
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="gemini-vault-key-input"
                className="block text-xs font-semibold text-foreground"
              >
                Nilai Kunci API Baru (Google AI Studio)
              </label>
              <Input
                id="gemini-vault-key-input"
                type={showKey ? 'text' : 'password'}
                autoComplete="off"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder="AIzaSy… (kosongkan jika hanya ingin Tes Koneksi)"
                trailingIcon={
                  <button
                    type="button"
                    onClick={() => setShowKey((prev) => !prev)}
                    aria-label={showKey ? 'Sembunyikan kunci API' : 'Tampilkan kunci API'}
                    className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded text-muted-foreground hover:text-foreground"
                  >
                    {showKey ? <EyeOff className="h-3.5 w-3.5" aria-hidden="true" /> : <Eye className="h-3.5 w-3.5" aria-hidden="true" />}
                  </button>
                }
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="submit"
                variant="primary"
                size="sm"
                loading={isSavingKey}
                disabled={isSavingKey || isTestingConn || apiKeyInput.trim().length < 8}
                iconLeft={!isSavingKey ? <Save className="h-3.5 w-3.5" aria-hidden="true" /> : undefined}
              >
                Simpan ke Vault
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                loading={isTestingConn}
                disabled={isSavingKey || isTestingConn}
                onClick={() => void handleTestConnection()}
                iconLeft={!isTestingConn ? <PlugZap className="h-3.5 w-3.5" aria-hidden="true" /> : undefined}
              >
                Tes Koneksi
              </Button>
            </div>
          </form>
        </Card>

        <Card size="sm" aria-label="Info Runtime AI Read-Only">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-purple/25 bg-purple-soft text-purple"
              >
                <Cpu className="h-[18px] w-[18px]" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-foreground">Info Runtime AI (Read-Only)</h3>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Model &amp; prompt sistem dikelola <strong>code-first di Git</strong> agar hasil
                  audit kepatuhan tetap deterministik dan teruji.
                </p>
              </div>
            </div>
            <Badge size="sm" variant="neutral">
              Code-First
            </Badge>
          </div>

          <dl className="mt-4 divide-y divide-border/70 text-xs">
            <div className="flex items-center justify-between gap-3 py-2">
              <dt className="text-muted-foreground">Fitur AI Aktif</dt>
              <dd className="font-semibold text-foreground">Tulis Ulang Aman (AI)</dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-2">
              <dt className="text-muted-foreground">Model Inferensi</dt>
              <dd className="font-mono font-semibold text-foreground">{SINTESIS_RUNTIME_MODEL}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-2">
              <dt className="text-muted-foreground">Mode Penalaran &amp; Search</dt>
              <dd className="font-medium text-foreground">thinking_level: minimal · Search OFF</dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-2">
              <dt className="text-muted-foreground">Batas Harian Global</dt>
              <dd className="font-semibold text-foreground tabular-nums">
                {SINTESIS_DAILY_CAPS_LABEL}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-2">
              <dt className="text-muted-foreground">Sumber Prompt Sistem</dt>
              <dd className="font-mono text-muted-foreground">check-script-compliance/safeRewrite.ts</dd>
            </div>
          </dl>
        </Card>
      </div>

      <VaultSecretsListCard
        secrets={savedSecrets}
        isLoading={isLoadingSecrets}
        errorMessage={secretsError}
        onRefresh={() => void loadVaultSecrets()}
      />

      <CoreServicesStatusCard
        permissions={permissions}
        isLoading={isLoadingHealth}
        healthSummary={healthSummary}
        errorMessage={healthError}
      />
    </div>
  )
}
