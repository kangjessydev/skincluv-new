// src/components/widget/InChatConflictMatrixCard.tsx
// Deterministic DB-backed ingredient conflict matrix visual card (Invariant 6 & 19).

import { ShieldAlert } from 'lucide-react'
import { Badge, Card } from '@/components/ui'
import type { ConflictMatrixPair, ConflictMatrixPayload } from './artifactTypes'

interface InChatConflictMatrixCardProps {
  payload: ConflictMatrixPayload
  isDbVerified?: boolean
}

const SEVERITY_META: Record<
  ConflictMatrixPair['severity'],
  { variant: 'destructive' | 'gold' | 'info'; label: string }
> = {
  hindari: { variant: 'destructive', label: 'Hindari Digabung' },
  pisahkan: { variant: 'gold', label: 'Pisahkan Waktu' },
  hati: { variant: 'info', label: 'Perlu Hati-Hati' },
}

export default function InChatConflictMatrixCard({
  payload,
  isDbVerified = true,
}: InChatConflictMatrixCardProps) {
  return (
    <Card size="sm" role="region" aria-label="Cek Kecocokan & Bentrok Bahan" className="space-y-3 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-danger-soft text-destructive"
            aria-hidden="true"
          >
            <ShieldAlert className="h-4 w-4" />
          </span>
          <h4 className="text-sm font-bold text-foreground">Cek Kecocokan &amp; Bentrok Bahan</h4>
        </div>
        <Badge variant={isDbVerified ? 'brand' : 'gold'} size="sm">
          Panduan Keamanan Bahan
        </Badge>
      </div>
      {!isDbVerified && (
        <p className="text-[11px] text-muted-foreground">
          Menampilkan panduan dasar — beberapa detail sedang dimuat.
        </p>
      )}

      <div className="flex flex-col gap-2">
        {payload.pairs.map((pair, idx) => {
          const meta = SEVERITY_META[pair.severity] ?? SEVERITY_META.hati
          return (
            <div
              key={`${pair.ingredient_a}-${pair.ingredient_b}-${idx}`}
              className="space-y-1.5 rounded-xl border border-border bg-muted/35 p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-foreground">
                  {pair.ingredient_a} + {pair.ingredient_b}
                </span>
                <Badge variant={meta.variant} size="sm">
                  {meta.label}
                </Badge>
              </div>
              <p className="text-xs font-semibold text-foreground/90">{pair.risk_title}</p>
              <p className="text-xs leading-relaxed text-muted-foreground">{pair.clinical_action}</p>
              {pair.bpom_warning && (
                <p className="rounded-lg border border-gold-line bg-gold-soft px-2.5 py-1.5 text-[11px] font-medium text-gold">
                  Catatan BPOM: {pair.bpom_warning}
                </p>
              )}
            </div>
          )
        })}
      </div>

      <p className="border-t border-border/70 pt-2 text-[11px] leading-relaxed text-muted-foreground">
        {payload.source_label || 'Panduan edukasi kombinasi bahan kosmetik'} — konsultasikan ke
        dokter spesialis kulit bila timbul iritasi.
      </p>
    </Card>
  )
}
