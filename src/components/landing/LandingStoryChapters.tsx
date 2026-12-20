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
              <span>Masalah Sehari-hari</span>
            </div>
            <h2 className="cluv-title-section">Pernah Mengalami Kebingungan Ini Saat Merawat Kulit?</h2>
            <p className="cluv-subtitle cluv-mt-3">
              Sering kali kulit bukan rewel tanpa sebab—kita hanya kekurangan konteks yang jujur sebelum
              memakai atau membeli produk baru.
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
              <span>Tiga Fitur Utama Skincluv</span>
            </div>
            <h2 className="cluv-title-section">Tiga Langkah Praktis di Satu Aplikasi Ringan</h2>
            <p className="cluv-subtitle cluv-mt-3">
              Dirancang untuk dipakai harian sebelum merawat wajah atau sebelum checkout di toko, dengan
              bahasa sederhana tanpa istilah teknis yang membingungkan.
            </p>
          </div>

          <div className="cluv-grid cols-3 cluv-reveal-group">
            <div className="feature-showcase-card cluv-hover-lift">
              <div className="feature-mock-screen">
                <div className="feature-mock-tag teal">
                  <Camera size={14} />
                  <span>Pemetaan 3 Zona Wajah</span>
                </div>
                <div className="feature-mock-tag mint">
                  <Smile size={14} />
                  <span>Skor 78 • Hidrasi Perlu Dijaga</span>
                </div>
              </div>
              <div className="cluv-badge is-gold cluv-mb-2 cluv-self-start">
                <Sun size={12} />
                <span>Pagi / Rutin</span>
              </div>
              <h3 className="cluv-title-card">AI Skin Assessment</h3>
              <p className="cluv-body cluv-mt-2">
                Unggah satu foto natural dekat cahaya alami. Sistem memvalidasi kelayakan foto (0 AI Credits
                jika gagal) lalu memetakan Dahi, Pipi/T-Zone, dan Dagu secara terstruktur.
              </p>
            </div>

            <div className="feature-showcase-card cluv-hover-lift">
              <div className="feature-mock-screen">
                <div className="feature-mock-tag mint">
                  <CheckCircle2 size={14} />
                  <span>Niacinamide: Sesuai Profil</span>
                </div>
                <div className="feature-mock-tag amber">
                  <ShoppingBag size={14} />
                  <span>Retinol + AHA: Pisahkan Waktu Pakai</span>
                </div>
              </div>
              <div className="cluv-badge is-teal cluv-mb-2 cluv-self-start">
                <Scan size={12} />
                <span>Sebelum Beli</span>
              </div>
              <h3 className="cluv-title-card">Analisis Komposisi</h3>
              <p className="cluv-body cluv-mt-2">
                Foto tabel komposisi (INCI) di kemasan atau tempel daftar bahannya. Lihat skor kesesuaian
                formula, potensi komedogenik, serta peringatan bahan berisiko bagi profil kulitmu.
              </p>
            </div>

            <div className="feature-showcase-card cluv-hover-lift">
              <div className="feature-mock-screen is-chat">
                <div className="feature-mock-chat-bubble user">Toner dulu atau serum dulu malam ini?</div>
                <div className="feature-mock-chat-bubble assistant">
                  <span className="cluv-inline-flex cluv-items-center cluv-gap-1">
                    Pakai toner menghidrasi dulu ya, tunggu meresap sebentar baru lanjutkan serumnya.
                    <Flower2 size={14} className="cluv-text-rose cluv-flex-shrink-0" />
                  </span>
                </div>
              </div>
              <div className="cluv-badge is-purple cluv-mb-2 cluv-self-start">
                <Moon size={12} />
                <span>Konsultasi AI</span>
              </div>
              <h3 className="cluv-title-card">Skinsistant AI</h3>
              <p className="cluv-body cluv-mt-2">
                Tanyakan urutan pemakaian produk atau pertimbangan bahan aktif kapan saja. Konteks riwayat scan
                hanya dibaca jika Anda mengaktifkan izin privasi.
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
              <span>Langkah 1 • Pemetaan Rutin</span>
            </div>
            <h2 className="cluv-title-section">Mulai dari 3 Kebiasaan Pagi yang Terukur</h2>
            <p className="cluv-subtitle cluv-mt-3">
              Alih-alih menumpuk banyak produk baru sekaligus, gunakan observasi berkala agar perubahan kulit
              terbaca lebih jernih.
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
                <strong>Komitmen Skincluv:</strong> Skor 0–100 dan grafik tren 28 hari kami hadir sebagai
                panduan perawatan, bukan alat penentu benar-salah. Selisih di bawah 5 poin atau rentang kurang
                dari 7 hari selalu kami tandai sebagai variasi cahaya dan sudut foto yang wajar.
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
                <span>Langkah 2 • Sebelum Belanja</span>
              </div>
              <h2 className="cluv-title-section">Ragu di Depan Rak Toko atau Keranjang Belanja?</h2>
              <p className="cluv-subtitle cluv-mt-3">
                Promo sedang ramai, botolnya menarik, dan semua orang membicarakannya. Sebelum menekan tombol
                bayar, sempatkan cek:{' '}
                <em>&ldquo;Cocokkah formulanya dengan profil kulitku sekarang?&rdquo;</em>
              </p>
              <p className="cluv-body cluv-mt-2">
                Gunakan Analisis Komposisi lewat foto kemasan atau salinan daftar INCI. Sistem memeriksa
                kecocokan bahan, peringatan iritasi kulit sensitif, dan kombinasi bahan aktif:
              </p>
              <div className="story-dialogue-card cluv-mt-3">
                <div className="dialogue-bubble friend">
                  <div className="dialogue-meta">
                    <Heart size={13} />
                    <span>Skinsistant AI</span>
                  </div>
                  &ldquo;Formula pelembap ini ringan untuk kulit berminyak. Namun karena serum malammu sudah
                  memakai eksfoliator kuat, sebaiknya pisahkan jadwal pemakaian agar skin barrier tetap
                  nyaman.&rdquo;
                </div>
              </div>
            </div>

            <div className="sweet-story-img-frame cluv-reveal is-right">
              <img
                src="/images/skincare-routine-warmth.webp"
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
                <span>Langkah 3 • Ruang Konsultasi Pribadi</span>
              </div>
              <h2 className="cluv-title-section cluv-text-white">
                Tanya Jawab Rutinitas Tanpa Bingung Sendiri
              </h2>
              <p className="cluv-subtitle cluv-mt-3 landing-night-sub">
                Sepulang beraktivitas, wajar muncul pertanyaan sederhana:{' '}
                <em>&ldquo;Kenapa pipiku terasa kering setelah seharian di ruangan ber-AC, ya?&rdquo;</em>
              </p>
              <p className="cluv-body cluv-mt-2 landing-night-body">
                Skinsistant AI merangkum jawaban edukatif berdasarkan profil kulit Anda beserta aturan interaksi
                bahan dari basis data Skincluv—bukan sekadar tebakan acak.
              </p>
              <div className="cluv-trust-strip is-left cluv-mt-5">
                <span className="cluv-trust-item landing-night-sub">
                  <Lock size={14} className="cluv-trust-icon cluv-text-teal" />
                  <span>Kendali Izin Memori (UU PDP)</span>
                </span>
                <span className="cluv-trust-dot landing-night-dot">•</span>
                <span className="cluv-trust-item landing-night-sub">
                  <Trash2 size={14} className="cluv-trust-icon cluv-text-rose" />
                  <span>Hapus Riwayat Kapan Saja</span>
                </span>
              </div>
            </div>

            <div className="story-dialogue-card night-card cluv-reveal is-right">
              <div className="dialogue-bubble user">
                &ldquo;Hari ini seharian di ruang ber-AC, pipiku terasa agak ketarik dan kering…&rdquo;
              </div>
              <div className="dialogue-bubble friend">
                <div className="dialogue-meta">
                  <Heart size={13} />
                  <span>Skinsistant AI</span>
                </div>
                &ldquo;Jika kulit terasa kering setelah terpapar AC, malam ini cukup fokus ke pembersih lembut
                tanpa bilas berulang, pelembap berfokus hidrasi, dan tunda dulu bahan aktif yang berisiko
                membuat kulit kering. Besok pagi jangan lupa sunscreen ya.&rdquo;
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
