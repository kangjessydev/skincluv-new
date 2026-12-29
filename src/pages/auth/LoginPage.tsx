// src/pages/auth/LoginPage.tsx
// Halaman Masuk Akun Skincluv — OTP Email Adaptif 6-8 Digit (WebView Safe, Invarian 27) + Password + Opsional Google OAuth.

import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, KeyRound, Lock, Mail, ShieldCheck } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import { getDefaultAuthenticatedPath, isAdminOnlySurface } from '@/utils/appSurface'
import { isGoogleOAuthEnabled, mapAuthErrorMessage, normalizeAuthEmail } from '@/utils/authOtp'
import { detectInAppBrowser } from '@/utils/webviewDetector'
import { EmailOtpLoginForm } from '@/components/auth/EmailOtpLoginForm'
import { TurnstileWidget, type TurnstileWidgetHandle } from '@/components/auth/TurnstileWidget'
import { Alert, Button, Field, Input, Tabs, TabsPanel } from '@/components/ui'
import {
  buildAuthCaptchaOption,
  CAPTCHA_FAILED_MSG,
  CAPTCHA_REQUIRED_MSG,
  isCaptchaAuthError,
  isTurnstileEnabled,
  isTurnstileUiError,
  TURNSTILE_ACTIONS,
} from '@/utils/turnstile'

const DISALLOWED_NEXT = [
  '/', '/dashboard', '/admin', '/auth/callback', '/login', '/register', '/forgot-password',
]

function GoogleMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 18 18" aria-hidden="true" className="text-foreground">
      <path fill="currentColor" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.9c1.7-1.56 2.7-3.87 2.7-6.62zM9 18c2.43 0 4.47-.8 5.96-2.18l-2.9-2.26c-.8.54-1.84.86-3.06.86-2.35 0-4.34-1.59-5.05-3.72H.96v2.33A9 9 0 0 0 9 18zM3.95 10.7A5.4 5.4 0 0 1 3.67 9c0-.59.1-1.17.28-1.7V4.97H.96A9 9 0 0 0 0 9c0 1.45.35 2.83.96 4.03l2.99-2.33zM9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.46.89 11.43 0 9 0A9 9 0 0 0 .96 4.97l2.99 2.33C4.66 5.17 6.65 3.58 9 3.58z" />
    </svg>
  )
}

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const isAdminSurface = isAdminOnlySurface()
  const showGoogleOAuth = isGoogleOAuthEnabled() && !isAdminSurface
  const defaultAuthedPath = getDefaultAuthenticatedPath()
  const from = (location.state as { from?: string })?.from || defaultAuthedPath
  const { user, isLoading: isAuthLoading } = useAuthStore()
  const webView = useMemo(() => detectInAppBrowser(), [])
  const targetPath = from === '/' ? defaultAuthedPath : from

  useEffect(() => {
    if (user && !isAuthLoading) navigate(targetPath, { replace: true })
  }, [user, isAuthLoading, targetPath, navigate])

  const [authTab, setAuthTab] = useState<'otp' | 'password'>(() =>
    isAdminSurface ? 'password' : 'otp'
  )
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  const turnstileRef = useRef<TurnstileWidgetHandle>(null)
  const submittingRef = useRef(false)
  const turnstileEnabled = isTurnstileEnabled()

  const handleGoogleLogin = async () => {
    setGoogleLoading(true)
    setError(null)
    try {
      const origin = window.location.origin
      const isSafeNext =
        typeof from === 'string' &&
        from.startsWith('/') &&
        !from.startsWith('//') &&
        !from.includes('\\') &&
        !from.includes('://') &&
        !DISALLOWED_NEXT.includes(from.split(/[?#]/)[0])
      const redirectTarget = isSafeNext
        ? `${origin}/auth/callback?next=${encodeURIComponent(from)}`
        : `${origin}/auth/callback`
      const { error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: redirectTarget },
      })
      if (oauthErr) {
        setError(mapAuthErrorMessage(oauthErr.message, 'Belum berhasil masuk lewat Google. Coba lagi ya.'))
        setGoogleLoading(false)
      }
    } catch (err: unknown) {
      setError(
        mapAuthErrorMessage(
          err instanceof Error ? err.message : null,
          'Belum bisa terhubung ke Google. Coba masuk pakai Kode Email ya.'
        )
      )
      setGoogleLoading(false)
    }
  }

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submittingRef.current) return
    const cleanEmail = normalizeAuthEmail(email)
    if (!cleanEmail || !password) {
      setError('Harap isi email dan password terlebih dahulu.')
      return
    }
    if (turnstileEnabled && !captchaToken) {
      setError(CAPTCHA_REQUIRED_MSG)
      return
    }
    submittingRef.current = true
    setError(null)
    setIsLoading(true)
    try {
      const { error: loginErr } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
        ...(captchaToken ? { options: buildAuthCaptchaOption(captchaToken) } : {}),
      })
      if (loginErr) {
        setError(
          isCaptchaAuthError(loginErr.message)
            ? CAPTCHA_FAILED_MSG
            : mapAuthErrorMessage(loginErr.message, 'Email atau kata sandi belum cocok. Coba lagi ya.')
        )
      } else {
        navigate(targetPath, { replace: true })
      }
    } catch (err: unknown) {
      setError(
        mapAuthErrorMessage(
          err instanceof Error ? err.message : null,
          'Gagal masuk ke akun. Coba lagi sebentar ya.'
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

  const tabItems = isAdminSurface
    ? [
        { value: 'password', label: 'Password', icon: <Lock className="h-3.5 w-3.5" aria-hidden="true" /> },
        { value: 'otp', label: 'Kode Email', icon: <KeyRound className="h-3.5 w-3.5" aria-hidden="true" /> },
      ]
    : [
        { value: 'otp', label: 'Kode Email', icon: <KeyRound className="h-3.5 w-3.5" aria-hidden="true" /> },
        { value: 'password', label: 'Password', icon: <Lock className="h-3.5 w-3.5" aria-hidden="true" /> },
      ]

  return (
    <div className="flex flex-col">
      <header className="mb-4 space-y-1">
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground">
          {isAdminSurface ? 'Masuk ke Admin Console' : 'Masuk ke Skincluv'}
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {isAdminSurface
            ? 'Gunakan akun tim resmi Skincluv yang memiliki otorisasi RBAC untuk mengakses panel kontrol.'
            : 'Masuk cepat pakai kode email — bisa langsung untuk masuk maupun daftar akun baru tanpa bikin password.'}
        </p>
      </header>

      <Tabs
        value={authTab}
        onValueChange={(v) => { setAuthTab(v as 'otp' | 'password'); setError(null) }}
        fullWidth
        ariaLabel="Pilih metode masuk"
        items={tabItems}
      >
        <TabsPanel value="otp" className="mt-4">
          <EmailOtpLoginForm
            allowCreateUser={!isAdminSurface}
            disabled={googleLoading}
            onVerified={() => navigate(targetPath, { replace: true })}
          />
        </TabsPanel>

        <TabsPanel value="password" className="mt-4">
          {error && <Alert variant="danger" compact className="mb-3">{error}</Alert>}
          <form onSubmit={handlePasswordLogin} className="flex flex-col gap-4">
            <Field id="login-email" label="Email">
              <Input
                id="login-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com" autoComplete="email" leadingIcon={<Mail className="h-4 w-4" />} required
              />
            </Field>
            <Field
              id="login-password" label="Password"
              labelAction={<Link to="/forgot-password" className="rounded text-xs font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Lupa kata sandi?</Link>}
            >
              <Input
                id="login-password" type={showPassword ? 'text' : 'password'} value={password}
                onChange={(e) => setPassword(e.target.value)} placeholder="Masukkan password Anda"
                autoComplete="current-password" leadingIcon={<Lock className="h-4 w-4" />}
                trailingIcon={
                  <button
                    type="button" onClick={() => setShowPassword((prev) => !prev)}
                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                }
                required
              />
            </Field>
            <TurnstileWidget
              ref={turnstileRef}
              action={TURNSTILE_ACTIONS.LOGIN}
              appearance="interaction-only"
              onTokenChange={(tok) => { setCaptchaToken(tok); if (tok) setError((prev) => (isTurnstileUiError(prev) ? null : prev)) }}
              onWidgetError={(msg) => setError((prev) => (msg === null ? (isTurnstileUiError(prev) ? null : prev) : msg))}
            />
            <Button type="submit" variant="primary" size="md" block loading={isLoading} disabled={googleLoading}>
              Masuk Ke Akun
            </Button>
          </form>
        </TabsPanel>
      </Tabs>

      {showGoogleOAuth && (
        <>
          <div className="my-4 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" aria-hidden="true" />
            <span>atau</span>
            <span className="h-px flex-1 bg-border" aria-hidden="true" />
          </div>

          {webView.isInAppBrowser && (
            <Alert variant="warning" compact className="mb-3">
              Masuk lewat Google tidak didukung dari aplikasi {webView.appLabel}. Pakai{' '}
              <strong>Kode Email</strong> di atas atau buka di {webView.recommendedBrowser} ya.
            </Alert>
          )}

          <Button variant="outline" size="md" block loading={googleLoading} disabled={isLoading || webView.isInAppBrowser} iconLeft={<GoogleMark />} onClick={handleGoogleLogin}>
            Masuk dengan Google
          </Button>
        </>
      )}

      <div className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
        <span>Privasi data terlindungi penuh (UU PDP &amp; PP 33/2026)</span>
      </div>

      {!isAdminSurface && (
        <div className="mt-5 space-y-2 text-center">
          <p className="text-xs text-muted-foreground">
            Baru di Skincluv? Langsung pakai <strong>Kode Email</strong> di atas untuk masuk
            sekaligus daftar, atau{' '}
            <Link to="/register" className="rounded font-bold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              daftar pakai password
            </Link>
            .
          </p>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Dengan mendaftar atau masuk, Anda menyetujui{' '}
            <Link to="/terms" className="underline hover:text-foreground">Syarat Layanan</Link> dan{' '}
            <Link to="/privacy" className="underline hover:text-foreground">Kebijakan Privasi</Link>.
          </p>
        </div>
      )}
    </div>
  )
}
