// src/components/auth/RegisterOtpVerifyStep.tsx
// Inline 6-8 digit signup OTP verification step so new users verify directly on /register without hitting 429 cooldown.

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, KeyRound, RotateCcw } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { TurnstileWidget, type TurnstileWidgetHandle } from '@/components/auth/TurnstileWidget'
import { Alert, Button, Field, Input } from '@/components/ui'
import {
  isValidOtpCode,
  mapAuthErrorMessage,
  mapSignupErrorMessage,
  normalizeAuthEmail,
  OTP_INBOX_HINT,
  OTP_MAX_LENGTH,
  OTP_MIN_LENGTH,
  RESEND_COOLDOWN_SECONDS,
  sanitizeOtpInput,
} from '@/utils/authOtp'
import {
  buildAuthCaptchaOption,
  CAPTCHA_REQUIRED_MSG,
  isTurnstileEnabled,
  isTurnstileUiError,
  TURNSTILE_ACTIONS,
} from '@/utils/turnstile'

interface RegisterOtpVerifyStepProps {
  email: string
  emailRedirectTo: string
  postAuthNext: string | null
  onVerified: () => void
  onBackToForm: () => void
}

export function RegisterOtpVerifyStep({
  email,
  emailRedirectTo,
  postAuthNext,
  onVerified,
  onBackToForm,
}: RegisterOtpVerifyStepProps) {
  const cleanEmail = normalizeAuthEmail(email)
  const [otpCode, setOtpCode] = useState('')
  const [isVerifying, setIsVerifying] = useState(false)
  const [isResending, setIsResending] = useState(false)
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN_SECONDS)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(
    `Kode verifikasi telah dikirim ke ${cleanEmail}. ${OTP_INBOX_HINT}`
  )
  const [showResendCaptcha, setShowResendCaptcha] = useState(false)
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  const turnstileRef = useRef<TurnstileWidgetHandle>(null)
  const submittingRef = useRef(false)
  const turnstileEnabled = isTurnstileEnabled()

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = window.setTimeout(() => setCooldown((prev) => Math.max(0, prev - 1)), 1000)
    return () => window.clearTimeout(timer)
  }, [cooldown])

  const handleVerify = async (e: FormEvent) => {
    e.preventDefault()
    if (submittingRef.current) return
    const cleanCode = sanitizeOtpInput(otpCode)
    if (!isValidOtpCode(cleanCode)) {
      setError(
        `Masukkan ${OTP_MIN_LENGTH}–${OTP_MAX_LENGTH} digit angka kode verifikasi dari emailmu ya.`
      )
      return
    }

    submittingRef.current = true
    setError(null)
    setIsVerifying(true)
    try {
      const primaryRes = await supabase.auth.verifyOtp({
        email: cleanEmail,
        token: cleanCode,
        type: 'signup',
      })

      if (!primaryRes.error) {
        onVerified()
        return
      }

      const fallbackRes = await supabase.auth.verifyOtp({
        email: cleanEmail,
        token: cleanCode,
        type: 'email',
      })

      if (!fallbackRes.error) {
        onVerified()
        return
      }

      const finalErr = fallbackRes.error ?? primaryRes.error
      setError(
        mapAuthErrorMessage(
          finalErr.message,
          'Kode verifikasi belum cocok atau sudah kedaluwarsa. Periksa kembali atau kirim ulang ya.'
        )
      )
    } catch (err: unknown) {
      setError(
        mapAuthErrorMessage(
          err instanceof Error ? err.message : null,
          'Gagal memeriksa kode verifikasi. Coba lagi sebentar ya.'
        )
      )
    } finally {
      submittingRef.current = false
      setIsVerifying(false)
    }
  }

  const handleResend = async () => {
    if (cooldown > 0 || isResending || submittingRef.current) return
    if (turnstileEnabled && !showResendCaptcha) {
      setShowResendCaptcha(true)
      setCaptchaToken(null)
      setError(null)
      return
    }
    if (turnstileEnabled && !captchaToken) {
      setError(CAPTCHA_REQUIRED_MSG)
      return
    }

    submittingRef.current = true
    setIsResending(true)
    setError(null)
    setNotice(null)
    try {
      const { error: resendErr } = await supabase.auth.resend({
        type: 'signup',
        email: cleanEmail,
        options: {
          emailRedirectTo,
          ...buildAuthCaptchaOption(captchaToken),
        },
      })
      if (resendErr) {
        setError(mapSignupErrorMessage(resendErr.message, resendErr.status))
        return
      }
      setShowResendCaptcha(false)
      setCooldown(RESEND_COOLDOWN_SECONDS)
      setNotice(`Kode verifikasi baru telah dikirim ke ${cleanEmail}. ${OTP_INBOX_HINT}`)
    } catch (err: unknown) {
      setError(
        mapAuthErrorMessage(
          err instanceof Error ? err.message : null,
          'Gagal mengirim ulang kode verifikasi. Coba lagi sebentar ya.'
        )
      )
    } finally {
      if (turnstileEnabled) {
        turnstileRef.current?.reset()
        setCaptchaToken(null)
      }
      submittingRef.current = false
      setIsResending(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col items-center text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-primary">
          <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
        </div>
        <h1 className="font-display text-xl font-extrabold text-foreground">Verifikasi Emailmu</h1>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          Masukkan kode verifikasi email (6–8 digit) yang dikirim ke{' '}
          <strong className="text-foreground">{cleanEmail}</strong> untuk mengaktifkan akun.
        </p>
      </div>

      {error && <Alert variant="danger" compact>{error}</Alert>}
      {notice && <Alert variant="success" compact>{notice}</Alert>}

      <form onSubmit={(e) => void handleVerify(e)} className="flex flex-col gap-4">
        <Field
          id="register-otp-code"
          label="Kode Verifikasi Email (6–8 Digit)"
          hint={OTP_INBOX_HINT}
        >
          <Input
            id="register-otp-code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            minLength={OTP_MIN_LENGTH}
            maxLength={OTP_MAX_LENGTH}
            value={otpCode}
            onChange={(e) => setOtpCode(sanitizeOtpInput(e.target.value))}
            placeholder="Masukkan 6–8 digit kode"
            leadingIcon={<KeyRound className="h-4 w-4" />}
            className="tracking-[0.24em] font-bold tabular-nums"
            required
          />
        </Field>

        <Button
          type="submit"
          variant="primary"
          size="md"
          block
          loading={isVerifying}
          disabled={isResending || !isValidOtpCode(otpCode)}
        >
          Verifikasi &amp; Aktifkan Akun
        </Button>
      </form>

      {showResendCaptcha && turnstileEnabled && (
        <div className="space-y-2 rounded-xl border border-border bg-muted/40 p-3">
          <p className="text-xs text-muted-foreground">
            Menyiapkan pengiriman ulang — klik <strong>Kirim ulang sekarang</strong> setelah siap.
          </p>
          <TurnstileWidget
            ref={turnstileRef}
            action={TURNSTILE_ACTIONS.SIGNUP}
            appearance="interaction-only"
            onTokenChange={(tok) => {
              setCaptchaToken(tok)
              if (tok) setError((prev) => (isTurnstileUiError(prev) ? null : prev))
            }}
            onWidgetError={(msg) =>
              setError((prev) => (msg === null ? (isTurnstileUiError(prev) ? null : prev) : msg))
            }
          />
        </div>
      )}

      <div className="flex items-center justify-between gap-2 text-xs">
        <button
          type="button"
          onClick={onBackToForm}
          className="cursor-pointer font-semibold text-muted-foreground hover:text-foreground"
        >
          Ganti email
        </button>
        <button
          type="button"
          disabled={cooldown > 0 || isResending || isVerifying || (showResendCaptcha && turnstileEnabled && !captchaToken)}
          onClick={() => void handleResend()}
          className="inline-flex cursor-pointer items-center gap-1 font-bold text-primary hover:underline disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="tabular-nums">
            {cooldown > 0
              ? `Kirim ulang (${cooldown}d)`
              : showResendCaptcha && turnstileEnabled
                ? 'Kirim ulang sekarang'
                : 'Kirim ulang kode'}
          </span>
        </button>
      </div>

      <p className="text-center text-xs text-muted-foreground">
        Sudah punya akun aktif?{' '}
        <Link
          to="/login"
          state={postAuthNext ? { from: postAuthNext } : undefined}
          className="rounded font-bold text-primary hover:underline"
        >
          Masuk di sini
        </Link>
      </p>
    </div>
  )
}
