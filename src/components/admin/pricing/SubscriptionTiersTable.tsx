import { CreditCard, Tag } from 'lucide-react'
import { Badge, Button, Card } from '@/components/ui'
import { InlineCommitInput } from './InlineCommitInput'
import { computeTierDiscount, isFreeTier, type AdminTier } from './types'

interface SubscriptionTiersTableProps {
  tiers: AdminTier[]
  onCommitTierUpdate: (tier: AdminTier, updates: Partial<AdminTier>) => Promise<boolean>
  onOpenBulletsModal: (tier: AdminTier) => void
}

export function SubscriptionTiersTable({
  tiers,
  onCommitTierUpdate,
  onOpenBulletsModal,
}: SubscriptionTiersTableProps) {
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
            yang ditagihkan Tripay. Kolom{' '}
            <strong className="text-foreground">Harga Normal Coret</strong> hanya dipakai untuk
            menampilkan persentase hemat di halaman harga. Tekan Enter atau keluar kolom untuk
            menyimpan.
          </p>
        </div>
      </div>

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
              <th className="px-4 py-3 text-center text-xs font-bold uppercase tracking-wider text-muted-foreground whitespace-nowrap">
                Diskon UI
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
                <td colSpan={9} className="px-4 py-8 text-center text-sm text-muted-foreground">
                  Belum ada data Paket Akses ditemukan.
                </td>
              </tr>
            ) : (
              tiers.map((t) => {
                const freeTier = isFreeTier(t.slug)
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
                            if (raw.trim() === '') {
                              return onCommitTierUpdate(t, { original_price_idr: null })
                            }
                            const val = Number.parseInt(raw, 10)
                            if (Number.isNaN(val)) return false
                            return onCommitTierUpdate(t, { original_price_idr: val })
                          }}
                        />
                      </div>
                    </td>

                    <td className="px-4 py-3 text-center tabular-nums">
                      {hasDiscount ? (
                        <Badge variant="rose" size="sm">
                          -{discountPct}%
                        </Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">-</span>
                      )}
                    </td>

                    <td className="px-4 py-3">
                      <InlineCommitInput
                        value={t.promo_badge || ''}
                        placeholder="Contoh: Paling Hemat"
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
