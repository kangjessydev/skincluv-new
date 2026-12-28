import { useCallback, useEffect, useMemo, useState } from 'react'
import { Eye, EyeOff, RefreshCw, Search, ShieldCheck, X } from 'lucide-react'
import {
  Alert,
  Badge,
  Button,
  Card,
  DataTable,
  Input,
  Select,
  type DataTableColumn,
} from '@/components/ui'
import { cn } from '@/lib/utils'
import {
  COMPLIANCE_CATEGORY_LABELS,
  fetchComplianceRules,
  toggleComplianceRuleActive,
  type ComplianceRuleRow,
} from './complianceRulesService'
import { ComplianceSimulatorCard } from './ComplianceSimulatorCard'

export function AdminComplianceRulesPanel() {
  const [rules, setRules] = useState<ComplianceRuleRow[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [togglingId, setTogglingId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  const loadRules = useCallback(async () => {
    setIsLoading(true)
    try {
      const rows = await fetchComplianceRules()
      setRules(rows)
    } catch (err) {
      setFeedback({ type: 'error', message: err instanceof Error ? err.message : 'Gagal memuat aturan.' })
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadRules()
  }, [loadRules])

  const handleToggle = useCallback(
    async (rule: ComplianceRuleRow) => {
      if (togglingId) return
      const nextActive = !rule.is_active
      setTogglingId(rule.id)
      setFeedback(null)
      try {
        await toggleComplianceRuleActive(rule.id, nextActive)
        setRules((prev) =>
          prev.map((r) => (r.id === rule.id ? { ...r, is_active: nextActive } : r))
        )
        setFeedback({
          type: 'success',
          message: `Aturan "${rule.pattern}" ${nextActive ? 'diaktifkan' : 'dinonaktifkan'}.`,
        })
      } catch (err) {
        setFeedback({ type: 'error', message: err instanceof Error ? err.message : 'Gagal mengubah status.' })
      } finally {
        setTogglingId(null)
      }
    },
    [togglingId]
  )

  const filteredRules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return rules.filter((r) => {
      if (categoryFilter !== 'all' && r.category !== categoryFilter) return false
      if (statusFilter === 'active' && !r.is_active) return false
      if (statusFilter === 'inactive' && r.is_active) return false
      if (!q) return true
      return (
        r.pattern.toLowerCase().includes(q) ||
        r.reason_id.toLowerCase().includes(q) ||
        r.regulation_ref.toLowerCase().includes(q) ||
        r.safe_alternative_id.toLowerCase().includes(q)
      )
    })
  }, [rules, searchQuery, categoryFilter, statusFilter])

  const activeCount = useMemo(() => rules.filter((r) => r.is_active).length, [rules])

  const columns = useMemo<readonly DataTableColumn<ComplianceRuleRow>[]>(
    () => [
      {
        key: 'pattern',
        header: 'Pola & Kategori',
        className: 'max-w-[230px]',
        render: (r) => (
          <div className={cn('space-y-1', !r.is_active && 'opacity-60')}>
            <code className="block break-words rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] font-semibold text-foreground">
              {r.pattern}
            </code>
            <div className="flex flex-wrap gap-1">
              <Badge size="sm" variant="neutral">
                {COMPLIANCE_CATEGORY_LABELS[r.category] ?? r.category}
              </Badge>
              <Badge size="sm" variant={r.severity === 'high' ? 'rose' : 'gold'}>
                {r.severity === 'high' ? 'Tinggi' : 'Sedang'}
              </Badge>
              <Badge size="sm" variant="neutral">{r.match_type}</Badge>
            </div>
          </div>
        ),
      },
      {
        key: 'reason',
        header: 'Alasan & Alternatif Aman',
        render: (r) => (
          <div className={cn('space-y-1 text-xs', !r.is_active && 'opacity-60')}>
            <div className="font-semibold text-foreground">{r.regulation_ref}</div>
            <p className="text-muted-foreground">{r.reason_id}</p>
            <p className="text-brand-foreground">Saran: {r.safe_alternative_id}</p>
          </div>
        ),
      },
      {
        key: 'status',
        header: 'Status',
        align: 'center',
        render: (r) => (
          <Badge size="sm" variant={r.is_active ? 'teal' : 'neutral'}>
            {r.is_active ? 'Aktif' : 'Nonaktif'}
          </Badge>
        ),
      },
      {
        key: 'action',
        header: 'Aksi',
        align: 'right',
        className: 'whitespace-nowrap',
        render: (r) => {
          const busy = togglingId === r.id
          return (
            <Button
              variant="outline"
              size="sm"
              disabled={busy || Boolean(togglingId)}
              loading={busy}
              onClick={() => void handleToggle(r)}
              iconLeft={!busy ? (r.is_active ? <EyeOff className="h-3.5 w-3.5" aria-hidden="true" /> : <Eye className="h-3.5 w-3.5" aria-hidden="true" />) : undefined}
            >
              {r.is_active ? 'Matikan' : 'Aktifkan'}
            </Button>
          )
        },
      },
    ],
    [togglingId, handleToggle]
  )

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
            <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>Aturan Kepatuhan ({activeCount}/{rules.length} aktif)</span>
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Mode baca &amp; toggle aktif saja. Perubahan pola regex dikelola melalui migrasi/seed SQL agar bebas typo.
          </p>
        </div>
        <Button variant="outline" size="sm" loading={isLoading} onClick={() => void loadRules()} iconLeft={!isLoading ? <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> : undefined}>
          Segarkan
        </Button>
      </div>

      {feedback && (
        <Alert variant={feedback.type === 'success' ? 'success' : 'danger'} compact onClose={() => setFeedback(null)}>
          {feedback.message}
        </Alert>
      )}

      <ComplianceSimulatorCard />

      <Card size="sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="min-w-0 flex-1">
            <Input
              type="text"
              aria-label="Cari pola, regulasi, atau alasan kepatuhan"
              placeholder="Cari pola, regulasi, alasan, atau saran aman…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              leadingIcon={<Search className="h-4 w-4" />}
              trailingIcon={
                searchQuery ? (
                  <button
                    type="button"
                    aria-label="Bersihkan pencarian aturan"
                    onClick={() => setSearchQuery('')}
                    className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : undefined
              }
            />
          </div>
          <Select aria-label="Filter kategori kepatuhan" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="md:w-48">
            <option value="all">Semua Kategori</option>
            {Object.entries(COMPLIANCE_CATEGORY_LABELS).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </Select>
          <Select aria-label="Filter status aturan" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="md:w-40">
            <option value="all">Semua Status</option>
            <option value="active">Aktif Saja</option>
            <option value="inactive">Nonaktif Saja</option>
          </Select>
        </div>
      </Card>

      <Card size="none" className="overflow-hidden">
        <div className="p-4">
          <DataTable
            caption="Daftar Aturan Kepatuhan BPOM dan TikTok AHR"
            columns={columns}
            data={filteredRules}
            rowKey={(r) => r.id}
            loading={isLoading}
            emptyState="Tidak ada aturan kepatuhan yang cocok dengan filter."
          />
        </div>
      </Card>
    </div>
  )
}
