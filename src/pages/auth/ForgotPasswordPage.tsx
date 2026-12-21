// src/pages/auth/ForgotPasswordPage.tsx
// Halaman Permintaan Reset Password Resmi Supabase Auth — Tailwind CSS v4
// Kepatuhan: Invarian 21 & Anti-Enumeration Security Checklist

import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, Mail, ShieldCheck } from 'lucide-react'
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

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [cooldown, setCooldown] = useState(0)
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  const turnstileRef = useRef<TurnstileWidgetHandle>(null)
  const submittingRef = useRef(false)
  const turnstileEnabled = isTurnstileEnabled()

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = setTimeout(() => {
      setCooldown((prev) => Math.max(0, prev - 1))
    }, 1000)
    return () => clearTimeout(timer)
  }, [cooldown])

  const handleResetRequest = async (e: React.FormEvent | React.MouseEvent) => {
    e.preventDefault()
    if (submittingRef.current) return
    if (!email) {
      setError('Harap masukkan alamat email Anda.')
      return
    }
    if (turnstileEnabled && !captchaToken) {
      setError(CAPTCHA_REQUIRED_MSG)
      return
    }

    submittingRef.current = true
    setIsLoading(true)
    setError(null)

    try {
      const redirectUrl = `${window.location.origin}/auth/callback?type=recovery`
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: redirectUrl,
        ...buildAuthCaptchaOption(captchaToken),
      })

      if (resetError && isCaptchaAuthError(resetError.message)) {
        setError(CAPTCHA_FAILED_MSG)
        return
      }
      if (resetError) {
        console.warn('Supabase reset error:', resetError.message)
      }

      setSubmitted(true)
      setCooldown(60)
    } catch {
      setError('Terjadi kendala saat mengirim instruksi. Periksa koneksi Anda.')
    } finally {
      if (turnstileEnabled) {
        turnstileRef.current?.reset()
        setCaptchaToken(null)
      }
      submittingRef.current = false
      setIsLoading(false)
    }
  }

  return (
    <div className="flex flex-col">
      <div className="mb-3">
        <Link
          to="/login"
          className="inline-flex items-center gap-1 rounded text-xs font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Kembali ke Halaman Masuk</span>
        </Link>
      </div>

      <header className="mb-5 space-y-1">
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground">
          Lupa Kata Sandi?
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Masukkan alamat email akun Skincluv Anda. Kami akan mengirimkan tautan pemulihan kata
          sandi yang aman.
        </p>
      </header>

      {error && (
        <Alert variant="danger" compact className="mb-4">
          {error}
        </Alert>
      )}

      {submitted ? (
        <div className="flex flex-col items-center py-2 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-primary">
            <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="mb-2 text-base font-bold text-foreground">Instruksi Telah Dikirim</h2>
          <p className="mb-3 text-sm leading-relaxed text-muted-foreground">
            Jika alamat email <strong className="text-foreground">{email}</strong> terdaftar di
            sistem kami, Anda akan menerima tautan pemulihan kata sandi dalam beberapa menit.
          </p>

          <div className="mb-4 w-full rounded-xl border border-border bg-muted/50 p-3 text-left">
            <p className="text-xs leading-relaxed text-muted-foreground">
              Tidak menemukan email? Periksa folder <em>Spam</em> atau tab <em>Promosi</em> di kotak
              masuk Anda.
            </p>
          </div>

          {cooldown > 0 ? (
            <p className="text-xs tabular-nums text-muted-foreground">
              Kirim ulang tersedia dalam {cooldown} detik
            </p>
          ) : (
            <Button
              variant="outline"
              size="sm"
              loading={isLoading}
              onClick={
                turnstileEnabled
                  ? () => {
                      setError(null)
                      setSubmitted(false)
                    }
                  : handleResetRequest
              }
            >
              Kirim Ulang Tautan
            </Button>
          )}
        </div>
      ) : (
        <form onSubmit={handleResetRequest} className="flex flex-col gap-4">
          <Field id="forgot-email" label="Alamat Email Terdaftar">
            <Input
              id="forgot-email"
              type="email"
              required
              placeholder="nama@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              leadingIcon={<Mail className="h-4 w-4" />}
            />
          </Field>

          <TurnstileWidget
            ref={turnstileRef}
            action={TURNSTILE_ACTIONS.FORGOT_PASSWORD}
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
            disabled={turnstileEnabled && !captchaToken}
            className="mt-1"
          >
            Kirim Tautan Pemulihan
          </Button>
        </form>
      )}

      <div className="mt-5 flex items-center gap-1.5 text-[11px] leading-relaxed text-muted-foreground">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
        <span>Tautan pemulihan dilindungi enkripsi kriptografis (kedaluwarsa 1 jam)</span>
      </div>
    </div>
  )
}
