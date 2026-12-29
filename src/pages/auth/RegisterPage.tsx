// src/pages/auth/RegisterPage.tsx
// Halaman Pendaftaran Akun Skincluv — Konfirmasi Password, Verifikasi OTP Inline 6-8 Digit, Age Gate 18+ (Invarian 24).
import { useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Eye, EyeOff, Lock, Mail, ShieldCheck, User } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { getDefaultAuthenticatedPath } from '@/utils/appSurface'
import {
  isAlreadyRegisteredError,
  isGoogleOAuthEnabled,
  isValidAuthEmail,
  mapAuthErrorMessage,
  mapSignupErrorMessage,
  normalizeAuthEmail,
} from '@/utils/authOtp'
import { resolveCheckoutPlanParam } from '@/utils/tripayHelpers'
import { TurnstileWidget, type TurnstileWidgetHandle } from '@/components/auth/TurnstileWidget'
import { AgeGateCheckbox } from '@/components/auth/AgeGateCheckbox'
import { RegisterOtpVerifyStep } from '@/components/auth/RegisterOtpVerifyStep'
import { Alert, Button, Field, Input } from '@/components/ui'
import { markPendingAgeGateConsent } from '@/utils/ageGate'
import {
  buildAuthCaptchaOption, CAPTCHA_REQUIRED_MSG,
  isTurnstileEnabled, isTurnstileUiError, TURNSTILE_ACTIONS,
} from '@/utils/turnstile'

function GoogleMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 18 18" aria-hidden="true" className="text-foreground">
      <path fill="currentColor" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.9c1.7-1.56 2.7-3.87 2.7-6.62zM9 18c2.43 0 4.47-.8 5.96-2.18l-2.9-2.26c-.8.54-1.84.86-3.06.86-2.35 0-4.34-1.59-5.05-3.72H.96v2.33A9 9 0 0 0 9 18zM3.95 10.7A5.4 5.4 0 0 1 3.67 9c0-.59.1-1.17.28-1.7V4.97H.96A9 9 0 0 0 0 9c0 1.45.35 2.83.96 4.03l2.99-2.33zM9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.46.89 11.43 0 9 0A9 9 0 0 0 .96 4.97l2.99 2.33C4.66 5.17 6.65 3.58 9 3.58z" />
    </svg>
  )
}

export default function RegisterPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const selectedPlan = resolveCheckoutPlanParam(searchParams.get('plan'))
  const postAuthNext = selectedPlan ? `/checkout?plan=${selectedPlan.tierSlug}` : null
  const showGoogleOAuth = isGoogleOAuthEnabled()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [ageVerified, setAgeVerified] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pendingVerifyEmail, setPendingVerifyEmail] = useState<string | null>(null)
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  const turnstileRef = useRef<TurnstileWidgetHandle>(null)
  const submittingRef = useRef(false)
  const turnstileEnabled = isTurnstileEnabled()

  const buildSignupRedirectTo = () =>
    postAuthNext
      ? `${window.location.origin}/auth/callback?type=signup&next=${encodeURIComponent(postAuthNext)}`
      : `${window.location.origin}/auth/callback?type=signup`

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submittingRef.current) return
    setError(null)
    const cleanEmail = normalizeAuthEmail(email)
    if (!ageVerified) {
      setError('Centang dulu konfirmasi usia minimal 18 tahun di bawah ya.')
      return
    }
    if (!isValidAuthEmail(cleanEmail)) {
      setError('Format email belum tepat. Periksa kembali penulisan emailmu ya.')
      return
    }
    if (password.length < 8) {
      setError('Kata sandi minimal 8 karakter ya.')
      return
    }
    if (password !== confirmPassword) {
      setError('Konfirmasi kata sandi belum sama dengan kata sandi di atas.')
      return
    }
    if (turnstileEnabled && !captchaToken) {
      setError(CAPTCHA_REQUIRED_MSG)
      return
    }
    submittingRef.current = true
    setIsLoading(true)
    try {
      const emailRedirectTo = buildSignupRedirectTo()
      const { data, error: signupErr } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: { full_name: fullName.trim(), age_verified_18_plus: true },
          emailRedirectTo,
          ...buildAuthCaptchaOption(captchaToken),
        },
      })
      if (signupErr) {
        if (isAlreadyRegisteredError(signupErr.message)) {
          setError('Email ini sudah terdaftar. Langsung masuk di halaman Login atau pakai Lupa kata sandi ya.')
        } else {
          setError(mapSignupErrorMessage(signupErr.message, signupErr.status))
        }
        return
      }
      if (data.session) {
        navigate(postAuthNext ?? getDefaultAuthenticatedPath(), { replace: true })
        return
      }
      setEmail(cleanEmail)
      setPendingVerifyEmail(cleanEmail)
    } catch (err: unknown) {
      setError(
        mapAuthErrorMessage(
          err instanceof Error ? err.message : null,
          'Belum berhasil membuat akun. Coba lagi sebentar ya.'
        )
      )
    } finally {
      if (turnstileEnabled) {
        turnstileRef.current?.reset()
        setCaptchaToken(null)
      }
      submittingRef.current = false
      setIsLoading(false)
    }
  }

  const handleGoogleRegister = async () => {
    if (!ageVerified) {
      setError('Centang konfirmasi usia minimal 18 tahun terlebih dahulu sebelum daftar dengan Google.')
      return
    }
    markPendingAgeGateConsent()
    setGoogleLoading(true)
    setError(null)
    try {
      const origin = window.location.origin
      const redirectTo = postAuthNext
        ? `${origin}/auth/callback?next=${encodeURIComponent(postAuthNext)}`
        : `${origin}/auth/callback`
      const { error: oauthErr } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } })
      if (oauthErr) {
        setError(mapAuthErrorMessage(oauthErr.message, 'Belum berhasil daftar lewat Google. Coba lagi ya.'))
        setGoogleLoading(false)
      }
    } catch (err: unknown) {
      setError(
        mapAuthErrorMessage(
          err instanceof Error ? err.message : null,
          'Belum bisa terhubung ke Google. Coba daftar pakai email di bawah ya.'
        )
      )
      setGoogleLoading(false)
    }
  }

  if (pendingVerifyEmail) {
    return (
      <RegisterOtpVerifyStep
        email={pendingVerifyEmail}
        emailRedirectTo={buildSignupRedirectTo()}
        postAuthNext={postAuthNext}
        onVerified={() => navigate(postAuthNext ?? getDefaultAuthenticatedPath(), { replace: true })}
        onBackToForm={() => {
          setPendingVerifyEmail(null)
          setError(null)
        }}
      />
    )
  }

  return (
    <div className="flex flex-col">
      <header className="mb-5 space-y-1">
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground">Buat Akun Skincluv</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Daftar gratis untuk simpan kuota cek skrip aman tayang dan pakai fitur tulis ulang otomatis.
        </p>
      </header>
      {error && <Alert variant="danger" compact className="mb-4">{error}</Alert>}
      {showGoogleOAuth && (
        <>
          <Button variant="outline" size="md" block loading={googleLoading} disabled={isLoading || !ageVerified} iconLeft={<GoogleMark />} onClick={handleGoogleRegister}>
            Daftar dengan Google
          </Button>
          <div className="my-4 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" aria-hidden="true" />
            <span>atau dengan email</span>
            <span className="h-px flex-1 bg-border" aria-hidden="true" />
          </div>
        </>
      )}
      <div className="mb-4 flex items-center gap-1.5 text-xs text-muted-foreground">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
        <span>Privasi data terlindungi penuh (UU PDP &amp; PP 33/2026)</span>
      </div>
      <form onSubmit={handleRegister} className="flex flex-col gap-4">
        <Field id="register-full-name" label="Nama Lengkap">
          <Input id="register-full-name" type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Nama lengkap Anda" autoComplete="name" leadingIcon={<User className="h-4 w-4" />} required />
        </Field>
        <Field id="register-email" label="Email">
          <Input id="register-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com" autoComplete="email" leadingIcon={<Mail className="h-4 w-4" />} required />
        </Field>
        <Field id="register-password" label="Password">
          <Input
            id="register-password"
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimal 8 karakter"
            autoComplete="new-password"
            leadingIcon={<Lock className="h-4 w-4" />}
            trailingIcon={
              <button type="button" onClick={() => setShowPassword((prev) => !prev)} className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}>
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            }
            required
          />
        </Field>
        <Field id="register-confirm-password" label="Konfirmasi Password">
          <Input
            id="register-confirm-password"
            type={showConfirmPassword ? 'text' : 'password'}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Ulangi password Anda"
            autoComplete="new-password"
            leadingIcon={<Lock className="h-4 w-4" />}
            trailingIcon={
              <button type="button" onClick={() => setShowConfirmPassword((prev) => !prev)} className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label={showConfirmPassword ? 'Sembunyikan konfirmasi password' : 'Lihat konfirmasi password'}>
                {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            }
            required
          />
        </Field>
        <TurnstileWidget
          ref={turnstileRef}
          action={TURNSTILE_ACTIONS.SIGNUP}
          appearance="interaction-only"
          onTokenChange={(tok) => {
            setCaptchaToken(tok)
            if (tok) setError((prev) => (isTurnstileUiError(prev) ? null : prev))
          }}
          onWidgetError={(msg) => setError((prev) => (msg === null ? (isTurnstileUiError(prev) ? null : prev) : msg))}
        />
        <div className="space-y-1.5">
          <AgeGateCheckbox
            id="register-age-gate-18"
            checked={ageVerified}
            onChange={(checked) => {
              setAgeVerified(checked)
              if (checked) setError((prev) => (prev?.includes('18 tahun') ? null : prev))
            }}
            disabled={isLoading || googleLoading}
          />
          {!ageVerified && (
            <p className="text-[11px] text-muted-foreground">
              Centang konfirmasi usia minimal 18 tahun di atas untuk mengaktifkan tombol daftar.
            </p>
          )}
        </div>
        <Button type="submit" variant="primary" size="md" block loading={isLoading} disabled={googleLoading} className="mt-1">
          Buat Akun Baru
        </Button>
      </form>
      <div className="mt-5 space-y-2.5 text-center">
        <p className="text-xs text-muted-foreground">
          Sudah punya akun?{' '}
          <Link to="/login" state={postAuthNext ? { from: postAuthNext } : undefined} className="rounded font-bold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            Masuk di sini
          </Link>
        </p>
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Dengan mendaftar, Anda menyetujui <Link to="/terms" className="underline hover:text-foreground">Syarat Layanan</Link> dan <Link to="/privacy" className="underline hover:text-foreground">Kebijakan Privasi</Link>.
        </p>
      </div>
    </div>
  )
}
