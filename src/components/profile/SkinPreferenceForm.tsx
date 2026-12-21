// src/components/profile/SkinPreferenceForm.tsx
// Formulir preferensi kulit WCAG-accessible dengan penghapusan custom concern & guard error fetch.

import { useRef, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { Check, Loader2, Save, ShieldCheck, Sparkles, X } from 'lucide-react'
import {
  CONCERNS_LIST,
  SENSITIVITIES_LIST,
  SKIN_TYPES,
  type CanonicalSkinType,
} from '@/utils/skinProfileOptions'
import { Alert, Button, Card } from '@/components/ui'
import { cn } from '@/lib/utils'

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

function MultiSelectRow({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'flex min-h-12 w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-medium transition-colors cursor-pointer',
        active ? 'bg-brand-soft/55 font-semibold text-foreground' : 'text-foreground hover:bg-muted/40'
      )}
    >
      <span>{label}</span>
      <span
        aria-hidden="true"
        className={cn(
          'flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors',
          active ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card'
        )}
      >
        {active && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
      </span>
    </button>
  )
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
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') nextIdx = (idx + 1) % SKIN_TYPES.length
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft')
      nextIdx = (idx - 1 + SKIN_TYPES.length) % SKIN_TYPES.length
    if (nextIdx !== null) {
      e.preventDefault()
      onSelectSkinType(SKIN_TYPES[nextIdx].id)
      radioRefs.current[nextIdx]?.focus()
    }
  }

  return (
    <Card className="flex flex-col gap-6">
      {!isNoticeDismissed && (
        <div className="flex items-start gap-3 rounded-xl border border-brand-line/70 bg-brand-soft/50 p-3.5">
          <ShieldCheck className="mt-0.5 h-4.5 w-4.5 shrink-0 text-primary" aria-hidden="true" />
          <div className="min-w-0 flex-1 space-y-0.5">
            <h4 className="text-xs font-bold text-brand-foreground sm:text-sm">
              Deklarasi Preferensi Konsumen Edukatif
            </h4>
            <p className="text-xs leading-relaxed text-foreground/80">
              Data ini adalah preferensi mandiri Anda sebagai panduan analisis Skinsistant AI
              (bukan evaluasi atau anjuran perawatan dokter). Anda berhak mengubahnya kapan saja.
            </p>
          </div>
          <button
            type="button"
            onClick={onDismissNotice}
            aria-label="Tutup pemberitahuan"
            title="Tutup pemberitahuan"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-card hover:text-foreground cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {fetching ? (
        <div className="flex flex-col items-center gap-2 py-10 text-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden="true" />
          <p className="text-xs text-muted-foreground">Memuat preferensi kulit Anda...</p>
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
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span id="skin-type-label" className="text-sm font-bold text-foreground">
                Tipe Kulit Utama
              </span>
              <span className="text-xs font-medium text-muted-foreground">Pilih 1</span>
            </div>

            <div
              role="radiogroup"
              aria-labelledby="skin-type-label"
              className="divide-y divide-border/70 overflow-hidden rounded-xl border border-border bg-card"
            >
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
                    onClick={() => onSelectSkinType(t.id)}
                    onKeyDown={(e) => handleRadioKeyDown(e, idx)}
                    className={cn(
                      'flex min-h-12 w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-medium transition-colors cursor-pointer',
                      isActive
                        ? 'bg-brand-soft/55 font-semibold text-foreground'
                        : 'text-foreground hover:bg-muted/40'
                    )}
                  >
                    <span>{t.label}</span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
                        isActive ? 'border-primary' : 'border-border'
                      )}
                    >
                      {isActive && <span className="h-2.5 w-2.5 rounded-full bg-primary" />}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span id="skin-concerns-label" className="text-sm font-bold text-foreground">
                Target Perawatan &amp; Masalah Kulit
              </span>
              <span className="text-xs font-medium text-muted-foreground">Bisa pilih &gt; 1</span>
            </div>

            <div
              role="group"
              aria-labelledby="skin-concerns-label"
              className="divide-y divide-border/70 overflow-hidden rounded-xl border border-border bg-card"
            >
              {CONCERNS_LIST.map((c) => (
                <MultiSelectRow
                  key={c}
                  label={c}
                  active={regularConcerns.includes(c)}
                  onClick={() => onToggleConcern(c)}
                />
              ))}
            </div>

            {customConcerns.length > 0 && (
              <div className="space-y-2 pt-2">
                <span className="block text-xs text-muted-foreground">
                  Target tambahan dari pemindaian sebelumnya (klik untuk hapus):
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {customConcerns.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => onRemoveCustomConcern(item)}
                      aria-label={`Hapus target ${item}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-brand-line bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-foreground transition-colors hover:bg-brand-soft/75 cursor-pointer"
                    >
                      <span>{item}</span>
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span id="skin-sensitivities-label" className="text-sm font-bold text-foreground">
                Bahan yang Dihindari
              </span>
              <span className="text-xs font-medium text-muted-foreground">Opsional</span>
            </div>

            <div
              role="group"
              aria-labelledby="skin-sensitivities-label"
              className="divide-y divide-border/70 overflow-hidden rounded-xl border border-border bg-card"
            >
              {SENSITIVITIES_LIST.map((item) => (
                <MultiSelectRow
                  key={item}
                  label={item}
                  active={sensitivities.includes(item)}
                  onClick={() => onToggleSensitivity(item)}
                />
              ))}
            </div>
          </div>

          {message && (
            <Alert variant={isSuccess ? 'success' : 'danger'} compact>
              {message}
            </Alert>
          )}

          <div className="space-y-2.5 pt-1">
            <Button
              variant="primary"
              size="lg"
              block
              loading={saving}
              disabled={saving || Boolean(fetchError)}
              iconLeft={<Save className="h-4 w-4" aria-hidden="true" />}
              onClick={onSave}
            >
              {saving ? 'Menyimpan preferensi...' : 'Simpan Profil Kulit'}
            </Button>
            <p className="hidden items-center justify-center gap-1.5 text-center text-xs text-muted-foreground lg:flex">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true" />
              Preferensi tersimpan otomatis tersinkronisasi ke seluruh fitur analisis dan
              Skinsistant AI.
            </p>
          </div>
        </>
      )}
    </Card>
  )
}
