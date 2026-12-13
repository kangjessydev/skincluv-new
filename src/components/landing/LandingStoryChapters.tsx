// src/components/landing/LandingStoryChapters.tsx
// Seksi cerita 2-5 Landing Page (Relatable Moments, 3 Superpowers, Babak 1-3 — Invarian 13/19/23).

import {
  Camera, CheckCircle2, Clock, Flower2, Heart, Layers, Lock,
  Moon, Scan, ShoppingBag, Smile, Sparkles, Sun, Trash2,
} from 'lucide-react'
import { MORNING_STEPS, PROBLEM_CARDS, type ProblemCardData } from './landingData'

function renderProblemIcon(name: ProblemCardData['iconName'], toneClass: string) {
  if (name === 'bag') return <ShoppingBag size={20} className={toneClass} />
  if (name === 'layers') return <Layers size={20} className={toneClass} />
  return <Heart size={20} className={toneClass} />
}

export function LandingStoryChapters() {
  return (
    <>
      {/* 2. THE RELATABLE MOMENT */}
      <section className="landing-section">
        <div className="landing-container">
          <div className="cluv-section-header cluv-reveal">
            <div className="cluv-badge is-rose cluv-mb-3">
              <Clock size={14} />
              <span>Cerita Sehari-hari</span>
            </div>
            <h2 className="cluv-title-section">Pernah Ngerasain Momen-momen Sepi Ini?</h2>
            <p className="cluv-subtitle cluv-mt-3">
              Bukan salahmu kalau selama ini merawat kulit terasa melelahkan. Kadang kita cuma lelah
              dibanjiri janji muluk dan istilah rumit.
            </p>
          </div>

          <div className="sweet-problem-grid cluv-reveal-group">
            {PROBLEM_CARDS.map((card) => (
              <div key={card.quote} className={`sweet-problem-card ${card.tintClass} cluv-hover-lift`}>
                <div className="sweet-icon-circle">{renderProblemIcon(card.iconName, card.iconToneClass)}</div>
                <h3 className="cluv-title-card">{card.quote}</h3>
                <p className="cluv-body">{card.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2.5 THE 3 SUPERPOWERS */}
      <section className="landing-section alt-surface">
        <div className="landing-container">
          <div className="cluv-section-header cluv-reveal">
            <div className="cluv-badge is-teal cluv-mb-3">
              <Sparkles size={14} />
              <span>Tiga Sentuhan di Ponselmu</span>
            </div>
            <h2 className="cluv-title-section">Bukan Software Rumit, Cukup Tiga Hal Sederhana Ini</h2>
            <p className="cluv-subtitle cluv-mt-3">
              Langsung bisa kamu rasakan manfaatnya dalam hitungan detik. Tanpa istilah medis yang bikin
              bingung dan tanpa menakut-nakuti.
            </p>
          </div>

          <div className="cluv-grid cols-3 cluv-reveal-group">
            <div className="feature-showcase-card cluv-hover-lift">
              <div className="feature-mock-screen">
                <div className="feature-mock-tag teal">
                  <Camera size={14} />
                  <span>Cermin Alami 3 Detik</span>
                </div>
                <div className="feature-mock-tag mint">
                  <Smile size={14} />
                  <span>Kulit Butuh Hidrasi Lembut</span>
                </div>
              </div>
              <div className="cluv-badge is-gold cluv-mb-2 cluv-self-start">
                <Sun size={12} />
                <span>07:00 Pagi</span>
              </div>
              <h3 className="cluv-title-card">Biar Gak Ragu Mau Pakai Apa Hari Ini</h3>
              <p className="cluv-body cluv-mt-2">
                Cukup 1 foto santai di dekat jendela tanpa bedak. Langsung tahu kondisi kulitmu tanpa vonis
                angka yang bikin insecure.
              </p>
            </div>

            <div className="feature-showcase-card cluv-hover-lift">
              <div className="feature-mock-screen">
                <div className="feature-mock-tag mint">
                  <CheckCircle2 size={14} />
                  <span>Niacinamide: Cocok &amp; Ramah</span>
                </div>
                <div className="feature-mock-tag amber">
                  <ShoppingBag size={14} />
                  <span>Ada Retinol: Jangan barengan serum!</span>
                </div>
              </div>
              <div className="cluv-badge is-teal cluv-mb-2 cluv-self-start">
                <Scan size={12} />
                <span>Di Toko / Kasir</span>
              </div>
              <h3 className="cluv-title-card">Cegah Salah Beli Sebelum Boncos</h3>
              <p className="cluv-body cluv-mt-2">
                Tertarik racun skincare viral di medsos? Foto kardus belakangnya. Kami bacakan jujur
                bahannya cocok atau malah bikin bruntusan.
              </p>
            </div>

            <div className="feature-showcase-card cluv-hover-lift">
              <div className="feature-mock-screen is-chat">
                <div className="feature-mock-chat-bubble user">Toner dulu apa serum dulu ya?</div>
                <div className="feature-mock-chat-bubble assistant">
                  <span className="cluv-inline-flex cluv-items-center cluv-gap-1">
                    Toner dulu ya manis, tepuk pelan baru lanjut serumnya!
                    <Flower2 size={14} className="cluv-text-rose cluv-flex-shrink-0" />
                  </span>
                </div>
              </div>
              <div className="cluv-badge is-purple cluv-mb-2 cluv-self-start">
                <Moon size={12} />
                <span>21:30 Malam</span>
              </div>
              <h3 className="cluv-title-card">Gak Ada Pertanyaan yang Terlalu Sepele</h3>
              <p className="cluv-body cluv-mt-2">
                Bingung urutan layering atau kulit lagi perih kena AC kantor? Tanya kapan saja, dijawab ramah
                kayak bestie sendiri tanpa rasa takut.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. BABAK 1: 07:00 PAGI */}
      <section className="landing-section alt-surface cluv-relative cluv-overflow-hidden">
        <div className="ambient-skincare-decorations" aria-hidden="true">
          <div className="ambient-decor decor-sun-morning cluv-animate-pulse">
            <Sun size={32} className="cluv-text-amber" />
          </div>
          <div className="ambient-decor decor-dew-left cluv-animate-float">
            <svg width="48" height="32" viewBox="0 0 64 42" fill="none">
              <path d="M18 36h28a12 12 0 0 0 0-24 16 16 0 0 0-30-2A10 10 0 0 0 18 36z" fill="var(--cluv-gold-line)" fillOpacity="0.45" />
            </svg>
          </div>
        </div>

        <div className="landing-container cluv-relative cluv-z-1">
          <div className="cluv-section-header cluv-reveal">
            <div className="cluv-badge is-gold cluv-mb-3">
              <Sun size={14} />
              <span>Babak 1 • 07:00 Pagi</span>
            </div>
            <h2 className="cluv-title-section">Alih-alih Panik Menumpuk Produk, Cukup 3 Langkah Tenang Ini</h2>
            <p className="cluv-subtitle cluv-mt-3">
              Gak ada istilah medis rumit atau grafik angka yang bikin overthinking. Hanya langkah sederhana
              yang bikin kamu merasa didengar.
            </p>
          </div>

          <div className="steps-calm-grid cluv-reveal-group">
            {MORNING_STEPS.map((step) => (
              <div key={step.num} className="step-calm-card cluv-hover-lift">
                <div className="step-num-pill cluv-tabular-nums">{step.num}</div>
                <h3 className="cluv-title-card">{step.title}</h3>
                <p className="cluv-body">{step.description}</p>
              </div>
            ))}
          </div>

          <div className="cluv-alert is-info cluv-reveal is-zoom cluv-mt-7 cluv-mx-auto cluv-max-w-md">
            <Sparkles size={18} className="cluv-alert-icon" />
            <div className="cluv-alert-content">
              <p className="cluv-body cluv-m-0 cluv-font-semibold cluv-text-center">
                <strong>Janji Manis Skincluv:</strong> Kami tidak pernah memberi angka merah 40/100 pada
                wajahmu. Karena kulit adalah organ hidup yang butuh dipahami, bukan kertas ujian yang dihakimi.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. BABAK 2: 14:00 SIANG */}
      <section className="landing-section">
        <div className="landing-container">
          <div className="sweet-deep-dive-row reversed">
            <div className="sweet-deep-dive-text cluv-reveal is-left">
              <div className="cluv-badge is-teal cluv-mb-3">
                <ShoppingBag size={14} />
                <span>Babak 2 • 14:00 Siang</span>
              </div>
              <h2 className="cluv-title-section">Berdiri Ragu di Depan Rak Toko Kosmetik</h2>
              <p className="cluv-subtitle cluv-mt-3">
                Lagi scroll keranjang olshop atau berdiri di lorong toko kecantikan? Rasanya pengen beli
                semua botol yang lagi viral. Tapi dalam hati ragu:{' '}
                <em>&ldquo;Bakal cocok gak ya di kulitku? Jangan-jangan malah bikin bruntusan lagi.&rdquo;</em>
              </p>
              <p className="cluv-body cluv-mt-2">
                Cukup foto kardus belakangnya. Skinsistant bakal bacain kandungannya secara jujur, kayak
                sahabat yang berdiri di sampingmu sambil berbisik:
              </p>
              <div className="story-dialogue-card cluv-mt-3">
                <div className="dialogue-bubble friend">
                  <div className="dialogue-meta">
                    <Heart size={13} />
                    <span>Skinsistant</span>
                  </div>
                  &ldquo;Bahan pencerahnya bagus kok, tapi pelembapmu yang di meja rias udah punya kandungan
                  Niacinamide tinggi. Kalau digabung rawan perih. Mending simpan dulu uangmu ya!&rdquo;
                </div>
              </div>
            </div>

            <div className="sweet-story-img-frame cluv-reveal is-right">
              <img
                src="/images/skincare-routine-warmth.jpg"
                alt="Botol skincare di meja rias yang hangat"
                className="sweet-story-img"
                width={560} height={420} loading="lazy" decoding="async"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 5. BABAK 3: 21:30 MALAM */}
      <section className="landing-section night-surface cluv-relative cluv-overflow-hidden">
        <div className="ambient-skincare-decorations" aria-hidden="true">
          <div className="ambient-decor decor-moon-night cluv-animate-float">
            <Moon size={34} className="cluv-text-purple" />
          </div>
          <div className="ambient-decor decor-star-night-1 cluv-animate-pulse">
            <Sparkles size={20} className="cluv-text-teal" />
          </div>
          <div className="ambient-decor decor-star-night-2 cluv-animate-pulse">
            <Sparkles size={16} className="cluv-text-purple" />
          </div>
        </div>

        <div className="landing-container cluv-relative cluv-z-1">
          <div className="sweet-deep-dive-row">
            <div className="sweet-deep-dive-text cluv-reveal is-left">
              <div className="cluv-badge is-purple cluv-mb-3">
                <Moon size={14} />
                <span>Babak 3 • 21:30 Malam</span>
              </div>
              <h2 className="cluv-title-section cluv-text-white">
                Ruang Curhat Waktu Lampu Kamar Mulai Redup
              </h2>
              <p className="cluv-subtitle cluv-mt-3 landing-night-sub">
                Setelah seharian lelah beraktivitas dan cuci muka, kadang pikiran malam mulai datang:{' '}
                <em>&ldquo;Kapan ya kulitku bisa tenang sepenuhnya?&rdquo;</em>
              </p>
              <p className="cluv-body cluv-mt-2 landing-night-body">
                Di sini, kamu punya ruang aman untuk cerita apa saja. Tanyakan urutan skincare malam, keluhkan
                kulit yang seharian kering kena AC, tanpa takut dianggap berlebihan.
              </p>
              <div className="cluv-trust-strip is-left cluv-mt-5">
                <span className="cluv-trust-item landing-night-sub">
                  <Lock size={14} className="cluv-trust-icon cluv-text-teal" />
                  <span>Rahasia Diary 100% Aman</span>
                </span>
                <span className="cluv-trust-dot landing-night-dot">•</span>
                <span className="cluv-trust-item landing-night-sub">
                  <Trash2 size={14} className="cluv-trust-icon cluv-text-rose" />
                  <span>Bisa Dihapus Kapan Saja</span>
                </span>
              </div>
            </div>

            <div className="story-dialogue-card night-card cluv-reveal is-right">
              <div className="dialogue-bubble user">
                &ldquo;Hari ini seharian kena AC kantor, pipiku rasanya ketarik dan kering banget...&rdquo;
              </div>
              <div className="dialogue-bubble friend">
                <div className="dialogue-meta">
                  <Heart size={13} />
                  <span>Skinsistant</span>
                </div>
                &ldquo;Paham banget rasanya. Malam ini oleskan pelembapmu sedikit lebih tebal ya, kayak selimut
                tidur buat kulit. Jangan lupa minum segelas air hangat sekarang, terus istirahat yang nyenyak.
                Kamu udah hebat hari ini!&rdquo;
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
