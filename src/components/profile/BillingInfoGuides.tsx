// src/components/profile/BillingInfoGuides.tsx
// Menu riwayat tagihan/credits serta panduan keuntungan paket & FAQ billing (Invarian 13/19/23).

import { Link } from 'react-router-dom'
import { ChevronRight, HelpCircle, History, Receipt, Sparkles } from 'lucide-react'

interface BillingInfoGuidesProps {
  isPro: boolean
}

export function BillingInfoGuides({ isPro }: BillingInfoGuidesProps) {
  return (
    <>
      <div className="cluv-menu-group">
        <Link to="/profile/billing?tab=tagihan" className="cluv-menu-row">
          <div className="cluv-menu-row-main">
            <div className="cluv-menu-row-icon is-blue">
              <Receipt size={18} />
            </div>
            <div className="cluv-flex-col cluv-gap-0.5">
              <span className="cluv-menu-row-title">Riwayat Tagihan</span>
              <span className="cluv-micro cluv-text-muted">
                Invoice paket akses &amp; status pembayaran
              </span>
            </div>
          </div>
          <div className="cluv-menu-row-trailing">
            <ChevronRight size={18} className="cluv-menu-row-chevron" />
          </div>
        </Link>

        <Link to="/profile/billing?tab=credits" className="cluv-menu-row">
          <div className="cluv-menu-row-main">
            <div className="cluv-menu-row-icon is-amber">
              <History size={18} />
            </div>
            <div className="cluv-flex-col cluv-gap-0.5">
              <span className="cluv-menu-row-title">Riwayat Mutasi AI Credits</span>
              <span className="cluv-micro cluv-text-muted">
                Perolehan bonus misi &amp; penggunaan AI
              </span>
            </div>
          </div>
          <div className="cluv-menu-row-trailing">
            <ChevronRight size={18} className="cluv-menu-row-chevron" />
          </div>
        </Link>
      </div>

      <div className="cluv-card">
        <div className="cluv-flex-row cluv-items-center cluv-gap-2 cluv-mb-3">
          <Sparkles size={16} className="cluv-text-teal" />
          <h3 className="cluv-title-card is-sm cluv-m-0">Keuntungan Akses Akun Kamu</h3>
        </div>

        <div className="cluv-flex-col cluv-gap-3 cluv-mt-1">
          <div className="cluv-guide-item">
            <div className="cluv-guide-num is-teal">1</div>
            <div className="cluv-guide-content">
              <strong className="cluv-guide-title">Konsultasi Skinsistant AI 24/7</strong>
              <p className="cluv-guide-desc">
                Tanya jawab perawatan kulit berbasis referensi sains skincare dengan konteks profil
                pribadi.
              </p>
            </div>
          </div>

          <div className="cluv-guide-item">
            <div className="cluv-guide-num is-teal">2</div>
            <div className="cluv-guide-content">
              <strong className="cluv-guide-title">Analisis Kulit AI &amp; Komposisi</strong>
              <p className="cluv-guide-desc">
                Pemetaan kondisi skin barrier dan penandaan bahan sensitif dengan kontrol privasi
                sesuai UU PDP No. 27/2022.
              </p>
            </div>
          </div>

          <div className="cluv-guide-item">
            <div className="cluv-guide-num is-teal">3</div>
            <div className="cluv-guide-content">
              <strong className="cluv-guide-title">
                {isPro ? 'Prioritas Komputasi & Web Search' : 'Dukungan Fleksibel AI Credits'}
              </strong>
              <p className="cluv-guide-desc">
                {isPro
                  ? 'Mesin penalaran AI tercepat serta pencarian referensi skincare terpercaya secara real-time.'
                  : 'Klaim bonus AI Credits gratis setiap hari dari Misi Glow untuk pemakaian berkelanjutan.'}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="cluv-card">
        <div className="cluv-flex-row cluv-items-center cluv-gap-2 cluv-mb-3">
          <HelpCircle size={16} className="cluv-text-teal" />
          <h3 className="cluv-title-card is-sm cluv-m-0">Pertanyaan Umum (FAQ)</h3>
        </div>

        <div className="cluv-flex-col cluv-gap-3 cluv-mt-1">
          <div className="cluv-guide-item">
            <div className="cluv-guide-num is-gold">1</div>
            <div className="cluv-guide-content">
              <strong className="cluv-guide-title">Apakah paket akses bisa di-refund?</strong>
              <p className="cluv-guide-desc">
                Pembelian paket akses dan AI Credits bersifat final serta tidak dapat dibatalkan atau
                di-refund, kecuali jika terjadi kendala teknis kegagalan sistem pada transaksi
                payment gateway.
              </p>
            </div>
          </div>

          <div className="cluv-guide-item">
            <div className="cluv-guide-num is-gold">2</div>
            <div className="cluv-guide-content">
              <strong className="cluv-guide-title">
                Apakah saldo atau kartu otomatis terpotong (auto-debit)?
              </strong>
              <p className="cluv-guide-desc">
                Tidak. Skincluv tidak menerapkan sistem penagihan berulang (auto-renewal). Anda
                memegang kendali penuh dan transaksi hanya diproses saat melakukan checkout mandiri.
              </p>
            </div>
          </div>

          <div className="cluv-guide-item">
            <div className="cluv-guide-num is-gold">3</div>
            <div className="cluv-guide-content">
              <strong className="cluv-guide-title">
                Apa yang terjadi jika kuota Universal AI bulanan habis?
              </strong>
              <p className="cluv-guide-desc">
                Anda tetap dapat melakukan analisis kulit dan berkonsultasi dengan Skinsistant AI
                menggunakan saldo AI Credits yang diperoleh gratis dari Misi Glow harian atau
                melakukan isi ulang kapan saja.
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
