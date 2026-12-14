import { BookOpen, Edit2, RefreshCw, Search, ShieldCheck, Trash2, X } from 'lucide-react'
import type { SkincareIngredient } from '@/types/database'
import { INGREDIENT_CATEGORIES, getSafetyBadgeMeta } from './types'

interface IngredientsSectionProps {
  ingredients: SkincareIngredient[]
  isLoading: boolean
  searchQuery: string
  onSearchChange: (value: string) => void
  categoryFilter: string
  onCategoryChange: (value: string) => void
  safetyFilter: string
  onSafetyChange: (value: string) => void
  onEdit: (item: SkincareIngredient) => void
  onRequestDelete: (item: SkincareIngredient) => void
}

function SafetyBadge({ rating }: { rating: string }) {
  const meta = getSafetyBadgeMeta(rating)
  return <span className={`cluv-badge ${meta.badgeClass}`}>{meta.label}</span>
}

function usageTimeLabel(usageTime: string | null | undefined): string {
  if (usageTime === 'am') return 'Waktu: Pagi (AM)'
  if (usageTime === 'pm') return 'Waktu: Malam (PM)'
  return 'Waktu: AM & PM'
}

export function IngredientsSection({
  ingredients,
  isLoading,
  searchQuery,
  onSearchChange,
  categoryFilter,
  onCategoryChange,
  safetyFilter,
  onSafetyChange,
  onEdit,
  onRequestDelete,
}: IngredientsSectionProps) {
  return (
    <>
      <div className="cluv-card akb-filter-card">
        <div className="akb-search-wrap">
          <Search size={16} className="akb-search-icon" />
          <input
            type="text"
            placeholder="Cari nama bahan, nama INCI, alias, atau deskripsi bahan..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="akb-search-input"
            aria-label="Cari kamus bahan skincare"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="cluv-link is-muted"
              aria-label="Bersihkan pencarian bahan"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="akb-filter-group">
          <select
            value={categoryFilter}
            onChange={(e) => onCategoryChange(e.target.value)}
            className="akb-filter-select"
            aria-label="Filter kategori bahan"
          >
            <option value="all">Semua Kategori</option>
            {INGREDIENT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={safetyFilter}
            onChange={(e) => onSafetyChange(e.target.value)}
            className="akb-filter-select"
            aria-label="Filter tingkat keamanan bahan"
          >
            <option value="all">Semua Rating Keamanan</option>
            <option value="aman">Ramah / Risiko Rendah</option>
            <option value="hati">Perlu Perhatian</option>
            <option value="hindari">Hindari</option>
          </select>
        </div>
      </div>

      <div className="cluv-card akb-table-card">
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th className="akb-th-left">Nama Bahan, INCI &amp; Regulasi</th>
                <th className="akb-th-center">Kategori</th>
                <th className="akb-th-center">Keamanan</th>
                <th className="akb-th-center">Komedogenik</th>
                <th className="akb-th-center">Deteksi</th>
                <th className="akb-th-center">Status Ahli</th>
                <th className="akb-th-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="akb-empty-cell">
                    <RefreshCw size={24} className="cluv-animate-spin akb-empty-icon" />
                    <div>Memuat kamus bahan skincare...</div>
                  </td>
                </tr>
              ) : ingredients.length === 0 ? (
                <tr>
                  <td colSpan={7} className="akb-empty-cell">
                    <BookOpen size={32} className="akb-empty-icon is-muted" />
                    <div className="akb-empty-title">Kamus bahan tidak ditemukan</div>
                    <div className="akb-empty-sub">
                      {searchQuery
                        ? 'Coba ubah kata kunci atau reset filter pencarian.'
                        : 'Tambahkan entri baru atau tunggu hasil pemindaian pengguna.'}
                    </div>
                  </td>
                </tr>
              ) : (
                ingredients.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="akb-ingredient-name">{item.canonical_name}</div>
                      {item.inci_name && <div className="akb-inci-name">INCI: {item.inci_name}</div>}
                      {item.aliases.length > 0 && (
                        <div className="akb-aliases-text">Alias: {item.aliases.join(', ')}</div>
                      )}
                      {item.description && <div className="akb-desc-text">{item.description}</div>}
                      <div className="akb-flag-row">
                        <span className="akb-reg-pill">{usageTimeLabel(item.usage_time)}</span>
                        {item.is_banned_substance && (
                          <span className="akb-reg-pill is-danger">Terlarang BPOM</span>
                        )}
                        {item.is_drug_only && (
                          <span className="akb-reg-pill is-danger">Obat Keras / Resep</span>
                        )}
                        {item.photosensitizing && (
                          <span className="akb-reg-pill is-warn">Fotosensitif UV</span>
                        )}
                        {item.pregnancy_safe === false && (
                          <span className="akb-reg-pill is-warn">Hindari Ibu Hamil</span>
                        )}
                      </div>
                    </td>

                    <td className="akb-td-center">
                      <span className="cluv-badge is-neutral">{item.category}</span>
                    </td>

                    <td className="akb-td-center">
                      <SafetyBadge rating={item.safety_rating} />
                    </td>

                    <td className="akb-td-center">
                      <span
                        className={`akb-comedo-val cluv-tabular-nums ${
                          item.comedogenic_rating > 2 ? 'is-high' : ''
                        }`}
                      >
                        {item.comedogenic_rating} / 5
                      </span>
                    </td>

                    <td className="akb-td-center">
                      <span className="akb-scan-count-pill cluv-tabular-nums">
                        {item.occurrence_count}x
                      </span>
                    </td>

                    <td className="akb-td-center">
                      {item.is_verified ? (
                        <span className="akb-verified-badge">
                          <ShieldCheck size={14} /> Terverifikasi
                        </span>
                      ) : (
                        <span className="akb-auto-badge">Auto-Learned</span>
                      )}
                    </td>

                    <td className="akb-td-right">
                      <div className="akb-row-actions">
                        <button
                          type="button"
                          onClick={() => onEdit(item)}
                          className="cluv-btn is-outline is-sm"
                        >
                          <Edit2 size={13} /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onRequestDelete(item)}
                          className="cluv-btn is-outline is-sm akb-btn-danger-outline"
                          aria-label={`Hapus bahan ${item.canonical_name}`}
                          title="Hapus bahan"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}
