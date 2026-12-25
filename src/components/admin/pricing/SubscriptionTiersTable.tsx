import { AlertTriangle, CreditCard, Tag } from 'lucide-react'
import { Alert, Badge, Button, Card } from '@/components/ui'
import { evaluateTierPromoStatus } from '@/hooks/useSubscriptionTiers'
import { InlineCommitInput } from './InlineCommitInput'
import { computeTierDiscount, isFreeTier, type AdminTier } from './types'

interface SubscriptionTiersTableProps {
  tiers: AdminTier[]
  onCommitTierUpdate: (tier: AdminTier, updates: Partial<AdminTier>) => Promise<boolean>
  onOpenBulletsModal: (tier: AdminTier) => void
}

function toWibDateInputValue(iso?: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (!Number.isFinite(d.getTime())) return ''
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d)
}

export function SubscriptionTiersTable({
  tiers,
  onCommitTierUpdate,
  onOpenBulletsModal,
}: SubscriptionTiersTableProps) {
  const expiredPromoTiers = tiers.filter(
    (t) => t.is_active && evaluateTierPromoStatus(t).status === 'expired'
  )

  return (
    <Card size="none" className="overflow-hidden" aria-label="Daftar Paket Akses dan Promo">
      <div className="flex items-start gap-3 border-b border-border p-5">
        <span
          aria-hidden="true"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-brand-line/70 bg-brand-soft text-brand-foreground"
        >
          <CreditCard className="h-[18px] w-[18px]" />
        </span>
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-foreground sm:text-base">
            Daftar Paket Akses &amp; Pengaturan Promo
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Kolom <strong className="text-foreground">Harga Tagih</strong> adalah nominal aktual
            yang ditagihkan Tripay. Sesuai aturan transparansi harga,
            harga coret wajib memiliki <strong className="text-foreground">Tanggal Berakhir</strong>{' '}
            eksplisit (kosongkan kedua kolom jika harga normal).
          </p>
        </div>
      </div>

      {expiredPromoTiers.length > 0 && (
        <div className="border-b border-border px-5 py-3">
          <Alert
            variant="warning"
            compact
            icon={<AlertTriangle className="h-4 w-4" aria-hidden="true" />}
            title="Promo Kedaluwarsa — Segera Sinkronkan Harga Tagih"
          >
            Promo untuk{' '}
            <strong>{expiredPromoTiers.map((t) => t.name).join(', ')}</strong> telah melewati{' '}
            <code>promo_ends_at</code>. UI publik sudah menyembunyikan harga coret/badge Early Bird,
            namun <strong>Harga Tagih</strong> di Tripay tetap memakai kolom{' '}
            <code>price_idr</code> aktual. Perbarui <code>price_idr</code> ke harga normal dan
            hapus harga coret segera.
          </Alert>
        </div>
      )}

      <div className="w-full overflow-x-auto">
        <table className="w-full border-collapse">
          <thead className="bg-muted/55">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-muted-foreground whitespace-nowrap">
                Nama Paket
              </th>
              <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-muted-foreground whitespace-nowrap">
                Slug
              </th>
              <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-muted-foreground whitespace-nowrap">
                Harga Tagih (Tripay)
              </th>
              <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-muted-foreground whitespace-nowrap">
                Harga Normal Coret
              </th>
              <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-muted-foreground whitespace-nowrap">
                Berakhir Promo (WIB)
              </th>
              <th className="px-4 py-3 text-center text-xs font-bold uppercase tracking-wider text-muted-foreground whitespace-nowrap">
                Status Promo
              </th>
              <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-muted-foreground whitespace-nowrap">
                Badge Promosi
              </th>
              <th className="px-4 py-3 text-center text-xs font-bold uppercase tracking-wider text-muted-foreground whitespace-nowrap">
                Popular
              </th>
              <th className="px-4 py-3 text-center text-xs font-bold uppercase tracking-wider text-muted-foreground whitespace-nowrap">
                Fitur Bullets
              </th>
              <th className="px-4 py-3 text-center text-xs font-bold uppercase tracking-wider text-muted-foreground whitespace-nowrap">
                Status
              </th>
            </tr>
          </thead>
          <tbody>
            {tiers.length === 0 ? (
              <tr className="border-t border-border">
                <td colSpan={10} className="px-4 py-8 text-center text-sm text-muted-foreground">
                  Belum ada data Paket Akses ditemukan.
                </td>
              </tr>
            ) : (
              tiers.map((t) => {
                const freeTier = isFreeTier(t.slug)
                const promoEval = evaluateTierPromoStatus(t)
                const { hasDiscount, discountPct } = computeTierDiscount(
                  t.price_idr,
                  t.original_price_idr
                )

                return (
                  <tr key={t.id} className="border-t border-border">
                    <td className="px-4 py-3">
                      <InlineCommitInput
                        value={t.name}
                        ariaLabel={`Nama paket ${t.slug}`}
                        className="w-36 font-semibold"
                        onCommit={async (raw) => {
                          const val = raw.trim()
                          if (val === t.name) return true
                          return onCommitTierUpdate(t, { name: val })
                        }}
                      />
                    </td>

                    <td className="px-4 py-3">
                      <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] font-semibold text-foreground">
                        {t.slug}
                      </code>
                    </td>

                    <td className="px-4 py-3">
                      <div className="inline-flex items-center gap-1.5">
                        <span className="text-xs font-medium text-muted-foreground">Rp</span>
                        <InlineCommitInput
                          type="number"
                          min={freeTier ? 0 : 1}
                          step={1000}
                          disabled={freeTier}
                          value={t.price_idr}
                          ariaLabel={`Harga tagih ${t.name}`}
                          className="w-28 font-bold"
                          onCommit={async (raw) => {
                            const val = Number.parseInt(raw, 10)
                            if (Number.isNaN(val)) return false
                            return onCommitTierUpdate(t, { price_idr: val })
                          }}
                        />
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <div className="inline-flex items-center gap-1.5">
                        <span className="text-xs font-medium text-muted-foreground">Rp</span>
                        <InlineCommitInput
                          type="number"
                          min={0}
                          step={1000}
                          value={t.original_price_idr ?? 0}
                          ariaLabel={`Harga normal coret ${t.name}`}
                          className="w-28 text-muted-foreground"
                          onCommit={async (raw) => {
                            if (raw.trim() === '' || raw.trim() === '0') {
                              return onCommitTierUpdate(t, {
                                original_price_idr: null,
                                promo_ends_at: null,
                              })
                            }
                            const val = Number.parseInt(raw, 10)
                            if (Number.isNaN(val)) return false
                            return onCommitTierUpdate(t, { original_price_idr: val })
                          }}
                        />
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <InlineCommitInput
                        type="date"
                        value={toWibDateInputValue(t.promo_ends_at)}
                        ariaLabel={`Tanggal berakhir promo ${t.name}`}
                        className="w-36"
                        disabled={freeTier}
                        onCommit={async (raw) => {
                          const trimmed = raw.trim()
                          if (!trimmed) {
                            return onCommitTierUpdate(t, { promo_ends_at: null })
                          }
                          return onCommitTierUpdate(t, {
                            promo_ends_at: `${trimmed}T23:59:59+07:00`,
                          })
                        }}
                      />
                    </td>

                    <td className="px-4 py-3 text-center tabular-nums whitespace-nowrap">
                      {promoEval.status === 'expired' ? (
                        <Badge variant="gold" size="sm" icon={<AlertTriangle className="h-3 w-3" aria-hidden="true" />}>
                          Kedaluwarsa
                        </Badge>
                      ) : promoEval.status === 'active' && hasDiscount ? (
                        <Badge variant="rose" size="sm">
                          -{discountPct}%
                        </Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">Normal</span>
                      )}
                    </td>

                    <td className="px-4 py-3">
                      <InlineCommitInput
                        value={t.promo_badge || ''}
                        placeholder="Contoh: Early Bird Beta"
                        ariaLabel={`Badge promosi ${t.name}`}
                        className="w-36"
                        onCommit={async (raw) => {
                          const val = raw.trim()
                          return onCommitTierUpdate(t, { promo_badge: val || null })
                        }}
                      />
                    </td>

                    <td className="px-4 py-3 text-center">
                      <input
                        type="checkbox"
                        checked={Boolean(t.is_popular)}
                        onChange={(e) =>
                          void onCommitTierUpdate(t, { is_popular: e.target.checked })
                        }
                        className="h-4 w-4 cursor-pointer accent-primary"
                        aria-label={`Tandai ${t.name} sebagai paket populer`}
                        title="Tandai sebagai Rekomendasi Utama"
                      />
                    </td>

                    <td className="px-4 py-3 text-center whitespace-nowrap">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onOpenBulletsModal(t)}
                        iconLeft={<Tag className="h-3 w-3" aria-hidden="true" />}
                      >
                        {t.features_list?.length || 0} Poin
                      </Button>
                    </td>

                    <td className="px-4 py-3 text-center whitespace-nowrap">
                      <label
                        className="inline-flex cursor-pointer items-center gap-1.5"
                        title={
                          freeTier
                            ? 'Paket Free wajib selalu aktif (constraint sistem)'
                            : `Ubah status aktif ${t.name}`
                        }
                      >
                        <input
                          type="checkbox"
                          checked={t.is_active}
                          disabled={freeTier}
                          onChange={(e) =>
                            void onCommitTierUpdate(t, { is_active: e.target.checked })
                          }
                          className="h-4 w-4 cursor-pointer accent-primary disabled:cursor-not-allowed"
                          aria-label={`Status aktif ${t.name}`}
                        />
                        <Badge size="sm" variant={t.is_active ? 'teal' : 'neutral'}>
                          {t.is_active ? 'Aktif' : 'Nonaktif'}
                        </Badge>
                      </label>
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
