// src/components/chat/ChatMemoryModal.tsx
// Cluv-native UU PDP Privacy & Clinical Memory management drawer.

import { Brain, CheckCircle2, Loader2, ShieldCheck, Sparkles, Trash2, X } from 'lucide-react'
import type { ClinicalMemory } from '@/pages/app/chatbotTypes'

interface ChatMemoryModalProps {
  isOpen: boolean
  onClose: () => void
  memoryConsent: boolean | null
  onToggleMemoryConsent: (next: boolean) => void
  scanMasterConsent: boolean | null
  scanFaceConsent: boolean
  scanProductConsent: boolean
  onUpdateScanConsent: (master: boolean, face?: boolean, product?: boolean) => void
  clinicalMemories: ClinicalMemory[]
  isLoadingMemories: boolean
  onDeleteSingleMemory: (id: string) => void
  onRequestClearMemories: () => void
}

export default function ChatMemoryModal({
  isOpen,
  onClose,
  memoryConsent,
  onToggleMemoryConsent,
  scanMasterConsent,
  scanFaceConsent,
  scanProductConsent,
  onUpdateScanConsent,
  clinicalMemories,
  isLoadingMemories,
  onDeleteSingleMemory,
  onRequestClearMemories,
}: ChatMemoryModalProps) {
  if (!isOpen) return null

  return (
    <div className="cluv-chat-drawer-overlay" onClick={onClose}>
      <div
        className="cluv-chat-drawer is-wide"
        role="dialog"
        aria-modal="true"
        aria-label="Memori Percakapan & Hak Privasi"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="cluv-chat-drawer-header">
          <div className="cluv-chat-drawer-title">
            <ShieldCheck size={18} className="cluv-chat-drawer-title-icon" />
            <h3>Memori Percakapan &amp; Hak Privasi</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cluv-chat-drawer-close"
            aria-label="Tutup modal privasi & memori"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="cluv-chat-drawer-body">
          <div className="cluv-chat-uupdp-card">
            <div className="cluv-chat-uupdp-badge">
              <ShieldCheck size={13} /> Sesuai UU Perlindungan Data Pribadi
            </div>
            <p>
              <strong>Prinsip Minimisasi Data &amp; Isolasi Pribadi:</strong> AI hanya mengingat
              informasi esensial (seperti sensitivitas bahan atau preferensi kosmetik) yang Anda
              diskusikan agar edukasi berikutnya selalu aman dan relevan. Memori ini 100% terisolasi
              untuk akun Anda dan tidak dapat dibaca admin ataupun pihak ketiga.
            </p>
            <div className="cluv-chat-uupdp-rights">
              <span className="cluv-chat-inline-right">
                <CheckCircle2 size={12} /> Hak Akses &amp; Hapus Data Pribadi
              </span>
              <span className="cluv-chat-inline-right">
                <CheckCircle2 size={12} /> Isolasi Sandboxing Terenkripsi
              </span>
            </div>
          </div>

          <div className="cluv-chat-toggle-row">
            <div className="cluv-chat-status-text">
              <span>Status Memori Percakapan: </span>
              <span
                className={`cluv-chat-status-val ${memoryConsent ? 'is-active' : 'is-inactive'}`}
              >
                {memoryConsent ? 'Aktif' : 'Nonaktif'}
              </span>
            </div>
            <button
              type="button"
              className={`cluv-btn is-sm ${memoryConsent ? 'is-danger' : 'is-primary'}`}
              onClick={() => onToggleMemoryConsent(!memoryConsent)}
            >
              {memoryConsent ? 'Nonaktifkan' : 'Aktifkan'}
            </button>
          </div>

          <div className="cluv-chat-consent-card">
            <div className="cluv-chat-consent-header">
              <div className="cluv-chat-consent-title">
                <Sparkles size={15} className="cluv-text-teal" />
                <span>Riwayat Scan AI</span>
              </div>
              <button
                type="button"
                className={`cluv-btn is-sm ${scanMasterConsent ? 'is-primary' : 'is-danger'}`}
                onClick={() => onUpdateScanConsent(!scanMasterConsent)}
              >
                {scanMasterConsent ? 'Aktif' : 'Nonaktif'}
              </button>
            </div>
            <p className="cluv-chat-consent-desc">
              Izinkan Skinsistant membaca riwayat pemetaan kondisi kulit dan komposisi produk untuk
              rekomendasi yang lebih tepat sasaran. Sesuai prinsip UU PDP, riwayat hanya dirujuk saat
              relevan dengan pertanyaan Anda.
            </p>

            {scanMasterConsent && (
              <div className="cluv-chat-sub-options">
                <label className="cluv-chat-sub-item">
                  <span>Rekam Jejak Pemetaan Kondisi Kulit Terakhir</span>
                  <input
                    type="checkbox"
                    checked={scanFaceConsent}
                    onChange={(e) =>
                      onUpdateScanConsent(true, e.target.checked, scanProductConsent)
                    }
                    className="cluv-chat-checkbox"
                  />
                </label>
                <label className="cluv-chat-sub-item">
                  <span>Rekam Jejak Analisis Komposisi Produk</span>
                  <input
                    type="checkbox"
                    checked={scanProductConsent}
                    onChange={(e) =>
                      onUpdateScanConsent(true, scanFaceConsent, e.target.checked)
                    }
                    className="cluv-chat-checkbox"
                  />
                </label>
              </div>
            )}
          </div>

          <div className="cluv-chat-section-head">
            <h4 className="cluv-chat-section-title">
              Fakta yang Diingat ({clinicalMemories.length})
            </h4>
            {clinicalMemories.length > 0 && (
              <button
                type="button"
                onClick={onRequestClearMemories}
                className="cluv-btn is-ghost is-sm cluv-chat-danger-text-btn"
                title="Hapus seluruh memori"
              >
                Hapus Semua
              </button>
            )}
          </div>

          {isLoadingMemories ? (
            <div className="cluv-chat-loader-row">
              <Loader2 size={20} className="cluv-animate-spin" />
            </div>
          ) : clinicalMemories.length === 0 ? (
            <div className="cluv-chat-empty-box">
              <Brain size={28} className="cluv-chat-empty-icon" />
              <p className="cluv-chat-empty-title">Belum ada preferensi &amp; catatan tersimpan.</p>
              <p className="cluv-chat-empty-desc">
                Saat Anda menyebut sensitivitas atau bahan yang kurang cocok bagi kulit, AI akan
                otomatis mengingatnya.
              </p>
            </div>
          ) : (
            <div className="cluv-chat-memory-list">
              {clinicalMemories.map((m) => (
                <div key={m.id} className="cluv-chat-memory-card">
                  <div className="cluv-chat-memory-top">
                    <span className={`cluv-chat-memory-badge is-${m.memory_type}`}>
                      {m.memory_type.replace('_', ' ').toUpperCase()}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteSingleMemory(m.id)}
                      className="cluv-chat-delete-btn is-visible"
                      aria-label={`Hapus catatan ${m.entity}`}
                      title="Hapus catatan preferensi ini"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                  <div className="cluv-chat-memory-entity">{m.entity}</div>
                  <div className="cluv-chat-memory-fact">{m.clinical_fact}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
