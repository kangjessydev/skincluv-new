// src/pages/auth/AuthCallbackPage.tsx
// Endpoint Terpadu Callback Supabase Auth (Email Verification, OAuth PKCE & Password Recovery)
// Kepatuhan: Invarian 21 (Zero-Leakage URL Token Sanitization)

import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader2, CheckCircle2, AlertCircle, ArrowRight } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { getDefaultAuthenticatedPath } from '@/utils/appSurface'

const DISALLOWED_NEXT_PATHS = new Set([
  '/',
  '/auth/callback',
  '/login',
  '/register',
  '/forgot-password',
])

const ALLOWED_EMAIL_OTP_TYPES = new Set([
  'recovery',
  'signup',
  'email',
  'invite',
  'magiclink',
  'email_change',
] as const)

type AllowedEmailOtpType =
  | 'recovery'
  | 'signup'
  | 'email'
  | 'invite'
  | 'magiclink'
  | 'email_change'

interface CapturedCallbackParams {
  code: string | null
  tokenHash: string | null
  type: string | null
  next: string
  error: string | null
  errorDescription: string | null
}

function sanitizeInternalNextPath(raw: string | null | undefined): string {
  const defaultAuthedPath = getDefaultAuthenticatedPath()
  if (typeof raw !== 'string') return defaultAuthedPath
  const trimmed = raw.trim()
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.includes('\\') ||
    trimmed.includes('://')
  ) {
    return defaultAuthedPath
  }
  const pathnameOnly = trimmed.split(/[?#]/)[0]
  if (DISALLOWED_NEXT_PATHS.has(pathnameOnly)) {
    return defaultAuthedPath
  }
  return trimmed
}

function isValidEmailOtpType(value: string | null): value is AllowedEmailOtpType {
  return value !== null && (ALLOWED_EMAIL_OTP_TYPES as ReadonlySet<string>).has(value)
}

function captureUrlParamsOnce(): CapturedCallbackParams {
  const search = new URLSearchParams(window.location.search)
  const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''))
  return {
    code: search.get('code'),
    tokenHash: search.get('token_hash'),
    type: search.get('type') || hashParams.get('type'),
    next: sanitizeInternalNextPath(search.get('next')),
    error: search.get('error') || hashParams.get('error'),
    errorDescription: search.get('error_description') || hashParams.get('error_description'),
  }
}

async function resolveAuthSession(params: CapturedCallbackParams): Promise<{ type: string | null; next: string }> {
  let activeSession = null

  try {
    if (params.error) {
      throw new Error(params.errorDescription || 'Terjadi kesalahan pada tautan autentikasi.')
    }

    const { data: sessionData, error: sessionError } = await supabase.auth.getSession()
    if (sessionError) {
      throw sessionError
    }
    activeSession = sessionData.session

    // Tukar PKCE code jika detectSessionInUrl belum menyelesaikannya otomatis
    if (!activeSession && params.code) {
      const { data: exchangeData, error: exchangeError } = await supabase.auth.exchangeCodeForSession(params.code)
      if (exchangeError) {
        throw exchangeError
      }
      activeSession = exchangeData.session
    }

    // Verifikasi token_hash email (konfirmasi akun, recovery, atau magic link)
    if (!activeSession && params.tokenHash && isValidEmailOtpType(params.type)) {
      const { data: otpData, error: otpError } = await supabase.auth.verifyOtp({
        token_hash: params.tokenHash,
        type: params.type,
      })
      if (otpError) {
        throw otpError
      }
      activeSession = otpData.session
    }
  } finally {
    // INVARIAN 21: Bersihkan query/hash sensitif setelah pertukaran selesai agar tidak bocor via Referrer
    try {
      if (
        typeof window !== 'undefined' &&
        window.history?.replaceState &&
        (window.location.search || window.location.hash)
      ) {
        window.history.replaceState({}, document.title, window.location.pathname)
      }
    } catch (sanitizeErr) {
      console.warn('Gagal membersihkan parameter URL:', sanitizeErr)
    }
  }

  if (!activeSession) {
    throw new Error('Sesi autentikasi tidak ditemukan atau tautan telah kedaluwarsa. Silakan ulangi proses masuk.')
  }

  return { type: params.type, next: params.next }
}

export default function AuthCallbackPage() {
  const navigate = useNavigate()
  const [status, setStatus] = useState<'processing' | 'success' | 'error'>('processing')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const callbackParamsRef = useRef<CapturedCallbackParams | null>(null)
  const authPromiseRef = useRef<Promise<{ type: string | null; next: string }> | null>(null)

  if (callbackParamsRef.current === null && typeof window !== 'undefined') {
    callbackParamsRef.current = captureUrlParamsOnce()
  }

  useEffect(() => {
    const params = callbackParamsRef.current
    if (!params) return

    let isActive = true
    let redirectTimer: ReturnType<typeof setTimeout> | null = null

    if (!authPromiseRef.current) {
      authPromiseRef.current = resolveAuthSession(params)
    }

    authPromiseRef.current
      .then(({ type, next }) => {
        if (!isActive) return
        setStatus('success')
        redirectTimer = setTimeout(() => {
          if (!isActive) return
          navigate(type === 'recovery' ? '/reset-password' : next, { replace: true })
        }, 900)
      })
      .catch((err: unknown) => {
        if (!isActive) return
        console.error('Auth callback failure:', err)
        setStatus('error')
        const message =
          err instanceof Error && err.message
            ? err.message
            : 'Tautan konfirmasi tidak valid atau telah kedaluwarsa.'
        setErrorMessage(message)
      })

    return () => {
      isActive = false
      if (redirectTimer) {
        clearTimeout(redirectTimer)
      }
    }
  }, [navigate])

  return (
    <div className="cluv-flex-col cluv-items-center cluv-text-center cluv-py-6">
      {status === 'processing' && (
        <>
          <Loader2 size={40} className="cluv-animate-spin cluv-text-teal cluv-mb-3" />
          <h2 className="cluv-title-card cluv-mb-1">Memverifikasi Kredensial...</h2>
          <p className="cluv-body cluv-text-muted">Mohon tunggu sebentar, kami sedang mengamankan sesi akun Skincluv Anda.</p>
        </>
      )}

      {status === 'success' && (
        <>
          <div className="cluv-card-icon-wrap is-teal cluv-mb-3">
            <CheckCircle2 size={28} className="cluv-text-teal" />
          </div>
          <h2 className="cluv-title-card cluv-mb-1">Verifikasi Berhasil!</h2>
          <p className="cluv-body cluv-text-muted">Sesi Anda telah terotentikasi secara aman. Mengalihkan ke ruang akun...</p>
        </>
      )}

      {status === 'error' && (
        <>
          <div className="cluv-card-icon-wrap is-rose cluv-mb-3">
            <AlertCircle size={28} className="cluv-text-rose" />
          </div>
          <h2 className="cluv-title-card cluv-mb-1">Tautan Tidak Valid</h2>
          <p className="cluv-body cluv-text-muted cluv-mb-4">{errorMessage}</p>
          <button
            className="cluv-btn is-primary is-md"
            onClick={() => navigate('/login', { replace: true })}
          >
            <span>Kembali ke Halaman Masuk</span>
            <ArrowRight size={16} />
          </button>
        </>
      )}
    </div>
  )
}
