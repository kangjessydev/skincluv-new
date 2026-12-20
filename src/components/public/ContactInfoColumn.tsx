// src/components/public/ContactInfoColumn.tsx
// Left column cards for ContactPage: direct channels, support hours, and Tripay guarantee.

import { ArrowRight, Clock, Mail, MessageSquare, Phone, ShieldCheck, Sparkles } from 'lucide-react'

const RAW_WA = import.meta.env.VITE_SUPPORT_WHATSAPP_NUMBER as string | undefined
const WA_NUM = RAW_WA ? RAW_WA.replace(/\D/g, '') : ''

export function ContactInfoColumn() {
  return (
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
  )
}
