// src/components/profile/SkinPreferenceForm.tsx
// Formulir preferensi kulit WCAG-accessible dengan penghapusan custom concern & guard error fetch.

import { useRef, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { Check, Save, ShieldCheck, Sparkles, X } from 'lucide-react'
import {
  CONCERNS_LIST,
  SENSITIVITIES_LIST,
  SKIN_TYPES,
  type CanonicalSkinType,
} from '@/utils/skinProfileOptions'
import { Alert, Button } from '@/components/ui'

interface SkinPreferenceFormProps {
  skinType: CanonicalSkinType
  regularConcerns: string[]
  customConcerns: string[]
  sensitivities: string[]
  fetching: boolean
  fetchError: string | null
  saving: boolean
  message: string | null
  isSuccess: boolean
  isNoticeDismissed: boolean
  onDismissNotice: () => void
  onSelectSkinType: (value: CanonicalSkinType) => void
  onToggleConcern: (value: string) => void
  onRemoveCustomConcern: (value: string) => void
  onToggleSensitivity: (value: string) => void
  onRetryFetch: () => void
  onSave: () => void
}

export function SkinPreferenceForm({
  skinType,
  regularConcerns,
  customConcerns,
  sensitivities,
  fetching,
  fetchError,
  saving,
  message,
  isSuccess,
  isNoticeDismissed,
  onDismissNotice,
  onSelectSkinType,
  onToggleConcern,
  onRemoveCustomConcern,
  onToggleSensitivity,
  onRetryFetch,
  onSave,
}: SkinPreferenceFormProps) {
  const radioRefs = useRef<Array<HTMLButtonElement | null>>([])

  const handleRadioKeyDown = (e: ReactKeyboardEvent<HTMLButtonElement>, idx: number) => {
    let nextIdx: number | null = null
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      nextIdx = (idx + 1) % SKIN_TYPES.length
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      nextIdx = (idx - 1 + SKIN_TYPES.length) % SKIN_TYPES.length
    }
    if (nextIdx !== null) {
      e.preventDefault()
      onSelectSkinType(SKIN_TYPES[nextIdx].id)
      radioRefs.current[nextIdx]?.focus()
    }
  }

  return (
    <div className="cluv-card is-mobile-flat cluv-flex-col cluv-gap-6">
      {!isNoticeDismissed && (
        <div className="cluv-card-note is-dismissible">
          <ShieldCheck size={18} className="cluv-text-teal" />
          <div className="cluv-flex-col cluv-gap-1 cluv-flex-1">
            <h4 className="cluv-body cluv-font-bold cluv-text-teal cluv-m-0">
              Deklarasi Preferensi Konsumen Edukatif
            </h4>
            <p className="cluv-caption cluv-m-0">
              Data ini adalah preferensi mandiri Anda sebagai panduan analisis Skinsistant AI
              (bukan evaluasi atau anjuran perawatan dokter). Anda berhak mengubahnya kapan saja.
            </p>
          </div>
          <button
            type="button"
            onClick={onDismissNotice}
            className="cluv-card-note-close"
            aria-label="Tutup pemberitahuan"
            title="Tutup pemberitahuan"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {fetching ? (
        <div className="cluv-text-center cluv-py-8 cluv-flex-col cluv-items-center cluv-gap-2">
          <div className="cluv-spinner cluv-mb-2" />
          <p className="cluv-caption cluv-text-muted">Memuat preferensi kulit Anda...</p>
        </div>
      ) : fetchError ? (
        <Alert
          variant="danger"
          title="Gagal memuat profil kulit"
          action={
            <Button variant="outline" size="sm" onClick={onRetryFetch}>
              Coba Lagi
            </Button>
          }
        >
          {fetchError}
        </Alert>
      ) : (
        <>
          <div className="cluv-flex-col cluv-gap-2">
            <div className="cluv-section-mobile-header">
              <span id="skin-type-label" className="cluv-section-mobile-title">
                Tipe Kulit Utama
              </span>
              <span className="cluv-section-mobile-hint">Pilih 1</span>
            </div>

            <div className="cluv-select-group" role="radiogroup" aria-labelledby="skin-type-label">
              {SKIN_TYPES.map((t, idx) => {
                const isActive = skinType === t.id
                return (
                  <button
                    key={t.id}
                    ref={(el) => {
                      radioRefs.current[idx] = el
                    }}
                    type="button"
                    role="radio"
                    aria-checked={isActive}
                    tabIndex={isActive ? 0 : -1}
                    className={`cluv-select-row ${isActive ? 'is-active' : ''}`}
                    onClick={() => onSelectSkinType(t.id)}
                    onKeyDown={(e) => handleRadioKeyDown(e, idx)}
                  >
                    <span className="cluv-select-row-label">{t.label}</span>
                    <div className="cluv-radio-indicator" aria-hidden="true">
                      <div className="cluv-radio-dot" />
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="cluv-flex-col cluv-gap-2">
            <div className="cluv-section-mobile-header">
              <span id="skin-concerns-label" className="cluv-section-mobile-title">
                Target Perawatan &amp; Masalah Kulit
              </span>
              <span className="cluv-section-mobile-hint">Bisa pilih &gt; 1</span>
            </div>

            <div className="cluv-select-group" role="group" aria-labelledby="skin-concerns-label">
              {CONCERNS_LIST.map((c) => {
                const isActive = regularConcerns.includes(c)
                return (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={isActive}
                    className={`cluv-select-row ${isActive ? 'is-active' : ''}`}
                    onClick={() => onToggleConcern(c)}
                  >
                    <span className="cluv-select-row-label">{c}</span>
                    <div className="cluv-checkbox-indicator" aria-hidden="true">
                      {isActive && <Check size={13} strokeWidth={3} />}
                    </div>
                  </button>
                )
              })}
            </div>

            {customConcerns.length > 0 && (
              <div className="cluv-flex-col cluv-gap-2 cluv-pt-2">
                <span className="cluv-micro cluv-text-muted">
                  Target tambahan dari pemindaian sebelumnya (klik untuk hapus):
                </span>
                <div className="cluv-chip-group">
                  {customConcerns.map((item) => (
                    <button
                      key={item}
                      type="button"
                      className="cluv-chip is-active is-pill"
                      onClick={() => onRemoveCustomConcern(item)}
                      aria-label={`Hapus target ${item}`}
                    >
                      <span>{item}</span>
                      <X size={12} />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="cluv-flex-col cluv-gap-2">
            <div className="cluv-section-mobile-header">
              <span id="skin-sensitivities-label" className="cluv-section-mobile-title">
                Bahan yang Dihindari
              </span>
              <span className="cluv-section-mobile-hint">Opsional</span>
            </div>

            <div
              className="cluv-select-group"
              role="group"
              aria-labelledby="skin-sensitivities-label"
            >
              {SENSITIVITIES_LIST.map((item) => {
                const isActive = sensitivities.includes(item)
                return (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={isActive}
                    className={`cluv-select-row ${isActive ? 'is-active' : ''}`}
                    onClick={() => onToggleSensitivity(item)}
                  >
                    <span className="cluv-select-row-label">{item}</span>
                    <div className="cluv-checkbox-indicator" aria-hidden="true">
                      {isActive && <Check size={13} strokeWidth={3} />}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {message && (
            <Alert variant={isSuccess ? 'success' : 'danger'} compact>
              {message}
            </Alert>
          )}

          <div className="cluv-profile-action-bar">
            <Button
              variant="primary"
              size="md"
              block
              loading={saving}
              disabled={saving || Boolean(fetchError)}
              iconLeft={<Save size={16} />}
              onClick={onSave}
            >
              {saving ? 'Menyimpan preferensi...' : 'Simpan Profil Kulit'}
            </Button>
            <p className="cluv-hide-mobile cluv-profile-action-hint">
              <Sparkles size={15} className="cluv-text-gold cluv-flex-shrink-0" />
              Preferensi tersimpan otomatis tersinkronisasi ke seluruh fitur analisis dan
              Skinsistant AI.
            </p>
          </div>
        </>
      )}
    </div>
  )
}
