// src/components/compliance/ComplianceScriptTab.tsx
// Tab 1 PLG Workbench: Script compliance checker + optional AI Safe Rewrite (mobile auto-scroll, desktop split view, draft save).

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

const SCRIPT_DRAFT_STORAGE_KEY = 'skincluv_script_draft_v1'

function readSavedDraft(): string {
  try {
    if (typeof window === 'undefined') return ''
    const saved = window.sessionStorage?.getItem(SCRIPT_DRAFT_STORAGE_KEY) ?? ''
    if (saved) window.sessionStorage?.removeItem(SCRIPT_DRAFT_STORAGE_KEY)
    return saved.slice(0, COMPLIANCE_MAX_SCRIPT_CHARS)
  } catch {
    return ''
  }
}

function saveDraftForLogin(text: string): void {
  try {
    if (typeof window !== 'undefined' && text.trim()) {
      window.sessionStorage?.setItem(
        SCRIPT_DRAFT_STORAGE_KEY,
        text.slice(0, COMPLIANCE_MAX_SCRIPT_CHARS)
      )
    }
  } catch {
    // Abaikan jika browser membatasi sessionStorage
  }
}

export function ComplianceScriptTab() {
  const user = useAuthStore((state) => state.user)
  const [scriptText, setScriptText] = useState<string>(() => readSavedDraft())
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  const [isChecking, setIsChecking] = useState(false)
  const [isRewriting, setIsRewriting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [errorCode, setErrorCode] = useState<string | null>(null)
  const [result, setResult] = useState<ScriptComplianceResponse | null>(null)
  const [checkedText, setCheckedText] = useState('')
  const [rewriteRes, setRewriteRes] = useState<SafeRewriteResponse | null>(null)
  const [rewriteQuota, setRewriteQuota] = useState<ComplianceQuotaDto | null>(null)
  const turnstileRef = useRef<TurnstileWidgetHandle>(null)
  const resultsRef = useRef<HTMLDivElement>(null)
  const turnstileEnabled = isTurnstileEnabled()
  const requiresTurnstile = turnstileEnabled && !user

  const trimmedLength = scriptText.trim().length
  const isOverLimit = scriptText.length > COMPLIANCE_MAX_SCRIPT_CHARS
  const canRewriteLength = trimmedLength > 0 && trimmedLength <= COMPLIANCE_MAX_REWRITE_CHARS
  const isResultStale = Boolean(result && scriptText !== checkedText)
  const showUpgradeCta =
    errorCode === 'SAFE_REWRITE_QUOTA_EXCEEDED' || errorCode === 'PUBLIC_QUOTA_EXCEEDED'

  const scrollToResultsOnMobile = () => {
    window.requestAnimationFrame(() => {
      if (window.innerWidth < 1024) {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    })
  }

  const handleScriptChange = (nextText: string) => {
    setScriptText(nextText)
    if (errorMsg && !isTurnstileUiError(errorMsg)) {
      setErrorMsg(null)
      setErrorCode(null)
    }
  }

  const handleCheck = async () => {
    if (!trimmedLength) {
      setErrorMsg('Tempel skrip LIVE, caption, atau deskripsi produk dulu ya.')
      setErrorCode(null)
      return
    }
    if (isOverLimit || trimmedLength > COMPLIANCE_MAX_SCRIPT_CHARS) {
      setErrorMsg(
        `Panjang naskah maksimal ${COMPLIANCE_MAX_SCRIPT_CHARS.toLocaleString('id-ID')} karakter.`
      )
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
      const snapshotText = scriptText
      const outcome = await checkScriptCompliance({
        text: snapshotText,
        captchaToken: requiresTurnstile ? captchaToken : null,
      })
      if (!outcome.ok) {
        setErrorMsg(outcome.error.error)
        setErrorCode(outcome.error.code ?? null)
        return
      }
      setCheckedText(snapshotText)
      setResult(outcome.data)
      setRewriteRes(null)
      scrollToResultsOnMobile()
    } finally {
      if (requiresTurnstile) {
        turnstileRef.current?.reset()
        setCaptchaToken(null)
      }
      setIsChecking(false)
    }
  }

  const handleSafeRewrite = async () => {
    if (!user || !canRewriteLength) return
    setErrorMsg(null)
    setErrorCode(null)
    setIsRewriting(true)
    try {
      const outcome = await requestSafeScriptRewrite({ text: scriptText })
      if (!outcome.ok) {
        if (outcome.error.quota) setRewriteQuota(outcome.error.quota)
        setErrorMsg(outcome.error.error)
        setErrorCode(outcome.error.code ?? null)
        return
      }
      setRewriteRes(outcome.data)
      setRewriteQuota(outcome.data.quota)
    } finally {
      setIsRewriting(false)
    }
  }

  return (
    <div className={result ? 'grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start' : 'flex flex-col gap-4'}>
      <div className={result ? 'flex flex-col gap-4 lg:col-span-5' : 'flex flex-col gap-4'}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {SAMPLE_SCRIPTS.map((sample) => (
              <button
                key={sample.label}
                type="button"
                onClick={() => {
                  setScriptText(sample.text)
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
          <label htmlFor="compliance-script-input" className="text-xs font-bold text-foreground">
            Skrip LIVE, Caption, atau Deskripsi Produk
          </label>
          <Textarea
            id="compliance-script-input"
            value={scriptText}
            maxLength={COMPLIANCE_MAX_SCRIPT_CHARS}
            rows={result ? 7 : 5}
            onChange={(e) => handleScriptChange(e.target.value)}
            placeholder="Tempel skrip jualanmu di sini... Contoh: Serum ini ampuh menghilangkan jerawat dalam 3 hari, order via WA 0812..."
          />
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>Cek cepat aturan BPOM, TikTok &amp; Shopee</span>
            <span className={isOverLimit ? 'font-bold text-destructive tabular-nums' : 'tabular-nums'}>
              {scriptText.length.toLocaleString('id-ID')} /{' '}
              {COMPLIANCE_MAX_SCRIPT_CHARS.toLocaleString('id-ID')}
            </span>
          </div>
          {isOverLimit && (
            <p role="alert" className="text-xs font-semibold text-destructive">
              Panjang naskah maksimal {COMPLIANCE_MAX_SCRIPT_CHARS.toLocaleString('id-ID')} karakter.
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
          disabled={isChecking || !trimmedLength || isOverLimit}
          iconLeft={<ShieldAlert className="h-4 w-4" aria-hidden="true" />}
          onClick={() => void handleCheck()}
        >
          {isResultStale ? 'Cek Ulang Skrip' : 'Cek Skrip Gratis'}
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
          <ComplianceScriptResults
            scriptText={checkedText}
            result={result}
            isStale={isResultStale}
            isLoggedIn={Boolean(user)}
            canRewriteLength={canRewriteLength}
            isRewriting={isRewriting}
            rewriteRes={rewriteRes}
            rewriteQuota={rewriteQuota}
            onSafeRewrite={() => void handleSafeRewrite()}
            onBeforeLogin={() => saveDraftForLogin(scriptText)}
            onApplyRewrite={(rewritten) => {
              setScriptText(rewritten)
              setErrorMsg(null)
              setErrorCode(null)
            }}
          />
        </div>
      )}
    </div>
  )
}
