// src/components/compliance/ComplianceInciTab.tsx
// Tab 2 PLG Workbench: Skincare ingredient conflict & PerBPOM 25/2025 checker (mobile auto-scroll, desktop split view).

import { useRef, useState } from 'react'
import { FlaskConical, Search } from 'lucide-react'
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
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  const [isChecking, setIsChecking] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [errorCode, setErrorCode] = useState<string | null>(null)
  const [result, setResult] = useState<InciComplianceResponse | null>(null)
  const [checkedSnapshot, setCheckedSnapshot] = useState({ productQuery: '', inciText: '' })
  const turnstileRef = useRef<TurnstileWidgetHandle>(null)
  const resultsRef = useRef<HTMLDivElement>(null)
  const turnstileEnabled = isTurnstileEnabled()
  const requiresTurnstile = turnstileEnabled && !user

  const isOverLimit = inciText.length > COMPLIANCE_MAX_INCI_CHARS
  const canSubmit = (inciText.trim().length > 0 || productQuery.trim().length >= 2) && !isOverLimit
  const isResultStale = Boolean(
    result &&
      (productQuery !== checkedSnapshot.productQuery || inciText !== checkedSnapshot.inciText)
  )
  const showUpgradeCta = errorCode === 'PUBLIC_QUOTA_EXCEEDED'

  const scrollToResultsOnMobile = () => {
    window.requestAnimationFrame(() => {
      if (window.innerWidth < 1024) {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    })
  }

  const handleProductQueryChange = (nextVal: string) => {
    setProductQuery(nextVal)
    if (errorMsg && !isTurnstileUiError(errorMsg)) {
      setErrorMsg(null)
      setErrorCode(null)
    }
  }

  const handleInciTextChange = (nextVal: string) => {
    setInciText(nextVal)
    if (errorMsg && !isTurnstileUiError(errorMsg)) {
      setErrorMsg(null)
      setErrorCode(null)
    }
  }

  const handleCheck = async () => {
    if (isOverLimit || inciText.trim().length > COMPLIANCE_MAX_INCI_CHARS) {
      setErrorMsg(
        `Daftar bahan terlalu panjang (maksimal ${COMPLIANCE_MAX_INCI_CHARS.toLocaleString('id-ID')} karakter).`
      )
      setErrorCode(null)
      return
    }
    if (!canSubmit) {
      setErrorMsg('Ketik nama produk atau tempel daftar bahan skincare dulu ya.')
      setErrorCode(null)
      return
    }
    if (requiresTurnstile && !captchaToken) {
      setErrorMsg(CAPTCHA_REQUIRED_MSG)
      setErrorCode(null)
      return
    }

    setErrorMsg(null)
    setErrorCode(null)
    setIsChecking(true)
    try {
      const snapQuery = productQuery
      const snapInci = inciText
      const outcome = await checkInciCompliance({
        inciText: snapInci,
        productQuery: snapQuery,
        captchaToken: requiresTurnstile ? captchaToken : null,
      })
      if (!outcome.ok) {
        setErrorMsg(outcome.error.error)
        setErrorCode(outcome.error.code ?? null)
        return
      }
      setCheckedSnapshot({ productQuery: snapQuery, inciText: snapInci })
      setResult(outcome.data)
      scrollToResultsOnMobile()
    } finally {
      if (requiresTurnstile) {
        turnstileRef.current?.reset()
        setCaptchaToken(null)
      }
      setIsChecking(false)
    }
  }

  return (
    <div className={result ? 'grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start' : 'flex flex-col gap-4'}>
      <div className={result ? 'flex flex-col gap-4 lg:col-span-5' : 'flex flex-col gap-4'}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {SAMPLE_INCI_LISTS.map((sample) => (
              <button
                key={sample.label}
                type="button"
                onClick={() => {
                  setInciText(sample.text)
                  setErrorMsg(null)
                  setErrorCode(null)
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
            Cari Nama Produk
          </label>
          <Input
            id="inci-product-query"
            type="text"
            value={productQuery}
            maxLength={160}
            onChange={(e) => handleProductQueryChange(e.target.value)}
            placeholder="Ketik nama produk atau merek skincare..."
            leadingIcon={<Search className="h-4 w-4" />}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="inci-text-input" className="text-xs font-bold text-foreground">
            Daftar Bahan Skincare (dari Kemasan)
          </label>
          <Textarea
            id="inci-text-input"
            value={inciText}
            maxLength={COMPLIANCE_MAX_INCI_CHARS}
            rows={result ? 5 : 4}
            onChange={(e) => handleInciTextChange(e.target.value)}
            placeholder="Contoh: Aqua, Glycerin, Retinol, Glycolic Acid, Salicylic Acid 4%, Phenoxyethanol"
          />
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>Cek bentrok bahan aktif &amp; batas aman BPOM</span>
            <span className={isOverLimit ? 'font-bold text-destructive tabular-nums' : 'tabular-nums'}>
              {inciText.length.toLocaleString('id-ID')} /{' '}
              {COMPLIANCE_MAX_INCI_CHARS.toLocaleString('id-ID')}
            </span>
          </div>
          {isOverLimit && (
            <p role="alert" className="text-xs font-semibold text-destructive">
              Daftar bahan maksimal {COMPLIANCE_MAX_INCI_CHARS.toLocaleString('id-ID')} karakter.
              Kurangi teks dulu ya sebelum cek.
            </p>
          )}
        </div>

        {requiresTurnstile && (
          <TurnstileWidget
            ref={turnstileRef}
            action={TURNSTILE_ACTIONS.COMPLIANCE_CHECK}
            appearance="interaction-only"
            onTokenChange={(tok) => {
              setCaptchaToken(tok)
              if (tok) setErrorMsg((prev) => (isTurnstileUiError(prev) ? null : prev))
            }}
            onWidgetError={(msg) =>
              setErrorMsg((prev) => (msg === null ? (isTurnstileUiError(prev) ? null : prev) : msg))
            }
          />
        )}

        {errorMsg && (
          <Alert variant="danger" compact>
            <div className="flex flex-col gap-2">
              <span>{errorMsg}</span>
              {showUpgradeCta && (
                <div>
                  <Button variant="outline" size="sm" to="/paket">
                    Lihat Pilihan Paket
                  </Button>
                </div>
              )}
            </div>
          </Alert>
        )}

        <Button
          variant="primary"
          size="lg"
          block
          loading={isChecking}
          disabled={isChecking || !canSubmit}
          iconLeft={<FlaskConical className="h-4 w-4" aria-hidden="true" />}
          onClick={() => void handleCheck()}
        >
          {isResultStale ? 'Cek Ulang Bahan' : 'Cek Bahan Skincare'}
        </Button>

        <p className="text-[11px] leading-relaxed text-muted-foreground">
          <strong>Catatan:</strong> {COMPLIANCE_DISCLAIMER_TEXT}
        </p>
      </div>

      {result && (
        <div
          ref={resultsRef}
          className="scroll-mt-20 lg:col-span-7 lg:border-l lg:border-border lg:pl-6"
        >
          <ComplianceInciResults result={result} isStale={isResultStale} />
        </div>
      )}
    </div>
  )
}
