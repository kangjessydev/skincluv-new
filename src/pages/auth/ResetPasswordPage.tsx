// src/pages/auth/ResetPasswordPage.tsx
// Halaman Pendaftaran Kata Sandi Baru Resmi Supabase Auth — Tailwind CSS v4
// Kepatuhan: Invarian 21 & Validasi Kompleksitas Sandi

import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Eye, EyeOff, Loader2, Lock } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { getDefaultAuthenticatedPath, isAdminOnlySurface } from '@/utils/appSurface'
import { mapAuthErrorMessage } from '@/utils/authOtp'
import { Alert, Button, Field, Input } from '@/components/ui'

export default function ResetPasswordPage() {
  const navigate = useNavigate()
  const defaultAuthedPath = getDefaultAuthenticatedPath()
  const isAdminSurface = isAdminOnlySurface()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [sessionChecking, setSessionChecking] = useState(true)
  const [hasRecoverySession, setHasRecoverySession] = useState(false)
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    let isMounted = true

    async function checkRecoverySession() {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()
        if (!isMounted) return
        if (user) {
          setHasRecoverySession(true)
        } else {
          setHasRecoverySession(false)
          setError(
            'Tautan ganti kata sandi ini sudah kedaluwarsa atau tidak berlaku. Minta tautan baru di bawah ya.'
          )
        }
      } catch {
        if (isMounted) {
          setHasRecoverySession(false)
          setError('Tautan belum bisa dibuka. Coba minta tautan ganti kata sandi baru ya.')
        }
      } finally {
        if (isMounted) setSessionChecking(false)
      }
    }

    void checkRecoverySession()
    return () => {
      isMounted = false
    }
  }, [])

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current)
    }
  }, [])

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!hasRecoverySession) return

    if (password.length < 8) {
      setError('Kata sandi baru harus terdiri dari minimal 8 karakter.')
      return
    }
    if (password !== confirmPassword) {
      setError('Konfirmasi kata sandi tidak cocok. Harap periksa kembali.')
      return
    }

    setIsLoading(true)
    setError(null)
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password })
      if (updateError) throw updateError
      setSuccess(true)
      redirectTimerRef.current = setTimeout(() => {
        navigate(defaultAuthedPath, { replace: true })
      }, 2000)
    } catch (err: unknown) {
      setError(
        mapAuthErrorMessage(
          err instanceof Error ? err.message : null,
          'Belum berhasil menyimpan kata sandi baru. Coba lagi ya.'
        )
      )
    } finally {
      setIsLoading(false)
    }
  }

  if (sessionChecking) {
    return (
      <div className="flex flex-col items-center gap-3 py-8 text-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden="true" />
        <p className="text-xs text-muted-foreground">Menyiapkan halaman ganti kata sandi...</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col">
      <header className="mb-5 space-y-1">
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground">
          Atur Kata Sandi Baru
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Buat kata sandi baru yang mudah kamu ingat tapi tetap aman buat akun Skincluv-mu.
        </p>
      </header>

      {error && (
        <Alert variant="danger" compact className="mb-4">
          {error}
        </Alert>
      )}

      {success ? (
        <div className="flex flex-col items-center py-4 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-primary">
            <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="mb-2 text-base font-bold text-foreground">
            Kata Sandi Berhasil Diperbarui!
          </h2>
          <p className="mb-4 text-sm leading-relaxed text-muted-foreground">
            Kata sandi barumu sudah aktif. Sebentar ya, kami arahkan ke{' '}
            {isAdminSurface ? 'Admin Console' : 'ruang kerjamu'}...
          </p>
          <Button
            variant="primary"
            size="md"
            block
            to={defaultAuthedPath}
            iconRight={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
          >
            {isAdminSurface ? 'Masuk ke Admin Console' : 'Buka Ruang Kerja'}
          </Button>
        </div>
      ) : !hasRecoverySession ? (
        <div className="flex flex-col gap-3 py-2">
          <Button variant="primary" size="md" block to="/forgot-password">
            Minta Tautan Baru
          </Button>
          <Button variant="outline" size="md" block to="/login">
            Kembali ke Halaman Masuk
          </Button>
        </div>
      ) : (
        <form onSubmit={handleUpdatePassword} className="flex flex-col gap-4">
          <Field id="reset-new-password" label="Kata Sandi Baru (Min. 8 Karakter)">
            <Input
              id="reset-new-password"
              type={showPassword ? 'text' : 'password'}
              required
              placeholder="Masukkan kata sandi baru"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              leadingIcon={<Lock className="h-4 w-4" />}
              trailingIcon={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label={showPassword ? 'Sembunyikan sandi' : 'Tampilkan sandi'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
            />
          </Field>

          <Field id="reset-confirm-password" label="Konfirmasi Kata Sandi Baru">
            <Input
              id="reset-confirm-password"
              type={showPassword ? 'text' : 'password'}
              required
              placeholder="Ulangi kata sandi baru"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              leadingIcon={<Lock className="h-4 w-4" />}
              trailingIcon={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label={showPassword ? 'Sembunyikan sandi' : 'Tampilkan sandi'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
            />
          </Field>

          <Button type="submit" variant="primary" size="md" block loading={isLoading} className="mt-1">
            Simpan Kata Sandi Baru
          </Button>
        </form>
      )}
    </div>
  )
}
