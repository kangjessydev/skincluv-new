// src/pages/public/ContactPage.tsx
// Public support form backed by server-verified `submit-contact` Edge Function & Cloudflare Turnstile.

import { useRef, useState } from 'react'
import { CheckCircle2, MessageSquare, Send } from 'lucide-react'
import { useScrollReveal } from '@/hooks/useScrollReveal'
import { supabase } from '@/lib/supabase'
import { ContactInfoColumn } from '@/components/public/ContactInfoColumn'
import { TurnstileWidget, type TurnstileWidgetHandle } from '@/components/auth/TurnstileWidget'
import {
  CAPTCHA_REQUIRED_MSG,
  isTurnstileEnabled,
  isTurnstileUiError,
  TURNSTILE_ACTIONS,
} from '@/utils/turnstile'

const TOPIC_OPTIONS = [
  { value: 'transaksi', label: 'Kendala Pembayaran / Tagihan Tripay' },
  { value: 'refund', label: 'Permohonan Refund Dana' },
  { value: 'kuota', label: 'Pertanyaan Kuota Paket / AI Credits' },
  { value: 'privasi', label: 'Permohonan Privasi Data (UU PDP)' },
  { value: 'lainnya', label: 'Masukan Fitur / Obrolan Lainnya' },
]

async function extractSubmitError(err: unknown): Promise<string> {
  const fallback =
    'Gagal mengirim pesan saat ini. Silakan periksa kembali isian formulir atau kirim langsung ke support@skincluv.com.'
  if (typeof err === 'object' && err !== null && 'context' in err) {
    const ctx = (err as { context?: { json?: () => Promise<unknown> } }).context
    if (ctx && typeof ctx.json === 'function') {
      try {
        const body = (await ctx.json()) as { error?: unknown }
        if (typeof body?.error === 'string' && body.error.trim()) return body.error
      } catch {
        // Keep fallback
      }
    }
  }
  return fallback
}

export default function ContactPage() {
  useScrollReveal()
  const [formData, setFormData] = useState({ name: '', email: '', category: 'transaksi', message: '' })
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  const turnstileRef = useRef<TurnstileWidgetHandle>(null)
  const submittingRef = useRef(false)
  const turnstileEnabled = isTurnstileEnabled()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submittingRef.current) return

    const cleanName = formData.name.trim()
    const cleanEmail = formData.email.trim()
    const cleanMessage = formData.message.trim()

    if (cleanName.length < 1 || cleanName.length > 120) {
      setSubmitError('Nama panggilan wajib diisi (maksimal 120 karakter).')
      return
    }
    if (cleanEmail.length < 3 || cleanEmail.length > 160 || !cleanEmail.includes('@')) {
      setSubmitError('Masukkan alamat email aktif yang valid.')
      return
    }
    if (cleanMessage.length < 5 || cleanMessage.length > 4000) {
      setSubmitError('Isi pesan minimal 5 karakter dan maksimal 4.000 karakter.')
      return
    }
    if (turnstileEnabled && !captchaToken) {
      setSubmitError(CAPTCHA_REQUIRED_MSG)
      return
    }

    submittingRef.current = true
    setSubmitting(true)
    setSubmitError(null)
    try {
      const { data, error } = await supabase.functions.invoke('submit-contact', {
        body: {
          name: cleanName,
          email: cleanEmail,
          category: formData.category,
          message: cleanMessage,
          ...(captchaToken ? { captcha_token: captchaToken } : {}),
        },
      })
      if (error) {
        setSubmitError(await extractSubmitError(error))
        return
      }
      if (!data || typeof data !== 'object' || (data as { success?: boolean }).success !== true) {
        const msg = (data as { error?: unknown } | null)?.error
        setSubmitError(typeof msg === 'string' && msg.trim() ? msg : await extractSubmitError(null))
        return
      }
      setSubmitted(true)
    } catch (err: unknown) {
      console.error('[ContactPage] Failed submitting contact message:', err)
      setSubmitError(await extractSubmitError(err))
    } finally {
      if (turnstileEnabled) {
        turnstileRef.current?.reset()
        setCaptchaToken(null)
      }
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  return (
    <div className="cluv-page cluv-surface-public">
      <section className="cluv-section">
        <div className="cluv-container is-md">
          <header className="cluv-section-header">
            <div className="cluv-badge is-teal cluv-mb-3">
              <MessageSquare size={14} />
              <span>Sahabat Customer Support</span>
            </div>
            <h1 className="cluv-title-hero">Ada yang Perlu Dibantu? Kami Siap Mendengarkan.</h1>
            <p className="cluv-lead cluv-mt-3">
              Punya pertanyaan seputar paket akses, verifikasi tagihan, atau kendala akun? Tim kami siap
              merespons dengan ramah dan jelas.
            </p>
          </header>

          <div className="cluv-grid cols-2 cluv-reveal-group">
            <ContactInfoColumn />

            <div id="contact-form" className="cluv-card">
              <h2 className="cluv-title-card cluv-mb-2">Tinggalkan Pesan untuk Kami</h2>
              <p className="cluv-body cluv-mb-5">
                Tulis pesanmu di bawah ini, tim kami akan merespons melalui email secepat mungkin (maksimal 1{' '}
                &times; 24 jam kerja).
              </p>

              {submitted ? (
                <div className="cluv-animate-fade cluv-text-center cluv-py-6">
                  <CheckCircle2 size={48} className="cluv-text-teal cluv-mx-auto cluv-mb-3" />
                  <h3 className="cluv-title-card cluv-mb-2">Pesanmu Telah Diterima!</h3>
                  <p className="cluv-body cluv-mb-4">
                    Terima kasih telah menyapa Skincluv. Catatanmu sudah kami simpan dan kami akan segera
                    membalas ke alamat email <strong>{formData.email}</strong>.
                  </p>
                  <button
                    type="button"
                    className="cluv-btn is-secondary is-sm cluv-mx-auto"
                    onClick={() => {
                      setFormData((prev) => ({ ...prev, message: '' }))
                      setSubmitError(null)
                      setSubmitted(false)
                    }}
                  >
                    Kirim Pesan Lain
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="cluv-flex-col cluv-gap-4">
                  <div className="cluv-field">
                    <label htmlFor="contact-name" className="cluv-label">Nama Kamu</label>
                    <input
                      id="contact-name" type="text" required minLength={1} maxLength={120}
                      placeholder="Tulis nama panggilanmu" className="cluv-input"
                      value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    />
                  </div>

                  <div className="cluv-field">
                    <label htmlFor="contact-email" className="cluv-label">Alamat Email Kamu</label>
                    <input
                      id="contact-email" type="email" required minLength={3} maxLength={160}
                      placeholder="emailkamu@contoh.com" className="cluv-input"
                      value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                  </div>

                  <div className="cluv-field">
                    <label htmlFor="contact-category" className="cluv-label">Topik yang Ingin Dibahas</label>
                    <select
                      id="contact-category" className="cluv-select"
                      value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    >
                      {TOPIC_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>

                  <div className="cluv-field">
                    <label htmlFor="contact-message" className="cluv-label">Pesan atau Kendala yang Dialami</label>
                    <textarea
                      id="contact-message" rows={4} required minLength={5} maxLength={4000}
                      placeholder="Ceritakan kendala atau pertanyaanmu dengan santai (sertakan nomor referensi tagihan Tripay jika ada)..."
                      className="cluv-textarea"
                      value={formData.message} onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    />
                  </div>

                  <TurnstileWidget
                    ref={turnstileRef}
                    action={TURNSTILE_ACTIONS.CONTACT}
                    onTokenChange={(tok) => {
                      setCaptchaToken(tok)
                      if (tok) setSubmitError((prev) => (isTurnstileUiError(prev) ? null : prev))
                    }}
                    onWidgetError={(msg) =>
                      setSubmitError((prev) => (msg === null ? (isTurnstileUiError(prev) ? null : prev) : msg))
                    }
                  />

                  {submitError && (
                    <div role="alert" className="cluv-alert is-danger is-sm">
                      <div className="cluv-alert-content"><p className="cluv-alert-message">{submitError}</p></div>
                    </div>
                  )}

                  <div className="cluv-mt-2">
                    <button
                      type="submit"
                      disabled={submitting || (turnstileEnabled && !captchaToken)}
                      className="cluv-btn is-primary is-md is-block"
                    >
                      <Send size={16} />
                      <span>{submitting ? 'Mengirim Pesan...' : 'Kirim Pesan Sahabat'}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
