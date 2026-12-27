// src/components/compliance/ComplianceScriptTab.tsx
// Tab 1 PLG Workbench: Deterministic Layer-0 script checker + optional AI Safe Rewrite (T1.1/T1.2/T1.5).

import { useRef, useState } from 'react'
import { ShieldAlert } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import {
  checkScriptCompliance,
  requestSafeScriptRewrite,
  type ComplianceQuotaDto,
  type SafeRewriteResponse,
  type ScriptComplianceResponse,
} from '@/lib/complianceApi'
import { TurnstileWidget, type TurnstileWidgetHandle } from '@/components/auth/TurnstileWidget'
import { Alert, Badge, Button, Textarea } from '@/components/ui'
import {
  COMPLIANCE_DISCLAIMER_TEXT,
  COMPLIANCE_MAX_REWRITE_CHARS,
  COMPLIANCE_MAX_SCRIPT_CHARS,
  SAMPLE_SCRIPTS,
} from '@/utils/complianceDisclaimer'
import {
  CAPTCHA_REQUIRED_MSG,
  isTurnstileEnabled,
  isTurnstileUiError,
  TURNSTILE_ACTIONS,
} from '@/utils/turnstile'
import { ComplianceScriptResults } from './ComplianceScriptResults'

export function ComplianceScriptTab() {
  const user = useAuthStore((state) => state.user)
  const [scriptText, setScriptText] = useState('')
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  const [isChecking, setIsChecking] = useState(false)
  const [isRewriting, setIsRewriting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [result, setResult] = useState<ScriptComplianceResponse | null>(null)
  const [checkedText, setCheckedText] = useState('')
  const [rewriteRes, setRewriteRes] = useState<SafeRewriteResponse | null>(null)
  const [rewriteQuota, setRewriteQuota] = useState<ComplianceQuotaDto | null>(null)
  const turnstileRef = useRef<TurnstileWidgetHandle>(null)
  const turnstileEnabled = isTurnstileEnabled()

  const trimmedLength = scriptText.trim().length
  const isOverLimit = scriptText.length > COMPLIANCE_MAX_SCRIPT_CHARS
  const canRewriteLength = trimmedLength > 0 && trimmedLength <= COMPLIANCE_MAX_REWRITE_CHARS

  const handleScriptChange = (nextText: string) => {
    setScriptText(nextText)
    if (result) setResult(null)
    if (rewriteRes) setRewriteRes(null)
    if (errorMsg && !isTurnstileUiError(errorMsg)) setErrorMsg(null)
  }

  const handleCheck = async () => {
    if (!trimmedLength) {
      setErrorMsg('Tempel naskah LIVE atau deskripsi produk terlebih dahulu.')
      return
    }
    if (isOverLimit || trimmedLength > COMPLIANCE_MAX_SCRIPT_CHARS) {
      setErrorMsg(`Panjang naskah maksimal ${COMPLIANCE_MAX_SCRIPT_CHARS.toLocaleString('id-ID')} karakter.`)
      return
    }
    if (turnstileEnabled && !captchaToken) {
      setErrorMsg(CAPTCHA_REQUIRED_MSG)
      return
    }

    setErrorMsg(null)
    setResult(null)
    setRewriteRes(null)
    setIsChecking(true)
    try {
      const snapshotText = scriptText
      const outcome = await checkScriptCompliance({ text: snapshotText, captchaToken })
      if (!outcome.ok) {
        setErrorMsg(outcome.error.error)
        return
      }
      setCheckedText(snapshotText)
      setResult(outcome.data)
    } finally {
      if (turnstileEnabled) {
        turnstileRef.current?.reset()
        setCaptchaToken(null)
      }
      setIsChecking(false)
    }
  }

  const handleSafeRewrite = async () => {
    if (!user || !canRewriteLength) return
    setErrorMsg(null)
    setIsRewriting(true)
    try {
      const outcome = await requestSafeScriptRewrite({ text: scriptText })
      if (!outcome.ok) {
        if (outcome.error.quota) setRewriteQuota(outcome.error.quota)
        setErrorMsg(outcome.error.error)
        return
      }
      setRewriteRes(outcome.data)
      setRewriteQuota(outcome.data.quota)
    } finally {
      setIsRewriting(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {SAMPLE_SCRIPTS.map((sample) => (
            <button
              key={sample.label}
              type="button"
              onClick={() => {
                setScriptText(sample.text)
                setResult(null)
                setRewriteRes(null)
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
        <label htmlFor="compliance-script-input" className="text-xs font-bold text-foreground">
          Naskah LIVE, Caption, atau Deskripsi Produk
        </label>
        <Textarea
          id="compliance-script-input"
          value={scriptText}
          maxLength={COMPLIANCE_MAX_SCRIPT_CHARS}
          rows={5}
          onChange={(e) => handleScriptChange(e.target.value)}
          placeholder="Contoh: Serum ini ampuh menghilangkan jerawat dalam 3 hari, order via WA 0812..."
        />
        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
          <span>Mesin deterministik 116 aturan regulasi (Rp 0 AI)</span>
          <span className={isOverLimit ? 'font-bold text-destructive tabular-nums' : 'tabular-nums'}>
            {scriptText.length.toLocaleString('id-ID')} / {COMPLIANCE_MAX_SCRIPT_CHARS.toLocaleString('id-ID')}
          </span>
        </div>
        {isOverLimit && (
          <p role="alert" className="text-xs font-semibold text-destructive">
            Panjang naskah melebihi batas maksimal {COMPLIANCE_MAX_SCRIPT_CHARS.toLocaleString('id-ID')} karakter. Kurangi teks sebelum memeriksa.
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
        disabled={isChecking || !trimmedLength || isOverLimit || (turnstileEnabled && !captchaToken)}
        iconLeft={<ShieldAlert className="h-4 w-4" aria-hidden="true" />}
        onClick={() => void handleCheck()}
      >
        Cek Kepatuhan Gratis
      </Button>

      {result && (
        <ComplianceScriptResults
          scriptText={checkedText}
          result={result}
          isLoggedIn={Boolean(user)}
          canRewriteLength={canRewriteLength}
          isRewriting={isRewriting}
          rewriteRes={rewriteRes}
          rewriteQuota={rewriteQuota}
          onSafeRewrite={() => void handleSafeRewrite()}
        />
      )}

      <p className="text-[11px] leading-relaxed text-muted-foreground">
        <strong>Catatan:</strong> {COMPLIANCE_DISCLAIMER_TEXT}
      </p>
    </div>
  )
}
