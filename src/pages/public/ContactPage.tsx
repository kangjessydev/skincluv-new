import { useState } from 'react'
import {
  Mail,
  Phone,
  Clock,
  MessageSquare,
  ShieldCheck,
  CheckCircle2,
  Send,
  ArrowRight,
  Sparkles,
} from 'lucide-react'
import { useScrollReveal } from '@/hooks/useScrollReveal'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'

const TOPIC_OPTIONS = [
  { value: 'transaksi', label: 'Kendala Pembayaran / Tagihan Tripay' },
  { value: 'refund', label: 'Permohonan Refund Dana' },
  { value: 'kuota', label: 'Pertanyaan Kuota Paket / AI Credits' },
  { value: 'privasi', label: 'Permohonan Privasi Data (UU PDP)' },
  { value: 'lainnya', label: 'Masukan Fitur / Obrolan Lainnya' },
]

const RAW_WA = import.meta.env.VITE_SUPPORT_WHATSAPP_NUMBER as string | undefined
const WA_NUM = RAW_WA ? RAW_WA.replace(/\D/g, '') : ''

export default function ContactPage() {
  useScrollReveal()
  const { user } = useAuthStore()
  const [formData, setFormData] = useState({ name: '', email: '', category: 'transaksi', message: '' })
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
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

    setSubmitting(true)
    setSubmitError(null)
    try {
      const { error } = await supabase.from('contact_messages').insert({
        user_id: user?.id ?? null,
        name: cleanName,
        email: cleanEmail,
        category: formData.category,
        message: cleanMessage,
      })
      if (error) throw error
      setSubmitted(true)
    } catch (err: unknown) {
      console.error('[ContactPage] Failed submitting contact message:', err)
      setSubmitError(
        'Gagal mengirim pesan saat ini. Silakan periksa kembali isian formulir atau kirim langsung ke support@skincluv.com.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="cluv-page cluv-surface-public">
      <section className="cluv-section">
        <div className="cluv-container is-md">
          {/* HEADER */}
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
            {/* KOLOM KIRI: KANAL BANTUAN & JAM PELAYANAN */}
            <div className="cluv-flex-col cluv-gap-4">
              <div className="cluv-card">
                <div className="cluv-mb-4">
                  <div className="cluv-badge is-teal cluv-mb-2">
                    <Sparkles size={13} />
                    <span>Respons Cepat</span>
                  </div>
                  <h2 className="cluv-title-card cluv-mb-1">Kanal Komunikasi Langsung</h2>
                  <p className="cluv-body cluv-text-muted">
                    Pilih kanal resmi untuk terhubung dengan tim dukungan Skincluv.
                  </p>
                </div>

                <div className="cluv-flex-col cluv-gap-3">
                  {/* WhatsApp / Formulir Langsung */}
                  <div className="cluv-card-strip">
                    <div className="cluv-card-strip-main">
                      <div className="cluv-card-icon-wrap is-sm">
                        {WA_NUM ? <Phone size={18} /> : <MessageSquare size={18} />}
                      </div>
                      <div className="cluv-card-strip-body">
                        <div className="cluv-card-strip-title">
                          {WA_NUM ? 'WhatsApp Sahabat CS' : 'Formulir Pesan Terlacak'}
                        </div>
                        <p className="cluv-card-strip-desc">
                          {WA_NUM
                            ? 'Respon tercepat untuk kendala tagihan Tripay'
                            : 'Kirim nomor tagihan INV-... langsung ke antrean CS'}
                        </p>
                      </div>
                    </div>
                    {WA_NUM ? (
                      <a
                        href={`https://wa.me/${WA_NUM}?text=Halo%20Admin%20Skincluv,%20saya%20butuh%20bantuan`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="cluv-btn is-primary is-sm is-stack-mobile"
                      >
                        <span>Chat WhatsApp</span>
                        <ArrowRight size={13} />
                      </a>
                    ) : (
                      <a href="#contact-form" className="cluv-btn is-primary is-sm is-stack-mobile">
                        <span>Tulis Pesan</span>
                        <ArrowRight size={13} />
                      </a>
                    )}
                  </div>

                  {/* Email Box */}
                  <div className="cluv-card-strip is-neutral">
                    <div className="cluv-card-strip-main">
                      <div className="cluv-card-icon-wrap is-sm is-gold">
                        <Mail size={18} />
                      </div>
                      <div className="cluv-card-strip-body">
                        <div className="cluv-card-strip-title">Email Dukungan &amp; Masukan</div>
                        <p className="cluv-card-strip-desc">
                          Privasi data UU PDP, refund &amp; bantuan akun (support@skincluv.com)
                        </p>
                      </div>
                    </div>
                    <a
                      href="mailto:support@skincluv.com"
                      className="cluv-btn is-secondary is-sm is-stack-mobile"
                    >
                      <span>Kirim Email</span>
                      <ArrowRight size={13} />
                    </a>
                  </div>
                </div>
              </div>

              {/* KARTU 2: JAM OPERASIONAL & KEAMANAN TRIPAY */}
              <div className="cluv-card">
                <div className="cluv-flex-row cluv-gap-3 cluv-mb-4">
                  <div className="cluv-card-icon-wrap is-sm is-gold cluv-flex-shrink-0">
                    <Clock size={18} />
                  </div>
                  <div>
                    <h3 className="cluv-title-card is-sm">Jam Operasional Pelayanan</h3>
                    <p className="cluv-caption cluv-line-normal">
                      <strong>Senin – Jumat:</strong> 09.00 – 18.00 WIB
                      <br />
                      <strong>Sabtu – Minggu / Libur:</strong> 10.00 – 16.00 WIB (Piket Khusus Kendala Tagihan)
                    </p>
                  </div>
                </div>

                <div className="cluv-alert is-info is-sm cluv-mt-2">
                  <ShieldCheck size={18} className="cluv-alert-icon" />
                  <div className="cluv-alert-content">
                    <div className="cluv-alert-title">Jaminan Transaksi Berizin Resmi</div>
                    <p className="cluv-alert-message">
                      Seluruh transaksi digitalmu diproses secara resmi melalui mitra payment gateway berizin
                      Bank Indonesia: <strong>PT Trikarya Pratama Sukses (Tripay)</strong>.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* KOLOM KANAN: FORMULIR PESAN SAHABAT */}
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

                  {submitError && (
                    <div role="alert" className="cluv-alert is-danger is-sm">
                      <div className="cluv-alert-content"><p className="cluv-alert-message">{submitError}</p></div>
                    </div>
                  )}

                  <div className="cluv-mt-2">
                    <button type="submit" disabled={submitting} className="cluv-btn is-primary is-md is-block">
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
