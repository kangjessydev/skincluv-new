// src/components/dashboard/ServiceMenuSheet.tsx
// BottomSheet service directory with canonical /paket routing, Invariant 19 copy & Capacitor gate.

import { Capacitor } from '@capacitor/core'
import { useNavigate } from 'react-router-dom'
import {
  Bot,
  CalendarDays,
  ChevronRight,
  CircleHelp,
  FlaskConical,
  Receipt,
  ScanFace,
  Shield,
  ShieldCheck,
  Smartphone,
  Sparkles,
  UserCheck,
  Zap,
} from 'lucide-react'
import { BottomSheet } from '@/components/ui'
import type { DashboardMissionItem } from '@/hooks/useDashboardData'

export interface ServiceMenuSheetProps {
  isOpen: boolean
  onClose: () => void
  dailyMissions: DashboardMissionItem[]
}

export function ServiceMenuSheet({ isOpen, onClose, dailyMissions }: ServiceMenuSheetProps) {
  const navigate = useNavigate()
  const isNativePlatform = Capacitor.isNativePlatform()
  const pendingMissionCount = dailyMissions.filter((m) => !m.is_completed).length

  const goTo = (path: string) => {
    onClose()
    navigate(path)
  }

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title="Semua Layanan"
      subtitle="Akses cepat seluruh fitur & pengaturan Skincluv"
    >
      <div className="cluv-sheet-menu-container">
        <div className="cluv-sheet-menu-group">
          <h3 className="cluv-sheet-group-title">Pemindaian &amp; Analisis AI</h3>
          <div className="cluv-sheet-menu-list">
            <button type="button" className="cluv-sheet-menu-item" onClick={() => goTo('/face-scan')}>
              <div className="cluv-sheet-menu-icon is-teal">
                <ScanFace size={20} />
              </div>
              <div className="cluv-sheet-menu-text">
                <span className="cluv-sheet-menu-name">Scan Wajah AI</span>
                <span className="cluv-sheet-menu-desc">Pemetaan kondisi skin barrier &amp; skor kulit</span>
              </div>
              <ChevronRight size={16} className="cluv-sheet-menu-chevron" />
            </button>

            <button
              type="button"
              className="cluv-sheet-menu-item"
              onClick={() => goTo('/ingredient-scan')}
            >
              <div className="cluv-sheet-menu-icon is-blue">
                <FlaskConical size={20} />
              </div>
              <div className="cluv-sheet-menu-text">
                <span className="cluv-sheet-menu-name">Analisis Komposisi</span>
                <span className="cluv-sheet-menu-desc">Cek kesesuaian bahan &amp; profil kulit</span>
              </div>
              <ChevronRight size={16} className="cluv-sheet-menu-chevron" />
            </button>

            <button type="button" className="cluv-sheet-menu-item" onClick={() => goTo('/missions')}>
              <div className="cluv-sheet-menu-icon is-amber">
                <Sparkles size={20} />
              </div>
              <div className="cluv-sheet-menu-text">
                <div className="cluv-flex-row cluv-items-center cluv-gap-2">
                  <span className="cluv-sheet-menu-name">Misi Glow Harian</span>
                  {pendingMissionCount > 0 && (
                    <span className="cluv-badge is-teal is-sm cluv-tabular-nums">
                      {pendingMissionCount} aktif
                    </span>
                  )}
                </div>
                <span className="cluv-sheet-menu-desc">Selesaikan rutinitas &amp; raih AI Credits</span>
              </div>
              <ChevronRight size={16} className="cluv-sheet-menu-chevron" />
            </button>

            <button type="button" className="cluv-sheet-menu-item" onClick={() => goTo('/chatbot')}>
              <div className="cluv-sheet-menu-icon is-purple">
                <Bot size={20} />
              </div>
              <div className="cluv-sheet-menu-text">
                <span className="cluv-sheet-menu-name">Skinsistant AI</span>
                <span className="cluv-sheet-menu-desc">Tanya jawab interaktif &amp; panduan skincare</span>
              </div>
              <ChevronRight size={16} className="cluv-sheet-menu-chevron" />
            </button>

            <button
              type="button"
              className="cluv-sheet-menu-item"
              onClick={() => goTo('/scan-history')}
            >
              <div className="cluv-sheet-menu-icon is-rose">
                <CalendarDays size={20} />
              </div>
              <div className="cluv-sheet-menu-text">
                <span className="cluv-sheet-menu-name">Riwayat Scan</span>
                <span className="cluv-sheet-menu-desc">Grafik perkembangan &amp; log pemindaian</span>
              </div>
              <ChevronRight size={16} className="cluv-sheet-menu-chevron" />
            </button>
          </div>
        </div>

        <div className="cluv-sheet-menu-group">
          <h3 className="cluv-sheet-group-title">Paket, Tagihan &amp; Saldo</h3>
          <div className="cluv-sheet-menu-list">
            <button type="button" className="cluv-sheet-menu-item" onClick={() => goTo('/paket')}>
              <div className="cluv-sheet-menu-icon is-emerald">
                <ShieldCheck size={20} />
              </div>
              <div className="cluv-sheet-menu-text">
                <span className="cluv-sheet-menu-name">Paket Akses &amp; Kuota</span>
                <span className="cluv-sheet-menu-desc">Kelola paket Glow / Pro &amp; kuota AI</span>
              </div>
              <ChevronRight size={16} className="cluv-sheet-menu-chevron" />
            </button>

            <button
              type="button"
              className="cluv-sheet-menu-item"
              onClick={() => goTo('/coin-history')}
            >
              <div className="cluv-sheet-menu-icon is-indigo">
                <Zap size={20} />
              </div>
              <div className="cluv-sheet-menu-text">
                <span className="cluv-sheet-menu-name">Riwayat AI Credits</span>
                <span className="cluv-sheet-menu-desc">Mutasi saldo AI Credits masuk &amp; terpakai</span>
              </div>
              <ChevronRight size={16} className="cluv-sheet-menu-chevron" />
            </button>

            <button
              type="button"
              className="cluv-sheet-menu-item"
              onClick={() => goTo('/transactions')}
            >
              <div className="cluv-sheet-menu-icon is-slate">
                <Receipt size={20} />
              </div>
              <div className="cluv-sheet-menu-text">
                <span className="cluv-sheet-menu-name">Riwayat Tagihan</span>
                <span className="cluv-sheet-menu-desc">Daftar transaksi pembayaran &amp; invoice Tripay</span>
              </div>
              <ChevronRight size={16} className="cluv-sheet-menu-chevron" />
            </button>
          </div>
        </div>

        <div className="cluv-sheet-menu-group">
          <h3 className="cluv-sheet-group-title">Profil &amp; Dukungan</h3>
          <div className="cluv-sheet-menu-list">
            <button
              type="button"
              className="cluv-sheet-menu-item"
              onClick={() => goTo('/profile/skin')}
            >
              <div className="cluv-sheet-menu-icon is-teal">
                <UserCheck size={20} />
              </div>
              <div className="cluv-sheet-menu-text">
                <span className="cluv-sheet-menu-name">Profil Kondisi Kulit</span>
                <span className="cluv-sheet-menu-desc">Kuesioner jenis kulit &amp; preferensi analisis</span>
              </div>
              <ChevronRight size={16} className="cluv-sheet-menu-chevron" />
            </button>

            <button
              type="button"
              className="cluv-sheet-menu-item"
              onClick={() => goTo('/privacy-center')}
            >
              <div className="cluv-sheet-menu-icon is-blue">
                <Shield size={20} />
              </div>
              <div className="cluv-sheet-menu-text">
                <span className="cluv-sheet-menu-name">Pusat Privasi &amp; Data</span>
                <span className="cluv-sheet-menu-desc">Kendali consent biometrik &amp; UU PDP</span>
              </div>
              <ChevronRight size={16} className="cluv-sheet-menu-chevron" />
            </button>

            <button type="button" className="cluv-sheet-menu-item" onClick={() => goTo('/faq')}>
              <div className="cluv-sheet-menu-icon is-amber">
                <CircleHelp size={20} />
              </div>
              <div className="cluv-sheet-menu-text">
                <span className="cluv-sheet-menu-name">Pusat Bantuan &amp; FAQ</span>
                <span className="cluv-sheet-menu-desc">Pertanyaan umum seputar fitur &amp; akun</span>
              </div>
              <ChevronRight size={16} className="cluv-sheet-menu-chevron" />
            </button>

            {!isNativePlatform && (
              <button
                type="button"
                className="cluv-sheet-menu-item"
                onClick={() => goTo('/download')}
              >
                <div className="cluv-sheet-menu-icon is-purple">
                  <Smartphone size={20} />
                </div>
                <div className="cluv-sheet-menu-text">
                  <span className="cluv-sheet-menu-name">Unduh Aplikasi Android</span>
                  <span className="cluv-sheet-menu-desc">Akses kamera native &amp; instal file APK</span>
                </div>
                <ChevronRight size={16} className="cluv-sheet-menu-chevron" />
              </button>
            )}
          </div>
        </div>
      </div>
    </BottomSheet>
  )
}
