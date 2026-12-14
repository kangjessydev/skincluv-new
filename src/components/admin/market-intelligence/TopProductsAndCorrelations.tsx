import {
  AlertTriangle,
  Award,
  Filter,
  Flame,
  Layers,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react'
import { formatWibShortDate } from '@/utils/ledgerFormatters'
import {
  getSourceFeatureLabel,
  type CorrelationItem,
  type TopProductItem,
} from './types'

interface TopProductsAndCorrelationsProps {
  topProducts: TopProductItem[]
  correlations: CorrelationItem[]
  selectedConcern: string
  concernFilterOptions: string[]
  loadingCorrelations: boolean
  correlationError: string | null
  onSelectConcern: (concern: string) => void
}

export function TopProductsAndCorrelations({
  topProducts,
  correlations,
  selectedConcern,
  concernFilterOptions,
  loadingCorrelations,
  correlationError,
  onSelectConcern,
}: TopProductsAndCorrelationsProps) {
  return (
    <>
      <div className="cluv-card cluv-mb-6">
        <div className="cluv-mb-4">
          <div className="cluv-flex cluv-items-center cluv-gap-2">
            <Award size={18} className="cluv-text-gold" />
            <h2 className="ami-section-title">Produk Skincare Terpopuler di Pasar</h2>
          </div>
          <p className="ami-section-desc">
            Produk dengan frekuensi pemindaian tertinggi dari tabel formula teragregasi (Analisis Komposisi).
          </p>
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Peringkat</th>
                <th>Produk &amp; Brand</th>
                <th>Kategori</th>
                <th>Skor Keamanan Formula</th>
                <th>Frekuensi Pemindaian</th>
                <th>Status Pasar</th>
              </tr>
            </thead>
            <tbody>
              {topProducts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="admin-empty-cell">
                    Belum ada produk kosmetik yang tercatat pada pipeline cache scan konsumen.
                  </td>
                </tr>
              ) : (
                topProducts.map((prod, rankPos) => {
                  const isTop3 = rankPos < 3
                  const score = prod.overall_safety_score
                  const scoreToneClass =
                    score === null ? 'cluv-text-muted' : score >= 80 ? 'cluv-text-teal' : 'cluv-text-gold'

                  return (
                    <tr
                      key={`${prod.product_name}-${prod.brand}-${prod.scan_hit_count}`}
                      className="admin-table-row"
                    >
                      <td className="ami-rank-cell">
                        <span className={`ami-rank-pill cluv-tabular-nums ${isTop3 ? 'is-gold' : ''}`}>
                          #{rankPos + 1}
                        </span>
                      </td>
                      <td>
                        <strong className="ami-cell-title">{prod.product_name}</strong>
                        <span className="ami-cell-subtitle">{prod.brand}</span>
                      </td>
                      <td>
                        <span className="ami-category-badge">{prod.category || 'Skincare'}</span>
                      </td>
                      <td>
                        <div className="cluv-flex cluv-items-center cluv-gap-1">
                          <ShieldCheck size={14} className={scoreToneClass} />
                          <span className="ami-item-label cluv-tabular-nums">
                            {score !== null ? `${score}/100` : 'Belum Dinilai'}
                          </span>
                        </div>
                      </td>
                      <td>
                        <span className="ami-hit-count cluv-tabular-nums">
                          {prod.scan_hit_count.toLocaleString('id-ID')} kali
                        </span>
                      </td>
                      <td>
                        {isTop3 ? (
                          <span className="ami-badge-trending">
                            <Flame size={12} /> Sedang Viral
                          </span>
                        ) : (
                          <span className="ami-badge-popular">Populer</span>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="cluv-card">
        <div className="cluv-flex cluv-flex-between cluv-items-center cluv-flex-responsive cluv-gap-3 cluv-mb-4">
          <div>
            <div className="cluv-flex cluv-items-center cluv-gap-2">
              <Layers size={18} className="cluv-text-purple" />
              <h2 className="ami-section-title">Matriks Korelasi Kondisi Kulit &amp; Produk</h2>
            </div>
            <p className="ami-section-desc">
              Pemetaan agregat anonim antara kondisi kulit konsumen dan produk atau bahan aktif yang dipindai.
            </p>
          </div>

          <div className="cluv-chip-group" role="group" aria-label="Filter kondisi kulit">
            <span className="ami-filter-label">
              <Filter size={13} /> Filter:
            </span>
            {concernFilterOptions.map((concern) => (
              <button
                key={concern}
                type="button"
                onClick={() => onSelectConcern(concern)}
                aria-pressed={selectedConcern === concern}
                className={`cluv-chip ${selectedConcern === concern ? 'is-active' : ''}`}
              >
                {concern === 'all' ? 'Semua Kondisi' : concern}
              </button>
            ))}
          </div>
        </div>

        {correlationError && (
          <div className="cluv-alert is-danger cluv-mb-4" role="alert">
            <div className="cluv-alert-icon">
              <AlertTriangle size={18} />
            </div>
            <div className="cluv-alert-content">
              <p className="cluv-alert-message">{correlationError}</p>
            </div>
          </div>
        )}

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Kondisi Kulit</th>
                <th>Produk Terkait</th>
                <th>Brand &amp; Kategori</th>
                <th>Bahan Aktif Terkait</th>
                <th className="admin-th-center">Fitur Asal</th>
                <th className="admin-th-right">Frekuensi &amp; Pembaruan</th>
              </tr>
            </thead>
            <tbody>
              {loadingCorrelations ? (
                <tr>
                  <td colSpan={6} className="admin-loading-cell">
                    <RefreshCw size={18} className="cluv-animate-spin ami-spin-icon" />
                    <div>Memuat matriks korelasi pasar...</div>
                  </td>
                </tr>
              ) : correlations.length === 0 ? (
                <tr>
                  <td colSpan={6} className="admin-empty-cell">
                    Belum ada data korelasi tercatat untuk filter kondisi kulit yang dipilih.
                  </td>
                </tr>
              ) : (
                correlations.map((item) => (
                  <tr key={item.id} className="admin-table-row">
                    <td>
                      <span className="cluv-badge is-sm is-gold">{item.skin_concern}</span>
                    </td>
                    <td>
                      <strong className="ami-cell-title">{item.product_name}</strong>
                      <span className="ami-cell-subtitle">Tipe Kulit: {item.skin_type}</span>
                    </td>
                    <td>
                      <div className="ami-brand-name">{item.brand || '—'}</div>
                      <span className="ami-category-badge">{item.category || 'Skincare'}</span>
                    </td>
                    <td>
                      <div className="ami-tag-list">
                        {item.associated_ingredients.slice(0, 3).map((ing) => (
                          <span key={`${item.id}-ing-${ing}`} className="ami-tag-pill">
                            {ing}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="admin-td-center">
                      <span className="ami-feature-pill">{getSourceFeatureLabel(item.source_feature)}</span>
                    </td>
                    <td className="admin-td-right">
                      <div className="ami-occurrence-val cluv-tabular-nums">
                        {item.occurrence_count.toLocaleString('id-ID')}x
                      </div>
                      <div className="admin-td-muted cluv-tabular-nums">
                        {formatWibShortDate(item.last_occurred_at)}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="ami-compliance-box">
          <ShieldCheck size={18} className="cluv-text-teal cluv-flex-shrink-0" />
          <span className="ami-compliance-text">
            <strong>Jaminan Kepatuhan UU PDP No. 27/2022:</strong> Matriks korelasi tersimpan secara teragregasi dan teranonimisasi tanpa nama, email, foto biometrik, user ID, maupun sesi percakapan.
          </span>
        </div>
      </div>
    </>
  )
}
