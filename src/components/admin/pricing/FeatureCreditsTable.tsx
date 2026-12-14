import { Coins } from 'lucide-react'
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
  return (
    <section className="cluv-card admin-pricing-card" aria-label="Biaya AI Credits fitur">
      <div className="admin-pricing-card-header">
        <div className="cluv-card-icon-wrap is-gold" aria-hidden="true">
          <Coins size={18} />
        </div>
        <div>
          <h2 className="admin-pricing-card-title">Biaya AI Credits Fitur (Pay-per-Use)</h2>
          <p className="admin-pricing-card-desc">
            Tarif <strong>AI Credits</strong> yang dipotong saat pengguna Free (atau subscriber saat
            kuota universal habis) memanggil fitur AI. Fitur berbayar wajib bernilai minimal 1 AI
            Credit (menjaga batas anti-bypass billing).
          </p>
        </div>
      </div>

      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Nama Fitur</th>
              <th>Identifier (Slug)</th>
              <th>Biaya Penggunaan</th>
              <th className="admin-pricing-cell-center">Status Fitur</th>
            </tr>
          </thead>
          <tbody>
            {features.length === 0 ? (
              <tr>
                <td colSpan={4} className="admin-empty-cell">
                  Belum ada fitur AI terdaftar.
                </td>
              </tr>
            ) : (
              features.map((f) => {
                const locked = isLockedInvariantFeature(f.slug)
                return (
                  <tr key={f.id}>
                    <td>
                      <span className="admin-pricing-name">{f.name}</span>
                    </td>

                    <td>
                      <code className="admin-pricing-code">{f.slug}</code>
                    </td>

                    <td>
                      <div className="admin-pricing-cost-wrap">
                        <InlineCommitInput
                          type="number"
                          min={locked ? 0 : 1}
                          max={100}
                          disabled={locked}
                          value={f.credit_cost}
                          ariaLabel={`Biaya AI Credits untuk ${f.name}`}
                          className={`is-number is-w-credit ${locked ? 'is-locked' : ''}`}
                          onCommit={async (raw) => {
                            const val = Number.parseInt(raw, 10)
                            if (Number.isNaN(val)) return false
                            return onCommitCreditCost(f, val)
                          }}
                        />

                        {f.slug === 'face_validation' ? (
                          <span className="cluv-badge is-teal is-sm">
                            0 AI Credits (Invarian 2: Gatekeeper Gratis)
                          </span>
                        ) : f.slug === 'universal_ai' ? (
                          <span className="cluv-badge is-gold is-sm">
                            Invarian 1: Universal Quota Anchor
                          </span>
                        ) : (
                          <span className="admin-pricing-cost-unit">AI Credits / panggil</span>
                        )}
                      </div>
                    </td>

                    <td className="admin-pricing-cell-center">
                      <span className={`cluv-badge is-sm ${f.is_active ? 'is-teal' : 'is-rose'}`}>
                        {f.is_active ? 'Aktif' : 'Nonaktif'}
                      </span>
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
