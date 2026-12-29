// src/components/compliance/ComplianceScriptResults.tsx
// Findings, highlighted script preview (Merah/Kuning), and optional AI Safe Rewrite panel.

import { ArrowUpLeft, Check, CheckCircle2, Copy, Info, Sparkles, Wand2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import type {
  ComplianceQuotaDto,
  SafeRewriteResponse,
  ScriptComplianceResponse,
} from '@/lib/complianceApi'
import { Alert, Badge, Button, Card } from '@/components/ui'
import { CATEGORY_LABELS, SEVERITY_LABELS } from '@/utils/complianceDisclaimer'
import { buildHighlightSegments } from '@/utils/complianceHighlight'

interface ComplianceScriptResultsProps {
  scriptText: string
  result: ScriptComplianceResponse
  isStale: boolean
  isLoggedIn: boolean
  canRewriteLength: boolean
  isRewriting: boolean
  rewriteRes: SafeRewriteResponse | null
  rewriteQuota: ComplianceQuotaDto | null
  onSafeRewrite: () => void
  onBeforeLogin: () => void
  onApplyRewrite: (rewrittenText: string) => void
}

export function ComplianceScriptResults({
  scriptText,
  result,
  isStale,
  isLoggedIn,
  canRewriteLength,
  isRewriting,
  rewriteRes,
  rewriteQuota,
  onSafeRewrite,
  onBeforeLogin,
  onApplyRewrite,
}: ComplianceScriptResultsProps) {
  const [copied, setCopied] = useState(false)
  const [applied, setApplied] = useState(false)

  const highlightedSegments = useMemo(
    () => buildHighlightSegments(scriptText, result.findings),
    [result.findings, scriptText]
  )

  const handleCopyRewrite = async () => {
    if (!rewriteRes?.rewritten_text) return
    try {
      await navigator.clipboard.writeText(rewriteRes.rewritten_text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  const handleApplyRewrite = () => {
    if (!rewriteRes?.rewritten_text) return
    onApplyRewrite(rewriteRes.rewritten_text)
    setApplied(true)
    window.setTimeout(() => setApplied(false), 2000)
  }

  return (
    <div className="space-y-4 border-t border-border pt-4 lg:border-t-0 lg:pt-0">
      {isStale && (
        <Alert
          variant="info"
          compact
          icon={<Info className="h-4 w-4" aria-hidden="true" />}
        >
          Naskah diubah — klik <strong>Cek Ulang Skrip</strong> untuk hasil terbaru.
        </Alert>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {result.summary.total_findings === 0 ? (
          <Badge
            variant="success"
            icon={<CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            Aman, siap tayang!
          </Badge>
        ) : (
          <>
            <Badge variant="danger" className="tabular-nums">
              {result.summary.high_count} Risiko Tinggi (Merah)
            </Badge>
            <Badge variant="gold" className="tabular-nums">
              {result.summary.medium_count} Perlu Perhatian (Kuning)
            </Badge>
          </>
        )}
      </div>

      <div className="rounded-xl border border-border bg-muted/35 p-4 text-sm leading-relaxed whitespace-pre-wrap text-foreground">
        {highlightedSegments.map((seg, idx) =>
          seg.severity === 'high' ? (
            <mark
              key={`${idx}-high`}
              className="rounded bg-danger-soft px-1 py-0.5 font-semibold text-destructive underline decoration-destructive/60"
            >
              {seg.text}
            </mark>
          ) : seg.severity === 'medium' ? (
            <mark
              key={`${idx}-med`}
              className="rounded bg-gold-soft px-1 py-0.5 font-semibold text-gold underline decoration-gold/60"
            >
              {seg.text}
            </mark>
          ) : (
            <span key={`${idx}-plain`}>{seg.text}</span>
          )
        )}
      </div>

      {result.findings.length > 0 && (
        <div className="space-y-2.5">
          {result.findings.map((item) => (
            <Card key={item.rule_id} padding="sm" className="space-y-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant={item.severity === 'high' ? 'danger' : 'gold'} size="sm">
                  {SEVERITY_LABELS[item.severity]}
                </Badge>
                <Badge variant="neutral" size="sm">
                  {CATEGORY_LABELS[item.category]}
                </Badge>
                <span className="text-xs font-bold text-foreground">
                  &ldquo;{item.matched_snippet}&rdquo;
                </span>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">{item.reason_id}</p>
              <div className="rounded-lg border border-brand-line bg-brand-soft/60 px-3 py-2 text-xs text-foreground">
                <strong className="font-bold text-brand-foreground">Saran kalimat aman:</strong>{' '}
                {item.safe_alternative_id}
              </div>
              <p className="text-[11px] text-muted-foreground">Rujukan: {item.regulation_ref}</p>
            </Card>
          ))}
        </div>
      )}

      <div className="space-y-3 rounded-xl border border-brand-line bg-brand-soft/40 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Wand2 className="h-4 w-4 text-primary" aria-hidden="true" />
            <span className="text-xs font-bold text-foreground">Tulis Ulang Aman (AI)</span>
          </div>
          <Badge variant="brand" size="sm" className="tabular-nums">
            {rewriteQuota
              ? `Sisa ${rewriteQuota.remaining}/${rewriteQuota.limit_value} bulan ini`
              : 'Gratis 3x/bulan'}
          </Badge>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Ingin naskahmu langsung dirapikan biar tetap menarik tapi lebih aman tayang? Hasilnya
          otomatis dicek ulang setelah ditulis.
        </p>
        {isLoggedIn ? (
          <Button
            variant="outline"
            size="sm"
            loading={isRewriting}
            disabled={isRewriting || !canRewriteLength}
            iconLeft={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
            onClick={onSafeRewrite}
          >
            Tulis Ulang Aman (AI)
          </Button>
        ) : (
          <Button
            variant="outline"
            size="sm"
            to="/login"
            state={{ from: '/#alat-gratis' }}
            onClick={onBeforeLogin}
          >
            Masuk Gratis untuk Tulis Ulang AI
          </Button>
        )}

        {rewriteRes && (
          <div className="space-y-2.5 rounded-xl border border-border bg-card p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-foreground">Draf Naskah Lebih Aman</span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleCopyRewrite()}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-border px-2.5 py-1 text-[11px] font-semibold text-foreground transition-colors hover:bg-muted"
                >
                  {copied ? <Check className="h-3 w-3 text-primary" /> : <Copy className="h-3 w-3" />}
                  <span>{copied ? 'Tersalin' : 'Salin Hasil'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleApplyRewrite}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-brand-line bg-brand-soft px-2.5 py-1 text-[11px] font-semibold text-brand-foreground transition-colors hover:bg-brand-line/60"
                >
                  {applied ? (
                    <Check className="h-3 w-3 text-primary" />
                  ) : (
                    <ArrowUpLeft className="h-3 w-3" />
                  )}
                  <span>{applied ? 'Sudah Dipakai' : 'Pakai di Kotak Skrip'}</span>
                </button>
              </div>
            </div>
            <p className="text-xs leading-relaxed whitespace-pre-wrap text-foreground">
              {rewriteRes.rewritten_text}
            </p>
            <p className="text-[11px] text-muted-foreground tabular-nums">
              {rewriteRes.remaining_summary.total_findings === 0
                ? 'Cek ulang otomatis: Aman, siap tayang!'
                : `Cek ulang otomatis: ${rewriteRes.remaining_summary.total_findings} hal masih perlu diperhatikan.`}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
