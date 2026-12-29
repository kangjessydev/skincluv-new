// src/components/compliance/ComplianceInciResults.tsx
// Results display for skincare ingredient conflicts, banned substances, and PerBPOM 25/2025 limits.

import { AlertTriangle, CheckCircle2, Info } from 'lucide-react'
import type { InciComplianceResponse } from '@/lib/complianceApi'
import { Alert, Badge, Card } from '@/components/ui'
import { CATEGORY_LABELS, SEVERITY_LABELS } from '@/utils/complianceDisclaimer'

interface ComplianceInciResultsProps {
  result: InciComplianceResponse
  isStale?: boolean
}

export function ComplianceInciResults({ result, isStale = false }: ComplianceInciResultsProps) {
  const hasIssues =
    result.conflicts.length > 0 ||
    result.restricted_substances.length > 0 ||
    result.regulatory_findings.length > 0

  return (
    <div className="space-y-3 border-t border-border pt-4 lg:border-t-0 lg:pt-0">
      {isStale && (
        <Alert
          variant="info"
          compact
          icon={<Info className="h-4 w-4" aria-hidden="true" />}
        >
          Daftar bahan diubah — klik <strong>Cek Ulang Bahan</strong> untuk hasil terbaru.
        </Alert>
      )}

      {result.cache_hit && result.cached_product && (
        <Alert
          variant="success"
          compact
          icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
          title="Data Produk Ditemukan"
        >
          <strong>{result.cached_product.product_name}</strong>
          {result.cached_product.brand ? ` • ${result.cached_product.brand}` : ''} (
          {result.parsed_ingredients.length} bahan diperiksa).
        </Alert>
      )}

      {result.requires_ocr_fallback && (
        <Alert variant="warning" compact title="Produk Belum Ada di Daftar">
          Produk belum ada di daftar — tempel daftar bahan dari kemasan di kolom sebelah ya untuk
          langsung cek bentrok dan batas aman BPOM.
        </Alert>
      )}

      {!hasIssues && result.parsed_ingredients.length > 0 && (
        <Badge variant="success" icon={<CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}>
          Aman! Tidak ada bentrok bahan atau larangan BPOM ({result.parsed_ingredients.length}{' '}
          bahan dicek)
        </Badge>
      )}

      {result.restricted_substances.map((item) => (
        <Card key={item.canonical_name} padding="sm" className="space-y-1.5 border-destructive/30">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="danger" size="sm">
              {item.is_banned_substance ? 'Zat Dilarang' : 'Pengawasan Khusus'}
            </Badge>
            <span className="text-xs font-bold text-foreground">{item.canonical_name}</span>
          </div>
          {item.description && (
            <p className="text-xs leading-relaxed text-muted-foreground">{item.description}</p>
          )}
        </Card>
      ))}

      {result.conflicts.map((conflict) => (
        <Card key={conflict.pair} padding="sm" className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge
              variant={conflict.severity === 'fatal' ? 'danger' : 'gold'}
              size="sm"
              icon={<AlertTriangle className="h-3 w-3" aria-hidden="true" />}
            >
              Bentrok: {conflict.pair}
            </Badge>
            <span className="text-xs font-bold text-foreground">{conflict.risk_title}</span>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">{conflict.risk_description}</p>
          {conflict.clinical_action && (
            <p className="text-xs font-semibold text-brand-foreground">{conflict.clinical_action}</p>
          )}
        </Card>
      ))}

      {result.regulatory_findings.map((finding) => (
        <Card key={finding.rule_id} padding="sm" className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant={finding.severity === 'high' ? 'danger' : 'gold'} size="sm">
              {SEVERITY_LABELS[finding.severity]}
            </Badge>
            <Badge variant="neutral" size="sm">
              {CATEGORY_LABELS[finding.category]}
            </Badge>
            <span className="text-xs font-bold text-foreground">
              &ldquo;{finding.matched_snippet}&rdquo;
            </span>
          </div>
          <p className="text-xs text-muted-foreground">{finding.reason_id}</p>
          <p className="text-xs font-semibold text-brand-foreground">
            {finding.safe_alternative_id}
          </p>
        </Card>
      ))}
    </div>
  )
}
