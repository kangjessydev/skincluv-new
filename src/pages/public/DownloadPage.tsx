import { useState } from 'react'
import {
  Smartphone,
  Download,
  ShieldCheck,
  Camera,
  Zap,
  CheckCircle2,
  HelpCircle,
  ChevronDown,
  Sparkles,
} from 'lucide-react'
import { Alert } from '@/components/ui'
import { useScrollReveal } from '@/hooks/useScrollReveal'

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim().replace(/\/+$/, '') || ''
const APK_DOWNLOAD_URL = SUPABASE_URL
  ? `${SUPABASE_URL}/storage/v1/object/public/app-releases/skincluv.apk?download=skincluv.apk`
  : ''
const APK_VERSION = (import.meta.env.VITE_APK_VERSION as string | undefined)?.trim() || '1.0'
const APK_SIZE = (import.meta.env.VITE_APK_SIZE as string | undefined)?.trim() || '24.3 MB'

interface DownloadFaqItem {
  q: string
  a: string
}

const FAQ_LIST: DownloadFaqItem[] = [
  {
    q: 'Kenapa muncul peringatan "File mungkin berbahaya" saat mengunduh?',
    a: 'Peringatan tersebut adalah mekanisme keamanan standar bawaan sistem operasi Android untuk setiap file aplikasi (.apk) yang diunduh langsung dari browser di luar Google Play Store. File APK Skincluv ini bersih dan bersumber langsung dari server resmi kami.',
  },
  {
    q: 'Apakah semua data profil dan AI Credits saya tetap tersinkronisasi?',
    a: 'Ya, seluruh data tersimpan aman di cloud. Begitu Anda menginstal aplikasi dan login menggunakan akun yang sama, riwayat scan, profil kulit, dan saldo AI Credits Anda otomatis tersinkronisasi persis seperti di web.',
  },
  {
    q: 'Berapa versi Android minimal yang didukung?',
    a: `Aplikasi Skincluv mendukung Android versi 8.0 (Oreo) ke atas hingga Android terbaru. Ukuran paket aplikasi ringan (${APK_SIZE}) sehingga tidak membebani memori ponsel Anda.`,
  },
  {
    q: 'Bagaimana cara memperbarui aplikasi jika ada versi baru di kemudian hari?',
    a: 'Anda cukup mengunjungi kembali halaman ini kapan saja untuk mengunduh versi pembaruan terbaru. Akun dan data Anda tidak akan terhapus saat memperbarui instalasi aplikasi.',
  },
]

export default function DownloadPage() {
  useScrollReveal()
  const [openFaq, setOpenFaq] = useState<number | null>(null)

  const toggleFaq = (index: number) => {
    setOpenFaq(openFaq === index ? null : index)
  }

  return (
    <div className="cluv-page cluv-surface-public">
      {/* 1. HERO SECTION */}
      <section className="cluv-section">
        <div className="cluv-container is-md">
          <header className="cluv-section-header">
            <div className="cluv-badge is-teal cluv-mb-3">
              <Smartphone size={14} />
              <span>Aplikasi Resmi Android • APK Bebas Iklan</span>
            </div>
            <h1 className="cluv-title-hero">Rawat Kulitmu Lebih Leluasa Langsung dari Ponsel</h1>
            <p className="cluv-lead cluv-mt-3">
              Gunakan kamera ponsel secara instan tanpa repot membuka browser. Observasi kondisi kulit,
              analisis komposisi skincare, dan konsultasi dengan Skinsistant AI dalam satu ketukan.
            </p>
          </header>

          {/* MAIN DOWNLOAD CARD */}
          <div className="cluv-card cluv-mb-8">
            <div className="cluv-flex-col cluv-gap-5 cluv-items-center cluv-text-center">
              <div className="cluv-card-icon-wrap is-lg is-teal cluv-mb-0">
                <Smartphone size={28} />
              </div>

              <div>
                <h2 className="cluv-title-card">Skincluv untuk Android</h2>
                <div className="cluv-flex cluv-flex-wrap cluv-gap-2 cluv-justify-center cluv-mt-2">
                  <span className="cluv-badge is-teal is-sm">Versi {APK_VERSION} (Build Resmi)</span>
                  <span className="cluv-badge is-gold is-sm cluv-tabular-nums">Ukuran: {APK_SIZE}</span>
                  <span className="cluv-badge is-slate is-sm">Android 8.0+</span>
                </div>
              </div>

              <div className="cluv-flex-col cluv-gap-3 cluv-items-center cluv-w-full cluv-max-w-xs">
                {APK_DOWNLOAD_URL ? (
                  <a
                    href={APK_DOWNLOAD_URL}
                    download="skincluv.apk"
                    className="cluv-btn is-primary is-lg is-block"
                  >
                    <Download size={18} />
                    <span>Unduh File APK Langsung</span>
                  </a>
                ) : (
                  <>
                    <button type="button" disabled className="cluv-btn is-primary is-lg is-block">
                      <Download size={18} />
                      <span>Tautan APK Belum Tersedia</span>
                    </button>
                    <Alert variant="warning" compact className="cluv-w-full cluv-text-left">
                      Konfigurasi server unduhan APK belum diatur pada environment ini.
                    </Alert>
                  </>
                )}

                <p className="cluv-caption cluv-text-muted">
                  Unduh gratis • Bebas iklan • Tanpa auto-debit
                </p>
              </div>

              <div className="cluv-trust-strip is-center cluv-mt-2">
                <span className="cluv-trust-item">
                  <ShieldCheck size={14} className="cluv-trust-icon cluv-text-teal" />
                  <span>Enkripsi Standar UU PDP</span>
                </span>
                <span className="cluv-trust-dot">•</span>
                <span className="cluv-trust-item">
                  <Zap size={14} className="cluv-trust-icon cluv-text-teal" />
                  <span>Kamera Instan Tanpa Lag</span>
                </span>
              </div>
            </div>
          </div>

          {/* 2. PANDUAN 3 LANGKAH INSTALASI */}
          <div className="cluv-section-header cluv-reveal cluv-mt-8">
            <div className="cluv-badge is-gold cluv-mb-2">
              <Sparkles size={13} />
              <span>Panduan Cepat</span>
            </div>
            <h2 className="cluv-title-section">3 Langkah Mudah Memasang APK di HP</h2>
            <p className="cluv-subtitle cluv-mt-2">
              Karena diunduh langsung dari web resmi kami, berikut cara memasangnya:
            </p>
          </div>

          <div className="cluv-grid cols-3 cluv-reveal-group cluv-mb-8">
            <div className="cluv-card">
              <div className="cluv-badge is-teal cluv-mb-3 cluv-tabular-nums">Langkah 1</div>
              <h3 className="cluv-title-card cluv-mb-2">Unduh File APK</h3>
              <p className="cluv-body cluv-text-muted">
                Klik tombol <strong>Unduh File APK Langsung</strong> di atas. File akan otomatis tersimpan di
                folder Unduhan (Downloads) ponsel Anda.
              </p>
            </div>

            <div className="cluv-card">
              <div className="cluv-badge is-gold cluv-mb-3 cluv-tabular-nums">Langkah 2</div>
              <h3 className="cluv-title-card cluv-mb-2">Beri Izin Instalasi</h3>
              <p className="cluv-body cluv-text-muted">
                Buka notifikasi unduhan. Jika muncul konfirmasi keamanan, pilih <strong>Tetap Download</strong>{' '}
                lalu aktifkan <em>&quot;Izinkan dari sumber ini&quot;</em>.
              </p>
            </div>

            <div className="cluv-card">
              <div className="cluv-badge is-teal cluv-mb-3 cluv-tabular-nums">Langkah 3</div>
              <h3 className="cluv-title-card cluv-mb-2">Pasang &amp; Buka</h3>
              <p className="cluv-body cluv-text-muted">
                Ketuk tombol <strong>Install</strong>. Setelah selesai, buka aplikasi Skincluv dan login
                dengan akun Anda seperti biasa.
              </p>
            </div>
          </div>

          {/* 3. KEUNGGULAN VERSI MOBILE */}
          <div className="cluv-card cluv-reveal cluv-mb-8">
            <h2 className="cluv-title-card cluv-mb-4">Kenapa Lebih Nyaman Menggunakan Aplikasi?</h2>
            <div className="cluv-grid cols-2 cluv-gap-4">
              <div className="cluv-flex cluv-gap-3 cluv-items-start">
                <div className="cluv-card-icon-wrap is-teal is-sm cluv-flex-shrink-0">
                  <Camera size={18} />
                </div>
                <div>
                  <h3 className="cluv-title-card is-sm">Akses Kamera Instan</h3>
                  <p className="cluv-caption cluv-text-muted">
                    Tak ada lagi popup izin kamera browser yang sering ter-reset atau gagal mendeteksi webcam.
                  </p>
                </div>
              </div>

              <div className="cluv-flex cluv-gap-3 cluv-items-start">
                <div className="cluv-card-icon-wrap is-teal is-sm cluv-flex-shrink-0">
                  <Zap size={18} />
                </div>
                <div>
                  <h3 className="cluv-title-card is-sm">Lebih Hemat Kuota</h3>
                  <p className="cluv-caption cluv-text-muted">
                    Tampilan antarmuka disimpan di dalam ponsel, sehingga data hanya dipakai saat analisis AI
                    berjalan.
                  </p>
                </div>
              </div>

              <div className="cluv-flex cluv-gap-3 cluv-items-start">
                <div className="cluv-card-icon-wrap is-teal is-sm cluv-flex-shrink-0">
                  <CheckCircle2 size={18} />
                </div>
                <div>
                  <h3 className="cluv-title-card is-sm">Pengalaman Lebih Mulus</h3>
                  <p className="cluv-caption cluv-text-muted">
                    Navigasi layar penuh tanpa bilah alamat browser yang mengganggu saat membaca hasil analisis.
                  </p>
                </div>
              </div>

              <div className="cluv-flex cluv-gap-3 cluv-items-start">
                <div className="cluv-card-icon-wrap is-teal is-sm cluv-flex-shrink-0">
                  <ShieldCheck size={18} />
                </div>
                <div>
                  <h3 className="cluv-title-card is-sm">Perlindungan Privasi Penuh</h3>
                  <p className="cluv-caption cluv-text-muted">
                    Mematuhi UU PDP No. 27/2022. Foto pemindaian tidak disimpan sembarangan di galeri ponsel.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 4. PERTANYAAN UMUM (FAQ) */}
          <div className="cluv-section-header cluv-reveal">
            <div className="cluv-badge is-teal cluv-mb-2">
              <HelpCircle size={13} />
              <span>Bantuan</span>
            </div>
            <h2 className="cluv-title-section">Pertanyaan Seputar Aplikasi Android</h2>
          </div>

          <div className="cluv-accordion cluv-reveal-group cluv-mb-8">
            {FAQ_LIST.map((item, idx) => {
              const isOpen = openFaq === idx
              const bodyId = `download-faq-${idx}`
              return (
                <div key={item.q} className="cluv-accordion-item">
                  <button
                    type="button"
                    className="cluv-accordion-trigger"
                    onClick={() => toggleFaq(idx)}
                    aria-expanded={isOpen}
                    aria-controls={bodyId}
                  >
                    <span>{item.q}</span>
                    <ChevronDown size={18} className={`cluv-accordion-chevron ${isOpen ? 'rotate' : ''}`} />
                  </button>
                  {isOpen && (
                    <div id={bodyId} className="cluv-accordion-body cluv-animate-fade">
                      <p>{item.a}</p>
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {/* BOTTOM CTA */}
          <div className="cluv-card is-tint-teal cluv-reveal cluv-text-center cluv-items-center">
            <h2 className="cluv-title-card cluv-mb-2">Siap Mencoba di Ponselmu?</h2>
            <p className="cluv-body cluv-text-muted cluv-mb-5 cluv-max-w-sm cluv-mx-auto">
              Unduh sekarang dan nikmati pengalaman pemetaan kondisi kulit yang lebih praktis di meja riasmu.
            </p>
            <div className="cluv-w-full cluv-max-w-xs cluv-mx-auto">
              {APK_DOWNLOAD_URL ? (
                <a
                  href={APK_DOWNLOAD_URL}
                  download="skincluv.apk"
                  className="cluv-btn is-primary is-lg is-block cluv-tabular-nums"
                >
                  <Download size={18} />
                  <span>Unduh APK Sekarang ({APK_SIZE})</span>
                </a>
              ) : (
                <button type="button" disabled className="cluv-btn is-primary is-lg is-block">
                  <Download size={18} />
                  <span>Tautan APK Belum Tersedia</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
