// src/components/landing/LandingTrustAndFaqSection.tsx
// Seksi 6-9 Landing Page (Scenario Cards, Trust Bento, FAQ Accordion aksesibel, CTA akhir).

import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Heart,
  HelpCircle,
  LayoutDashboard,
  ShieldCheck,
  Smartphone,
  Trash2,
} from 'lucide-react'
import { LANDING_FAQS, SCENARIO_CARDS } from './landingData'

interface LandingTrustAndFaqSectionProps {
  isLoggedIn: boolean
  openFaq: number | null
  onToggleFaq: (idx: number) => void
}

export function LandingTrustAndFaqSection({
  isLoggedIn,
  openFaq,
  onToggleFaq,
}: LandingTrustAndFaqSectionProps) {
  return (
    <>
      {/* 6. SKENARIO PENGGUNAAN NYATA (PENGGANTI TESTIMONI FIKTIF) */}
      <section className="landing-section">
        <div className="landing-container">
          <div className="cluv-section-header cluv-reveal">
            <div className="cluv-badge is-rose cluv-mb-3">
              <Heart size={14} />
              <span>Cocok untuk Berbagai Situasi</span>
            </div>
            <h2 className="cluv-title-section">Dirancang untuk 3 Momen Paling Sering Terjadi</h2>
            <p className="cluv-subtitle cluv-mt-3">
              Ilustrasi bagaimana Skincluv membantu keputusan perawatan kulit harian Anda secara lebih tenang
              dan terencana.
            </p>
          </div>

          <div className="sweet-testimonial-grid cluv-reveal-group">
            {SCENARIO_CARDS.map((item) => (
              <div key={item.title} className="sweet-testimonial-card cluv-hover-lift">
                <p className="sweet-testimonial-quote">{item.quote}</p>
                <div className="sweet-testimonial-author">
                  <div className="sweet-author-avatar">{item.initial}</div>
                  <div className="sweet-author-info">
                    <h4>{item.title}</h4>
                    <p>{item.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. RUANG AMAN & BATAS EDUKASI */}
      <section className="landing-section alt-surface">
        <div className="landing-container">
          <div className="cluv-section-header cluv-reveal">
            <div className="cluv-badge is-teal cluv-mb-3">
              <ShieldCheck size={14} />
              <span>Privasi &amp; Batas Layanan</span>
            </div>
            <h2 className="cluv-title-section">Prinsip Keamanan &amp; Keterbukaan Skincluv</h2>
            <p className="cluv-subtitle cluv-mt-3">
              Setiap foto wajah dan riwayat komposisi Anda dikelola dengan kontrol privasi eksplisit serta
              batasan layanan yang jujur.
            </p>
          </div>

          <div className="trust-bento-grid cluv-reveal-group">
            <div className="trust-bento-card cluv-hover-lift">
              <div className="trust-bento-icon">
                <ShieldCheck size={22} />
              </div>
              <h3 className="cluv-title-card">Privasi Dilindungi UU PDP</h3>
              <p className="cluv-body">
                Foto wajah dan catatan kulit Anda diproses sesuai prinsip UU PDP No. 27/2022. Anda dapat
                mengatur izin penggunaan konteks untuk AI langsung di Pusat Privasi.
              </p>
            </div>

            <div className="trust-bento-card cluv-hover-lift">
              <div className="trust-bento-icon">
                <Trash2 size={22} />
              </div>
              <h3 className="cluv-title-card">Hak Dihapus Sekali Klik</h3>
              <p className="cluv-body">
                Anda memegang kendali atas jejak akun (<em>Right to be Forgotten</em>). Foto wajah, riwayat
                scan, dan memori chat dapat dihapus permanen kapan saja.
              </p>
            </div>

            <div className="trust-bento-card cluv-hover-lift">
              <div className="trust-bento-icon">
                <Heart size={22} />
              </div>
              <h3 className="cluv-title-card">Pendamping Edukasi, Bukan Dokter</h3>
              <p className="cluv-body">
                Skincluv menyajikan pemetaan visual kosmetik dan edukasi bahan aktif. Layanan ini bukan alat
                kesehatan dan bukan pengganti konsultasi dokter spesialis kulit (Sp.DVE/Sp.KK).
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 8. TANYA JAWAB UMUM */}
      <section className="landing-section">
        <div className="landing-container">
          <div className="cluv-section-header cluv-reveal">
            <div className="cluv-badge is-teal cluv-mb-3">
              <HelpCircle size={14} />
              <span>Pertanyaan Umum</span>
            </div>
            <h2 className="cluv-title-section">Hal yang Sering Ditanyakan Sebelum Mencoba</h2>
            <p className="cluv-subtitle cluv-mt-3">
              Jawaban singkat dan apa adanya tentang privasi, cara pakai, dan batasan layanan kami.
            </p>
          </div>

          <div className="cluv-accordion cluv-reveal cluv-mx-auto landing-faq-accordion">
            {LANDING_FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx
              const bodyId = `landing-faq-body-${idx}`
              return (
                <div key={faq.q} className="cluv-accordion-item">
                  <button
                    type="button"
                    className="cluv-accordion-trigger"
                    onClick={() => onToggleFaq(idx)}
                    aria-expanded={isOpen}
                    aria-controls={bodyId}
                  >
                    <span>{faq.q}</span>
                    <ChevronDown size={18} className={`cluv-accordion-chevron ${isOpen ? 'rotate' : ''}`} />
                  </button>
                  {isOpen && (
                    <div id={bodyId} className="cluv-accordion-body cluv-animate-fade">
                      <p>{faq.a}</p>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* 9. SECTION PENUTUP */}
      <section className="landing-section cluv-relative cluv-overflow-hidden">
        <div className="ambient-skincare-decorations" aria-hidden="true">
          <div className="ambient-decor decor-cta-left cluv-animate-float">
            <svg width="68" height="44" viewBox="0 0 64 42" fill="none">
              <path
                d="M18 36h28a12 12 0 0 0 0-24 16 16 0 0 0-30-2A10 10 0 0 0 18 36z"
                fill="var(--cluv-rose-line)"
                fillOpacity="0.45"
              />
            </svg>
          </div>
          <div className="ambient-decor decor-cta-right cluv-animate-float">
            <svg width="60" height="38" viewBox="0 0 64 42" fill="none">
              <path
                d="M18 36h28a12 12 0 0 0 0-24 16 16 0 0 0-30-2A10 10 0 0 0 18 36z"
                fill="var(--cluv-teal-line)"
                fillOpacity="0.5"
              />
            </svg>
          </div>
        </div>

        <div className="landing-container cluv-relative cluv-z-1">
          <div className="final-cta-container cluv-reveal is-zoom">
            <div className="cluv-badge is-rose cluv-mx-auto cluv-mb-3">
              <Heart size={14} />
              <span>Siap Merawat Lebih Terarah</span>
            </div>
            <h2 className="cluv-title-section">
              Kenali Kondisi Kulitmu Hari Ini, Pantau Pelan-pelan Selama 28 Hari
            </h2>
            <p className="cluv-subtitle cluv-mt-3 cluv-mb-6 cluv-mx-auto cluv-max-w-sm">
              Siklus regenerasi alami kulit berlangsung sekitar 28 hari. Mulai langkah pertamamu dengan
              pemetaan yang tenang dan daftar komposisi yang lebih jelas.
            </p>
            <div className="cluv-btn-group is-center is-stack-mobile">
              {isLoggedIn ? (
                <Link to="/dashboard" className="cluv-btn is-primary is-lg landing-cta-btn">
                  <LayoutDashboard size={16} />
                  <span>Buka Dashboard Saya</span>
                  <ArrowRight size={16} />
                </Link>
              ) : (
                <Link to="/register" className="cluv-btn is-primary is-lg landing-cta-btn">
                  <Heart size={16} />
                  <span>Mulai Skin Assessment Gratis</span>
                  <ArrowRight size={16} />
                </Link>
              )}
              <Link to="/download" className="cluv-btn is-secondary is-lg landing-cta-btn">
                <Smartphone size={16} />
                <span>Unduh Aplikasi Android</span>
              </Link>
            </div>

            <div className="cluv-trust-strip cluv-mt-4">
              <span className="cluv-trust-item">
                <CheckCircle2 size={14} className="cluv-trust-icon cluv-text-teal" />
                <span>Gratis Pendaftaran</span>
              </span>
              <span className="cluv-trust-dot">•</span>
              <span className="cluv-trust-item">
                <CheckCircle2 size={14} className="cluv-trust-icon cluv-text-teal" />
                <span>Tanpa Kartu Kredit</span>
              </span>
              <span className="cluv-trust-dot">•</span>
              <span className="cluv-trust-item">
                <ShieldCheck size={14} className="cluv-trust-icon cluv-text-teal" />
                <span>Kendali Privasi UU PDP</span>
              </span>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
