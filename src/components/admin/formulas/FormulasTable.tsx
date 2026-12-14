import {
  CheckCircle2,
  Edit2,
  Eye,
  FlaskConical,
  RefreshCw,
  ShieldCheck,
  ShieldOff,
  Trash2,
} from 'lucide-react'
import { formatWibShortDate } from '@/utils/ledgerFormatters'
import type { ProductFormulaItem } from './types'

interface FormulasTableProps {
  formulas: ProductFormulaItem[]
  isLoading: boolean
  togglingId: string | null
  hasFilter: boolean
  onToggleVerified: (item: ProductFormulaItem) => void
  onSelect: (item: ProductFormulaItem) => void
  onEdit: (item: ProductFormulaItem) => void
  onRequestDelete: (item: ProductFormulaItem) => void
}

export function FormulasTable({
  formulas,
  isLoading,
  togglingId,
  hasFilter,
  onToggleVerified,
  onSelect,
  onEdit,
  onRequestDelete,
}: FormulasTableProps) {
  return (
    <div className="cluv-card apf-table-card">
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th className="apf-th-left">Produk, Brand &amp; Kategori</th>
              <th className="apf-th-center">Skor Formula</th>
              <th className="apf-th-center">Verifikasi</th>
              <th className="apf-th-center">Hit Cache</th>
              <th className="apf-th-center">Token Terhemat</th>
              <th className="apf-th-left">Bahan Utama Terdaftar</th>
              <th className="apf-th-left">Diperbarui (WIB)</th>
              <th className="apf-th-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={8} className="apf-empty-cell">
                  <RefreshCw size={24} className="cluv-animate-spin apf-empty-icon" />
                  <div>Memuat database formula skincare...</div>
                </td>
              </tr>
            ) : formulas.length === 0 ? (
              <tr>
                <td colSpan={8} className="apf-empty-cell">
                  <FlaskConical size={32} className="apf-empty-icon is-muted" />
                  <div className="apf-empty-title">Belum ada formula yang cocok</div>
                  <div className="apf-empty-sub">
                    {hasFilter
                      ? 'Coba ubah kata kunci pencarian atau filter kategori/verifikasi.'
                      : 'Formula diindeks otomatis saat pengguna menjalankan Analisis Komposisi.'}
                  </div>
                </td>
              </tr>
            ) : (
              formulas.map((item) => {
                const isToggling = togglingId === item.id
                return (
                  <tr key={item.id}>
                    <td>
                      <div className="apf-product-name">{item.product_name}</div>
                      {(item.brand || item.category) && (
                        <div className="apf-brand-name">
                          {[item.brand, item.category].filter(Boolean).join(' • ')}
                        </div>
                      )}
                    </td>

                    <td className="apf-td-center">
                      {item.overall_safety_score !== null ? (
                        <span
                          className={`cluv-badge cluv-tabular-nums ${
                            item.overall_safety_score >= 70 ? 'is-success' : 'is-warning'
                          }`}
                        >
                          {item.overall_safety_score} / 100
                        </span>
                      ) : (
                        <span className="apf-muted-dash">—</span>
                      )}
                    </td>

                    <td className="apf-td-center">
                      <button
                        type="button"
                        onClick={() => onToggleVerified(item)}
                        disabled={isToggling}
                        className={`cluv-badge is-sm ${
                          item.is_verified ? 'is-teal' : 'is-neutral'
                        }`}
                        title={
                          item.is_verified
                            ? 'Klik untuk cabut status terverifikasi'
                            : 'Klik untuk tandai terverifikasi'
                        }
                      >
                        {item.is_verified ? (
                          <>
                            <ShieldCheck size={11} /> Terverifikasi
                          </>
                        ) : (
                          <>
                            <ShieldOff size={11} /> Belum
                          </>
                        )}
                      </button>
                    </td>

                    <td className="apf-td-center">
                      <span className="cluv-badge is-neutral cluv-tabular-nums">
                        {item.scan_hit_count.toLocaleString('id-ID')}x
                      </span>
                    </td>

                    <td className="apf-td-center apf-tokens-cell cluv-tabular-nums">
                      {item.estimated_tokens_saved > 0
                        ? item.estimated_tokens_saved.toLocaleString('id-ID')
                        : '-'}
                    </td>

                    <td>
                      <div className="apf-ingredients-wrap">
                        {item.ingredients_list.length > 0 ? (
                          item.ingredients_list.slice(0, 4).map((ing, pos) => (
                            <span key={`${ing}-${pos}`} className="apf-tag-pill">
                              {ing}
                            </span>
                          ))
                        ) : (
                          <span className="apf-muted-dash">-</span>
                        )}
                        {item.ingredients_list.length > 4 && (
                          <span className="apf-more-pill">
                            +{item.ingredients_list.length - 4} lainnya
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="apf-brand-name cluv-tabular-nums">
                      {formatWibShortDate(item.updated_at)}
                    </td>

                    <td className="apf-td-right">
                      <div className="apf-row-actions">
                        <button
                          type="button"
                          onClick={() => onSelect(item)}
                          className="cluv-btn is-outline is-sm"
                          title="Lihat detail breakdown & hash"
                          aria-label={`Detail formula ${item.product_name}`}
                        >
                          <Eye size={13} /> Detail
                        </button>
                        <button
                          type="button"
                          onClick={() => onEdit(item)}
                          className="cluv-btn is-outline is-sm"
                          title="Edit metadata formula"
                          aria-label={`Edit formula ${item.product_name}`}
                        >
                          <Edit2 size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRequestDelete(item)}
                          className="cluv-btn is-outline is-sm apf-btn-danger-outline"
                          title="Hapus entri cache formula"
                          aria-label={`Hapus formula ${item.product_name}`}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function FormulaFeedbackIcon({ type }: { type: 'success' | 'error' }) {
  return type === 'success' ? <CheckCircle2 size={18} /> : <ShieldOff size={18} />
}
