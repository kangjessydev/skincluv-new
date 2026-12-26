import { useState } from 'react'
import { Coins, Eye, EyeOff } from 'lucide-react'
import { Badge, Button, Card } from '@/components/ui'
import { isFrozenFeature } from '@/components/admin/models/types'
import { InlineCommitInput } from './InlineCommitInput'
import { isLockedInvariantFeature, type AdminFeature } from './types'

interface FeatureCreditsTableProps {
  features: AdminFeature[]
  onCommitCreditCost: (feature: AdminFeature, newCost: number) => Promise<boolean>
}

export function FeatureCreditsTable({
  features,
  onCommitCreditCost,
}: FeatureCreditsTableProps) {
  const [showFrozen, setShowFrozen] = useState(false)
  const activeFeatures = features.filter((f) => !isFrozenFeature(f.slug))
  const frozenFeatures = features.filter((f) => isFrozenFeature(f.slug))
  const displayedFeatures = showFrozen ? features : activeFeatures
  return (
    <Card size="none" className="overflow-hidden" aria-label="Biaya AI Credits fitur">
      <div className="flex flex-col gap-3 border-b border-border p-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gold-line bg-gold-soft text-gold"
          >
            <Coins className="h-[18px] w-[18px]" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-foreground sm:text-base">
              Biaya AI Credits Fitur (Pay-per-Use)
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Tarif <strong className="text-foreground">AI Credits</strong> yang dipotong saat
              pengguna Free (atau subscriber saat kuota universal habis) memanggil fitur AI. Fitur
              berbayar wajib bernilai minimal 1 AI Credit (menjaga batas anti-bypass billing).
            </p>
          </div>
        </div>
        {frozenFeatures.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            aria-pressed={showFrozen}
            onClick={() => setShowFrozen((prev) => !prev)}
            className="w-fit shrink-0"
            iconLeft={
              showFrozen ? (
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              )
            }
          >
            {showFrozen
              ? 'Sembunyikan Fitur Dibekukan'
              : `Arsip Dibekukan (${frozenFeatures.length})`}
          </Button>
        )}
      </div>

      <div className="w-full overflow-x-auto">
        <table className="w-full border-collapse">
          <thead className="bg-muted/55">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-muted-foreground whitespace-nowrap">
                Nama Fitur
              </th>
              <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-muted-foreground whitespace-nowrap">
                Identifier (Slug)
              </th>
              <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-muted-foreground whitespace-nowrap">
                Biaya Penggunaan
              </th>
              <th className="px-4 py-3 text-center text-xs font-bold uppercase tracking-wider text-muted-foreground whitespace-nowrap">
                Status Fitur
              </th>
            </tr>
          </thead>
          <tbody>
            {displayedFeatures.length === 0 ? (
              <tr className="border-t border-border">
                <td colSpan={4} className="px-4 py-8 text-center text-sm text-muted-foreground">
                  Belum ada fitur AI aktif terdaftar.
                </td>
              </tr>
            ) : (
              displayedFeatures.map((f) => {
                const locked = isLockedInvariantFeature(f.slug)
                return (
                  <tr key={f.id} className="border-t border-border">
                    <td className="px-4 py-3 text-sm font-semibold text-foreground">{f.name}</td>

                    <td className="px-4 py-3">
                      <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] font-semibold text-foreground">
                        {f.slug}
                      </code>
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <InlineCommitInput
                          type="number"
                          min={locked ? 0 : 1}
                          max={100}
                          disabled={locked}
                          value={f.credit_cost}
                          ariaLabel={`Biaya AI Credits untuk ${f.name}`}
                          className="w-20 font-bold"
                          onCommit={async (raw) => {
                            const val = Number.parseInt(raw, 10)
                            if (Number.isNaN(val)) return false
                            return onCommitCreditCost(f, val)
                          }}
                        />

                        {f.slug === 'face_validation' ? (
                          <Badge variant="teal" size="sm">
                            0 AI Credits (Validasi Wajah Gratis)
                          </Badge>
                        ) : f.slug === 'universal_ai' ? (
                          <Badge variant="gold" size="sm">
                            Jangkar Kuota Paket (Terkunci)
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            AI Credits / panggil
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-3 text-center">
                      <Badge size="sm" variant={f.is_active ? 'teal' : 'rose'}>
                        {f.is_active ? 'Aktif' : 'Nonaktif'}
                      </Badge>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </Card>
  )
}
