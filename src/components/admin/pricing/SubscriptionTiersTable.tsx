import { CreditCard, Tag } from 'lucide-react'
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
    <section className="cluv-card admin-pricing-card" aria-label="Daftar Paket Akses dan Promo">
      <div className="admin-pricing-card-header">
        <div className="cluv-card-icon-wrap is-teal" aria-hidden="true">
          <CreditCard size={18} />
        </div>
        <div>
          <h2 className="admin-pricing-card-title">
            Daftar Paket Akses &amp; Pengaturan Promo
          </h2>
          <p className="admin-pricing-card-desc">
            Kolom <strong>Harga Tagih</strong> adalah nominal riil yang ditagihkan Tripay (Invarian
            18). Kolom <strong>Harga Normal Coret</strong> digunakan untuk menghitung persentase
            hemat visual di antarmuka pengguna. Tekan Enter atau keluar kolom (blur) untuk menyimpan.
          </p>
        </div>
      </div>

      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Nama Paket</th>
              <th>Slug</th>
              <th>Harga Tagih (Tripay)</th>
              <th>Harga Normal Coret</th>
              <th className="admin-pricing-cell-center">Diskon UI</th>
              <th>Badge Promosi</th>
              <th className="admin-pricing-cell-center">Popular</th>
              <th className="admin-pricing-cell-center">Fitur Bullets</th>
              <th className="admin-pricing-cell-center">Status</th>
            </tr>
          </thead>
          <tbody>
            {tiers.length === 0 ? (
              <tr>
                <td colSpan={9} className="admin-empty-cell">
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
                  <tr key={t.id}>
                    <td>
                      <InlineCommitInput
                        value={t.name}
                        ariaLabel={`Nama paket ${t.slug}`}
                        className="is-w-name"
                        onCommit={async (raw) => {
                          const val = raw.trim()
                          if (val === t.name) return true
                          return onCommitTierUpdate(t, { name: val })
                        }}
                      />
                    </td>

                    <td>
                      <code className="admin-pricing-code">{t.slug}</code>
                    </td>

                    <td>
                      <div className="admin-pricing-curr-wrap">
                        <span className="admin-pricing-curr">Rp</span>
                        <InlineCommitInput
                          type="number"
                          min={freeTier ? 0 : 1}
                          step={1000}
                          disabled={freeTier}
                          value={t.price_idr}
                          ariaLabel={`Harga tagih ${t.name}`}
                          className={`is-number is-w-price ${freeTier ? 'is-locked' : ''}`}
                          onCommit={async (raw) => {
                            const val = Number.parseInt(raw, 10)
                            if (Number.isNaN(val)) return false
                            return onCommitTierUpdate(t, { price_idr: val })
                          }}
                        />
                      </div>
                    </td>

                    <td>
                      <div className="admin-pricing-curr-wrap">
                        <span className="admin-pricing-curr">Rp</span>
                        <InlineCommitInput
                          type="number"
                          min={0}
                          step={1000}
                          value={t.original_price_idr ?? 0}
                          ariaLabel={`Harga normal coret ${t.name}`}
                          className="is-number is-w-price is-muted-value"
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

                    <td className="admin-pricing-cell-center cluv-tabular-nums">
                      {hasDiscount ? (
                        <span className="cluv-badge is-rose is-sm">-{discountPct}%</span>
                      ) : (
                        <span className="admin-pricing-empty-dash">-</span>
                      )}
                    </td>

                    <td>
                      <InlineCommitInput
                        value={t.promo_badge || ''}
                        placeholder="Contoh: Paling Hemat"
                        ariaLabel={`Badge promosi ${t.name}`}
                        className="is-w-promo"
                        onCommit={async (raw) => {
                          const val = raw.trim()
                          return onCommitTierUpdate(t, { promo_badge: val || null })
                        }}
                      />
                    </td>

                    <td className="admin-pricing-cell-center">
                      <input
                        type="checkbox"
                        checked={Boolean(t.is_popular)}
                        onChange={(e) =>
                          void onCommitTierUpdate(t, { is_popular: e.target.checked })
                        }
                        className="admin-pricing-checkbox"
                        aria-label={`Tandai ${t.name} sebagai paket populer`}
                        title="Tandai sebagai Rekomendasi Utama"
                      />
                    </td>

                    <td className="admin-pricing-cell-center">
                      <button
                        type="button"
                        onClick={() => onOpenBulletsModal(t)}
                        className="cluv-btn is-outline is-sm admin-btn-compact"
                      >
                        <Tag size={13} aria-hidden="true" />
                        <span>{t.features_list?.length || 0} Poin</span>
                      </button>
                    </td>

                    <td className="admin-pricing-cell-center">
                      <label
                        className="admin-pricing-status-label"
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
                          className="admin-pricing-checkbox"
                          aria-label={`Status aktif ${t.name}`}
                        />
                        <span
                          className={`cluv-badge is-sm ${t.is_active ? 'is-teal' : 'is-neutral'}`}
                        >
                          {t.is_active ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </label>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}
