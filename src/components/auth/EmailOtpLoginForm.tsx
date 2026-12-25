// src/components/auth/EmailOtpLoginForm.tsx
// Primary 6-digit Email OTP sign-in form compatible with TikTok/Instagram WebView (Invariant 27).

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { KeyRound, Mail, RotateCcw } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { TurnstileWidget, type TurnstileWidgetHandle } from '@/components/auth/TurnstileWidget'
import { Alert, Button, Field, Input } from '@/components/ui'
import {
  buildAuthCaptchaOption,
  CAPTCHA_FAILED_MSG,
  CAPTCHA_REQUIRED_MSG,
  isCaptchaAuthError,
  isTurnstileEnabled,
  isTurnstileUiError,
  TURNSTILE_ACTIONS,
} from '@/utils/turnstile'

const OTP_LENGTH = 6
const RESEND_COOLDOWN_SECONDS = 60

interface EmailOtpLoginFormProps {
  disabled?: boolean
  onVerified: () => void
}

export function EmailOtpLoginForm({ disabled = false, onVerified }: EmailOtpLoginFormProps) {
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [email, setEmail] = useState('')
  const [otpCode, setOtpCode] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [cooldown, setCooldown] = useState(0)
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  const turnstileRef = useRef<TurnstileWidgetHandle>(null)
  const submittingRef = useRef(false)
  const turnstileEnabled = isTurnstileEnabled()

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = window.setTimeout(() => setCooldown((prev) => Math.max(0, prev - 1)), 1000)
    return () => window.clearTimeout(timer)
  }, [cooldown])

  const sendOtpCode = async (targetEmail: string, isResend: boolean) => {
    if (submittingRef.current) return
    const cleanEmail = targetEmail.trim().toLowerCase()
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Masukkan alamat email yang valid terlebih dahulu.')
      return
    }
    if (!isResend && turnstileEnabled && !captchaToken) {
      setError(CAPTCHA_REQUIRED_MSG)
      return
    }
    if (isResend && turnstileEnabled && !captchaToken) {
      setError('Selesaikan verifikasi keamanan terlebih dahulu sebelum kirim ulang kode.')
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
          shouldCreateUser: true,
          ...buildAuthCaptchaOption(captchaToken),
        },
      })

      if (otpErr) {
        const lower = otpErr.message?.toLowerCase() ?? ''
        if (isCaptchaAuthError(otpErr.message)) {
          setError(CAPTCHA_FAILED_MSG)
        } else if (lower.includes('rate limit') || lower.includes('too many') || lower.includes('security purposes')) {
          setError('Terlalu cepat meminta kode. Tunggu sebentar lalu coba kirim ulang.')
        } else {
          setError(`Gagal mengirim kode OTP: ${otpErr.message}`)
        }
        return
      }

      setEmail(cleanEmail)
      setStep('code')
      setCooldown(RESEND_COOLDOWN_SECONDS)
      setNotice(
        `Kode OTP 6 digit telah dikirim ke ${cleanEmail}. Periksa kotak masuk atau folder spam.`
      )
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

  const handleVerifySubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (submittingRef.current) return
    const cleanCode = otpCode.replace(/\D/g, '').slice(0, OTP_LENGTH)
    if (cleanCode.length !== OTP_LENGTH) {
      setError('Masukkan tepat 6 digit angka kode OTP dari email Anda.')
      return
    }

    submittingRef.current = true
    setError(null)
    setIsLoading(true)

    try {
      const { error: verifyErr } = await supabase.auth.verifyOtp({
        email: email.trim().toLowerCase(),
        token: cleanCode,
        type: 'email',
      })

      if (verifyErr) {
        const lower = verifyErr.message?.toLowerCase() ?? ''
        if (lower.includes('expired') || lower.includes('invalid')) {
          setError('Kode OTP salah atau sudah kedaluwarsa. Periksa kembali atau kirim ulang kode.')
        } else {
          setError(verifyErr.message)
        }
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
      {error && (
        <Alert variant="danger" compact>
          {error}
        </Alert>
      )}
      {notice && (
        <Alert variant="success" compact>
          {notice}
        </Alert>
      )}

      {step === 'email' ? (
        <form onSubmit={handleSendSubmit} className="flex flex-col gap-4">
          <Field
            id="otp-login-email"
            label="Email"
            hint="Kami mengirim 6 digit kode angka tanpa tautan yang terputus di WebView TikTok/IG."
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
            onTokenChange={(tok) => {
              setCaptchaToken(tok)
              if (tok) setError((prev) => (isTurnstileUiError(prev) ? null : prev))
            }}
            onWidgetError={(msg) =>
              setError((prev) => (msg === null ? (isTurnstileUiError(prev) ? null : prev) : msg))
            }
          />

          <Button
            type="submit"
            variant="primary"
            size="md"
            block
            loading={isLoading}
            disabled={disabled || (turnstileEnabled && !captchaToken)}
          >
            Kirim Kode OTP 6 Digit
          </Button>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Pengguna baru akan otomatis dibuatkan akun dan diminta konfirmasi usia minimal 18 tahun
            setelah verifikasi (PP 33/2026).
          </p>
        </form>
      ) : (
        <form onSubmit={(e) => void handleVerifySubmit(e)} className="flex flex-col gap-4">
          <Field
            id="otp-login-code"
            label="Kode OTP 6 Digit"
            hint={`Dikirim ke ${email}`}
          >
            <Input
              id="otp-login-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={OTP_LENGTH}
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, OTP_LENGTH))}
              placeholder="123456"
              leadingIcon={<KeyRound className="h-4 w-4" />}
              className="tracking-[0.28em] font-bold tabular-nums"
              required
            />
          </Field>

          <Button
            type="submit"
            variant="primary"
            size="md"
            block
            loading={isLoading}
            disabled={disabled || otpCode.length !== OTP_LENGTH}
          >
            Verifikasi &amp; Masuk
          </Button>

          {turnstileEnabled && (
            <TurnstileWidget
              ref={turnstileRef}
              action={TURNSTILE_ACTIONS.LOGIN}
              onTokenChange={(tok) => {
                setCaptchaToken(tok)
                if (tok) setError((prev) => (isTurnstileUiError(prev) ? null : prev))
              }}
              onWidgetError={(msg) =>
                setError((prev) => (msg === null ? (isTurnstileUiError(prev) ? null : prev) : msg))
              }
            />
          )}

          <div className="flex items-center justify-between gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                setStep('email')
                setOtpCode('')
                setNotice(null)
                setError(null)
              }}
              className="cursor-pointer font-semibold text-muted-foreground hover:text-foreground"
            >
              Ganti email
            </button>
            <button
              type="button"
              disabled={cooldown > 0 || isLoading || (turnstileEnabled && !captchaToken)}
              onClick={() => void sendOtpCode(email, true)}
              className="inline-flex cursor-pointer items-center gap-1 font-bold text-primary hover:underline disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="tabular-nums">
                {cooldown > 0 ? `Kirim ulang (${cooldown}d)` : 'Kirim ulang kode'}
              </span>
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
