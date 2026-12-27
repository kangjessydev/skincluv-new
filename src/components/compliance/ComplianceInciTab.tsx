// src/components/compliance/ComplianceInciTab.tsx
// Tab 2 PLG Workbench: Deterministic INCI conflict & PerBPOM 25/2025 check + cache-first file fallback.

import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { FlaskConical, Search, Upload, X } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { checkInciCompliance, type InciComplianceResponse } from '@/lib/complianceApi'
import { TurnstileWidget, type TurnstileWidgetHandle } from '@/components/auth/TurnstileWidget'
import { Alert, Badge, Button, Input, Textarea } from '@/components/ui'
import {
  COMPLIANCE_DISCLAIMER_TEXT,
  COMPLIANCE_MAX_INCI_CHARS,
  SAMPLE_INCI_LISTS,
} from '@/utils/complianceDisclaimer'
import {
  CAPTCHA_REQUIRED_MSG,
  isTurnstileEnabled,
  isTurnstileUiError,
  TURNSTILE_ACTIONS,
} from '@/utils/turnstile'
import { ComplianceInciResults } from './ComplianceInciResults'

export function ComplianceInciTab() {
  const user = useAuthStore((state) => state.user)
  const [productQuery, setProductQuery] = useState('')
  const [inciText, setInciText] = useState('')
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [photoName, setPhotoName] = useState<string | null>(null)
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  const [isChecking, setIsChecking] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [result, setResult] = useState<InciComplianceResponse | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const turnstileRef = useRef<TurnstileWidgetHandle>(null)
  const turnstileEnabled = isTurnstileEnabled()

  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview)
    }
  }, [photoPreview])

  const handlePhotoSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Pilih file foto kemasan dengan format gambar (JPG/PNG/WEBP).')
      return
    }
    if (photoPreview) URL.revokeObjectURL(photoPreview)
    setPhotoPreview(URL.createObjectURL(file))
    setPhotoName(file.name)
    setErrorMsg(null)
  }

  const clearPhoto = () => {
    if (photoPreview) URL.revokeObjectURL(photoPreview)
    setPhotoPreview(null)
    setPhotoName(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const isOverLimit = inciText.length > COMPLIANCE_MAX_INCI_CHARS
  const canSubmit = (inciText.trim().length > 0 || productQuery.trim().length >= 2) && !isOverLimit

  const handleProductQueryChange = (nextVal: string) => {
    setProductQuery(nextVal)
    if (result) setResult(null)
    if (errorMsg && !isTurnstileUiError(errorMsg)) setErrorMsg(null)
  }

  const handleInciTextChange = (nextVal: string) => {
    setInciText(nextVal)
    if (result) setResult(null)
    if (errorMsg && !isTurnstileUiError(errorMsg)) setErrorMsg(null)
  }

  const handleCheck = async () => {
    if (isOverLimit || inciText.trim().length > COMPLIANCE_MAX_INCI_CHARS) {
      setErrorMsg(`Panjang teks INCI maksimal ${COMPLIANCE_MAX_INCI_CHARS.toLocaleString('id-ID')} karakter.`)
      return
    }
    if (!canSubmit) {
      setErrorMsg('Ketik nama produk atau tempel daftar bahan INCI terlebih dahulu.')
      return
    }
    if (turnstileEnabled && !captchaToken) {
      setErrorMsg(CAPTCHA_REQUIRED_MSG)
      return
    }

    setErrorMsg(null)
    setResult(null)
    setIsChecking(true)
    try {
      const outcome = await checkInciCompliance({ inciText, productQuery, captchaToken })
      if (!outcome.ok) {
        setErrorMsg(outcome.error.error)
        return
      }
      setResult(outcome.data)
    } finally {
      if (turnstileEnabled) {
        turnstileRef.current?.reset()
        setCaptchaToken(null)
      }
      setIsChecking(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {SAMPLE_INCI_LISTS.map((sample) => (
            <button
              key={sample.label}
              type="button"
              onClick={() => {
                setInciText(sample.text)
                setResult(null)
                setErrorMsg(null)
              }}
              className="cursor-pointer rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-foreground transition-colors hover:border-brand-line hover:bg-brand-soft"
            >
              {sample.label}
            </button>
          ))}
        </div>
        {result && (
          <Badge variant="brand" size="sm" className="tabular-nums">
            Sisa {result.quota.remaining}/{result.quota.limit_value} cek hari ini
          </Badge>
        )}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="inci-product-query" className="text-xs font-bold text-foreground">
          Cari Nama Produk / Merek (Cache-First Rp 0)
        </label>
        <Input
          id="inci-product-query"
          type="text"
          value={productQuery}
          maxLength={160}
          onChange={(e) => handleProductQueryChange(e.target.value)}
          placeholder="Ketik nama produk atau brand untuk cek katalog terverifikasi..."
          leadingIcon={<Search className="h-4 w-4" />}
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="inci-text-input" className="text-xs font-bold text-foreground">
          Daftar Komposisi Bahan (INCI)
        </label>
        <Textarea
          id="inci-text-input"
          value={inciText}
          maxLength={COMPLIANCE_MAX_INCI_CHARS}
          rows={4}
          onChange={(e) => handleInciTextChange(e.target.value)}
          placeholder="Contoh: Aqua, Glycerin, Retinol, Glycolic Acid, Salicylic Acid 4%, Phenoxyethanol"
        />
        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
          <span>Cek bentrok bahan &amp; batas PerBPOM 25/2025 secara deterministik</span>
          <span className={isOverLimit ? 'font-bold text-destructive tabular-nums' : 'tabular-nums'}>
            {inciText.length.toLocaleString('id-ID')} / {COMPLIANCE_MAX_INCI_CHARS.toLocaleString('id-ID')}
          </span>
        </div>
        {isOverLimit && (
          <p role="alert" className="text-xs font-semibold text-destructive">
            Panjang teks INCI melebihi batas maksimal {COMPLIANCE_MAX_INCI_CHARS.toLocaleString('id-ID')} karakter. Kurangi teks sebelum memeriksa.
          </p>
        )}
      </div>

      <div className="space-y-2.5 rounded-xl border border-dashed border-border bg-muted/30 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-foreground">
            <Upload className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            <span>Punya Foto Label Kemasan? (Fallback Galeri / Kamera)</span>
          </div>
          <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
            Pilih Foto Kemasan
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoSelect}
            className="hidden"
            aria-label="Unggah foto label kemasan"
          />
        </div>
        {photoPreview ? (
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card p-2.5">
            <img
              src={photoPreview}
              alt="Preview label kemasan"
              className="h-14 w-14 rounded-lg border border-border object-cover"
            />
            <div className="min-w-0 flex-1 space-y-1">
              <p className="truncate text-xs font-bold text-foreground">{photoName}</p>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Cari nama produk dulu di kolom atas. Jika belum ada di cache, lanjutkan OCR kemasan penuh.
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <Button variant="primary" size="sm" to={user ? '/ingredient-scan' : '/login'}>
                {user ? 'Lanjut OCR Kemasan' : 'Login OTP utk OCR'}
              </Button>
              <button
                type="button"
                onClick={clearPhoto}
                aria-label="Hapus preview foto"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : (
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Fallback unggah foto standar untuk WebView TikTok/Instagram. Pratinjau diproses lokal (cache-first).
          </p>
        )}
      </div>

      <TurnstileWidget
        ref={turnstileRef}
        action={TURNSTILE_ACTIONS.COMPLIANCE_CHECK}
        onTokenChange={(tok) => {
          setCaptchaToken(tok)
          if (tok) setErrorMsg((prev) => (isTurnstileUiError(prev) ? null : prev))
        }}
        onWidgetError={(msg) =>
          setErrorMsg((prev) => (msg === null ? (isTurnstileUiError(prev) ? null : prev) : msg))
        }
      />

      {errorMsg && <Alert variant="danger" compact>{errorMsg}</Alert>}

      <Button
        variant="primary"
        size="lg"
        block
        loading={isChecking}
        disabled={isChecking || !canSubmit || (turnstileEnabled && !captchaToken)}
        iconLeft={<FlaskConical className="h-4 w-4" aria-hidden="true" />}
        onClick={() => void handleCheck()}
      >
        Cek Bentrok &amp; Batas PerBPOM
      </Button>

      {result && <ComplianceInciResults result={result} />}

      <p className="text-[11px] leading-relaxed text-muted-foreground">
        <strong>Catatan:</strong> {COMPLIANCE_DISCLAIMER_TEXT}
      </p>
    </div>
  )
}
