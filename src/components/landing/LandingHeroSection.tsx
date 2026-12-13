// src/components/landing/LandingHeroSection.tsx
// Hero section Landing Page Skincluv (zero inline style, zero #hex, Lucide icons only).

import { Link } from 'react-router-dom'
import { Cloud, Gift, Heart, LayoutDashboard, ShieldCheck, Smartphone, Sparkles } from 'lucide-react'

interface LandingHeroSectionProps {
  isLoggedIn: boolean
}

export function LandingHeroSection({ isLoggedIn }: LandingHeroSectionProps) {
  return (
    <section className="landing-hero-wrapper">
      <div className="ambient-skincare-decorations" aria-hidden="true">
        <div className="ambient-decor decor-cloud-1 cluv-animate-float">
          <svg width="60" height="38" viewBox="0 0 64 42" fill="none">
            <path
              d="M18 36h28a12 12 0 0 0 0-24 16 16 0 0 0-30-2A10 10 0 0 0 18 36z"
              fill="var(--cluv-teal-line)"
              fillOpacity="0.55"
            />
          </svg>
        </div>
        <div className="ambient-decor decor-star-1 cluv-animate-pulse">
          <Sparkles size={22} className="cluv-text-amber" />
        </div>
        <div className="ambient-decor decor-cloud-2 cluv-animate-float">
          <svg width="74" height="48" viewBox="0 0 64 42" fill="none">
            <path
              d="M18 36h28a12 12 0 0 0 0-24 16 16 0 0 0-30-2A10 10 0 0 0 18 36z"
              fill="var(--cluv-gold-line)"
              fillOpacity="0.5"
            />
          </svg>
        </div>
        <div className="ambient-decor decor-heart-1 cluv-animate-float">
          <Heart size={18} className="cluv-text-rose" />
        </div>
      </div>

      <div className="landing-container cluv-relative cluv-z-1">
        <div className="landing-hero-grid">
          <div>
            <div className="cluv-badge is-teal cluv-animate-fade">
              <Sparkles size={14} />
              <span>Teman Tenang Meja Riasmu</span>
            </div>

            <h1 className="cluv-title-hero cluv-animate-fade">
              Rawat Kulitmu Pelan-pelan, Tanpa Rasa Cemas.
            </h1>

            <p className="cluv-lead cluv-animate-fade cluv-stagger-1 cluv-mt-4 landing-hero-lead">
              Cukup satu foto santai di depan cermin. Skinsistant membantumu membaca kebutuhan kulit harian
              dan mencocokkan skincare yang tepat — tanpa vonis angka, tanpa bikin overthinking.
            </p>

            <div className="cluv-btn-group is-stack-mobile cluv-mt-6">
              {isLoggedIn ? (
                <Link to="/dashboard" className="cluv-btn is-primary is-lg">
                  <LayoutDashboard size={16} />
                  <span>Buka Dashboard</span>
                </Link>
              ) : (
                <Link to="/register" className="cluv-btn is-primary is-lg">
                  <Heart size={16} />
                  <span>Yuk, Mulai Cerita Kulitmu</span>
                </Link>
              )}
              <Link to="/download" className="cluv-btn is-secondary is-lg">
                <Smartphone size={16} />
                <span>Unduh Aplikasi Android</span>
              </Link>
            </div>

            <div className="cluv-trust-strip is-left cluv-mt-4">
              <span className="cluv-trust-item">
                <Heart size={14} className="cluv-trust-icon cluv-text-rose" />
                <span>Tanpa Vonis Menghakimi</span>
              </span>
              <span className="cluv-trust-dot">•</span>
              <span className="cluv-trust-item">
                <Gift size={14} className="cluv-trust-icon cluv-text-teal" />
                <span>Gratis AI Credits Pertama</span>
              </span>
              <span className="cluv-trust-dot">•</span>
              <span className="cluv-trust-item">
                <ShieldCheck size={14} className="cluv-trust-icon cluv-text-teal" />
                <span>Privasi Dilindungi UU PDP</span>
              </span>
            </div>
          </div>

          <div>
            <div className="sweet-hero-photo-wrap">
              <div className="sweet-floating-sticker top-left cluv-animate-float">
                <Cloud size={14} className="cluv-text-teal" />
                <span>Santai Dulu</span>
              </div>
              <div className="sweet-floating-sticker top-right cluv-animate-pulse">
                <Sparkles size={14} className="cluv-text-gold" />
                <span>Glowing Alami</span>
              </div>

              <img
                src="/images/notion-2d-girl.jpg"
                alt="Ilustrasi manis 2D cermin selfie santai ditemani stiker skincare"
                className="sweet-hero-img"
                width={600}
                height={600}
                fetchPriority="high"
                decoding="async"
              />
              <div className="sweet-hero-floating-bubble cluv-animate-float">
                <div className="cluv-flex-row cluv-gap-2 cluv-mb-1">
                  <Heart size={14} className="cluv-text-rose" />
                  <span className="cluv-font-bold cluv-text-muted landing-bubble-meta">
                    Skinsistant • Menemanimu
                  </span>
                </div>
                <p className="cluv-font-semibold cluv-m-0 cluv-line-relaxed landing-bubble-text">
                  &ldquo;Tarik napas dulu ya. Kemerahan ini wajar karena semalam tidurmu kurang lelap.
                  Hari ini kita rawat pelan-pelan tanpa panik.&rdquo;
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
