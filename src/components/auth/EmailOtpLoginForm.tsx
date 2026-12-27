// src/components/auth/EmailOtpLoginForm.tsx
// Adaptive 6-8 digit Email OTP sign-in form compatible with TikTok/Instagram WebView (Invariant 27).

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { KeyRound, Mail, RotateCcw } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { TurnstileWidget, type TurnstileWidgetHandle } from '@/components/auth/TurnstileWidget'
import { Alert, Button, Field, Input } from '@/components/ui'
import {
  isValidAuthEmail,
  isValidOtpCode,
  mapOtpSendErrorMessage,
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

interface EmailOtpLoginFormProps {
  allowCreateUser?: boolean
  disabled?: boolean
  onVerified: () => void
}

export function EmailOtpLoginForm({
  allowCreateUser = true,
  disabled = false,
  onVerified,
}: EmailOtpLoginFormProps) {
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [email, setEmail] = useState('')
  const [otpCode, setOtpCode] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [cooldown, setCooldown] = useState(0)
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  const [showResendCaptcha, setShowResendCaptcha] = useState(false)
  const turnstileRef = useRef<TurnstileWidgetHandle>(null)
  const submittingRef = useRef(false)
  const turnstileEnabled = isTurnstileEnabled()

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = window.setTimeout(() => setCooldown((prev) => Math.max(0, prev - 1)), 1000)
    return () => window.clearTimeout(timer)
  }, [cooldown])

  const handleTokenChange = (tok: string | null) => {
    setCaptchaToken(tok)
    if (tok) setError((prev) => (isTurnstileUiError(prev) ? null : prev))
  }

  const handleWidgetError = (msg: string | null) => {
    setError((prev) => (msg === null ? (isTurnstileUiError(prev) ? null : prev) : msg))
  }

  const sendOtpCode = async (targetEmail: string, isResend: boolean) => {
    if (submittingRef.current) return
    const cleanEmail = normalizeAuthEmail(targetEmail)
    if (!isValidAuthEmail(cleanEmail)) {
      setError('Masukkan alamat email yang valid terlebih dahulu.')
      return
    }
    if (!isResend && turnstileEnabled && !captchaToken) {
      setError(CAPTCHA_REQUIRED_MSG)
      return
    }
    if (isResend && turnstileEnabled && !captchaToken) {
      setShowResendCaptcha(true)
      setError('Selesaikan verifikasi keamanan di bawah terlebih dahulu untuk mengirim ulang kode.')
      return
    }

    submittingRef.current = true
    setError(null)
    setNotice(null)
    setIsLoading(true)
    try {
      const { error: otpErr } = await supabase.auth.signInWithOtp({
        email: cleanEmail,
        options: {
          shouldCreateUser: allowCreateUser,
          ...buildAuthCaptchaOption(captchaToken),
        },
      })
      if (otpErr) {
        setError(mapOtpSendErrorMessage(otpErr.message, otpErr.status, allowCreateUser))
        return
      }
      setEmail(cleanEmail)
      setStep('code')
      setShowResendCaptcha(false)
      setCooldown(RESEND_COOLDOWN_SECONDS)
      setNotice(`Kode OTP telah dikirim ke ${cleanEmail}. ${OTP_INBOX_HINT}`)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim kode OTP.')
    } finally {
      if (turnstileEnabled) {
        turnstileRef.current?.reset()
        setCaptchaToken(null)
      }
      submittingRef.current = false
      setIsLoading(false)
    }
  }

  const handleSendSubmit = (e: FormEvent) => {
    e.preventDefault()
    void sendOtpCode(email, false)
  }

  const handleResendClick = () => {
    if (cooldown > 0 || isLoading) return
    if (turnstileEnabled && !showResendCaptcha) {
      setShowResendCaptcha(true)
      setCaptchaToken(null)
      setError(null)
      return
    }
    void sendOtpCode(email, true)
  }

  const handleVerifySubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (submittingRef.current) return
    const cleanCode = sanitizeOtpInput(otpCode)
    if (!isValidOtpCode(cleanCode)) {
      setError(`Masukkan ${OTP_MIN_LENGTH}–${OTP_MAX_LENGTH} digit angka kode OTP dari email Anda.`)
      return
    }

    submittingRef.current = true
    setError(null)
    setIsLoading(true)
    try {
      const { error: verifyErr } = await supabase.auth.verifyOtp({
        email: normalizeAuthEmail(email),
        token: cleanCode,
        type: 'email',
      })
      if (verifyErr) {
        const lower = verifyErr.message?.toLowerCase() ?? ''
        setError(
          lower.includes('expired') || lower.includes('invalid')
            ? 'Kode OTP salah atau sudah kedaluwarsa. Periksa kembali atau kirim ulang kode.'
            : verifyErr.message
        )
        return
      }
      onVerified()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal memverifikasi kode OTP.')
    } finally {
      submittingRef.current = false
      setIsLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-3.5">
      {error && <Alert variant="danger" compact>{error}</Alert>}
      {notice && <Alert variant="success" compact>{notice}</Alert>}

      {step === 'email' ? (
        <form onSubmit={handleSendSubmit} className="flex flex-col gap-4">
          <Field
            id="otp-login-email"
            label="Email"
            hint={
              allowCreateUser
                ? 'Kami mengirim kode OTP 6–8 digit tanpa tautan yang terputus di WebView TikTok/IG.'
                : 'Masukkan email staf terdaftar. Kode OTP 6–8 digit hanya dikirim ke akun internal.'
            }
          >
            <Input
              id="otp-login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              autoComplete="email"
              leadingIcon={<Mail className="h-4 w-4" />}
              required
            />
          </Field>

          <TurnstileWidget
            ref={turnstileRef}
            action={TURNSTILE_ACTIONS.LOGIN}
            onTokenChange={handleTokenChange}
            onWidgetError={handleWidgetError}
          />

          <Button type="submit" variant="primary" size="md" block loading={isLoading} disabled={disabled || (turnstileEnabled && !captchaToken)}>
            Kirim Kode OTP
          </Button>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            {allowCreateUser
              ? 'Pengguna baru akan otomatis dibuatkan akun dan diminta konfirmasi usia minimal 18 tahun setelah verifikasi (PP 33/2026).'
              : 'Akses khusus tim internal Skincluv dengan akun terdaftar dan otorisasi RBAC aktif.'}
          </p>
        </form>
      ) : (
        <form onSubmit={(e) => void handleVerifySubmit(e)} className="flex flex-col gap-4">
          <Field id="otp-login-code" label="Kode OTP (6–8 Digit)" hint={`Dikirim ke ${email}. ${OTP_INBOX_HINT}`}>
            <Input
              id="otp-login-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              minLength={OTP_MIN_LENGTH}
              maxLength={OTP_MAX_LENGTH}
              value={otpCode}
              onChange={(e) => setOtpCode(sanitizeOtpInput(e.target.value))}
              placeholder="Masukkan 6–8 digit"
              leadingIcon={<KeyRound className="h-4 w-4" />}
              className="tracking-[0.24em] font-bold tabular-nums"
              required
            />
          </Field>

          <Button type="submit" variant="primary" size="md" block loading={isLoading} disabled={disabled || !isValidOtpCode(otpCode)}>
            Verifikasi &amp; Masuk
          </Button>

          {showResendCaptcha && turnstileEnabled && (
            <div className="space-y-2 rounded-xl border border-border bg-muted/40 p-3">
              <p className="text-xs text-muted-foreground">
                Selesaikan verifikasi keamanan berikut lalu klik <strong>Kirim ulang sekarang</strong>.
              </p>
              <TurnstileWidget
                ref={turnstileRef}
                action={TURNSTILE_ACTIONS.LOGIN}
                onTokenChange={handleTokenChange}
                onWidgetError={handleWidgetError}
              />
            </div>
          )}

          <div className="flex items-center justify-between gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                setStep('email')
                setOtpCode('')
                setShowResendCaptcha(false)
                setCaptchaToken(null)
                setNotice(null)
                setError(null)
              }}
              className="cursor-pointer font-semibold text-muted-foreground hover:text-foreground"
            >
              Ganti email
            </button>
            <button
              type="button"
              disabled={cooldown > 0 || isLoading || (showResendCaptcha && turnstileEnabled && !captchaToken)}
              onClick={handleResendClick}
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
        </form>
      )}
    </div>
  )
}
