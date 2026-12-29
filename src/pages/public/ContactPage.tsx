// src/pages/public/ContactPage.tsx
// Public support form backed by server-verified `submit-contact` Edge Function & Cloudflare Turnstile.

import { useRef, useState } from 'react'
import { CheckCircle2, MessageSquare, Send } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { SUPPORT_EMAIL } from '@/config/contact'
import { ContactInfoColumn } from '@/components/public/ContactInfoColumn'
import { TurnstileWidget, type TurnstileWidgetHandle } from '@/components/auth/TurnstileWidget'
import { Alert, Badge, Button, Card, Field, Input, Select, Textarea } from '@/components/ui'
import {
  CAPTCHA_REQUIRED_MSG,
  isTurnstileEnabled,
  isTurnstileUiError,
  TURNSTILE_ACTIONS,
} from '@/utils/turnstile'

const TOPIC_OPTIONS = [
  { value: 'transaksi', label: 'Kendala Pembayaran / Tagihan Tripay' },
  { value: 'refund', label: 'Permohonan Refund Dana' },
  { value: 'kuota', label: 'Pertanyaan Kuota & Paket Akses' },
  { value: 'privasi', label: 'Permohonan Privasi Data (UU PDP)' },
  { value: 'lainnya', label: 'Masukan Fitur / Obrolan Lainnya' },
]

async function extractSubmitError(err: unknown): Promise<string> {
  const fallback = `Gagal mengirim pesan saat ini. Silakan periksa kembali isian formulir atau kirim langsung ke ${SUPPORT_EMAIL}.`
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
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    category: 'transaksi',
    message: '',
  })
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
        setSubmitError(
          typeof msg === 'string' && msg.trim() ? msg : await extractSubmitError(null)
        )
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
    <div className="bg-background py-10 sm:py-14 lg:py-16">
      <section className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <header className="mx-auto mb-10 max-w-2xl space-y-3 text-center">
          <Badge variant="brand" icon={<MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />}>
            Dukungan Pelanggan Skincluv
          </Badge>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            Ada yang Perlu Dibantu? Kami Siap Mendengarkan.
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            Punya pertanyaan seputar paket akses, verifikasi tagihan, atau kendala akun? Tim kami
            siap merespons dengan ramah dan jelas.
          </p>
        </header>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
          <div className="order-2 lg:order-1">
            <ContactInfoColumn />
          </div>

          <Card id="contact-form" className="order-1 lg:order-2">
            <h2 className="mb-1.5 text-base font-bold text-foreground">
              Tinggalkan Pesan untuk Kami
            </h2>
            <p className="mb-5 text-sm leading-relaxed text-muted-foreground">
              Tulis pesanmu di bawah ini, tim kami akan merespons melalui email secepat mungkin
              (maksimal 1 &times; 24 jam kerja).
            </p>

            {submitted ? (
              <div className="flex flex-col items-center gap-3 py-8 text-center">
                <CheckCircle2 className="h-12 w-12 text-primary" aria-hidden="true" />
                <h3 className="text-base font-bold text-foreground">Pesanmu Telah Diterima!</h3>
                <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
                  Terima kasih telah menyapa Skincluv. Catatanmu sudah kami simpan dan kami akan
                  segera membalas ke alamat email{' '}
                  <strong className="text-foreground">{formData.email}</strong>.
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setFormData((prev) => ({ ...prev, message: '' }))
                    setSubmitError(null)
                    setSubmitted(false)
                  }}
                >
                  Kirim Pesan Lain
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <Field id="contact-name" label="Nama Kamu">
                  <Input
                    id="contact-name"
                    type="text"
                    required
                    minLength={1}
                    maxLength={120}
                    placeholder="Tulis nama panggilanmu"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </Field>

                <Field id="contact-email" label="Alamat Email Kamu">
                  <Input
                    id="contact-email"
                    type="email"
                    required
                    minLength={3}
                    maxLength={160}
                    placeholder="emailkamu@contoh.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </Field>

                <Field id="contact-category" label="Topik yang Ingin Dibahas">
                  <Select
                    id="contact-category"
                    options={TOPIC_OPTIONS}
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  />
                </Field>

                <Field id="contact-message" label="Pesan atau Kendala yang Dialami">
                  <Textarea
                    id="contact-message"
                    rows={4}
                    required
                    minLength={5}
                    maxLength={4000}
                    placeholder="Ceritakan kendala atau pertanyaanmu dengan santai (sertakan nomor referensi tagihan Tripay jika ada)..."
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  />
                </Field>

                <TurnstileWidget
                  ref={turnstileRef}
                  action={TURNSTILE_ACTIONS.CONTACT}
                  appearance="interaction-only"
                  onTokenChange={(tok) => {
                    setCaptchaToken(tok)
                    if (tok) setSubmitError((prev) => (isTurnstileUiError(prev) ? null : prev))
                  }}
                  onWidgetError={(msg) =>
                    setSubmitError((prev) =>
                      msg === null ? (isTurnstileUiError(prev) ? null : prev) : msg
                    )
                  }
                />

                {submitError && (
                  <Alert variant="danger" compact>
                    {submitError}
                  </Alert>
                )}

                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  block
                  loading={submitting}
                  iconLeft={<Send className="h-4 w-4" aria-hidden="true" />}
                  className="mt-1"
                >
                  {submitting ? 'Mengirim Pesan...' : 'Kirim Pesan'}
                </Button>
              </form>
            )}
          </Card>
        </div>
      </section>
    </div>
  )
}
