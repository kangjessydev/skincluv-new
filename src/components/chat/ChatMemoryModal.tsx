// src/components/chat/ChatMemoryModal.tsx
// Cluv-native UU PDP Privacy & Memory dialog built on accessible <Modal size="lg" />.

import { Brain, CheckCircle2, Loader2, ShieldCheck, Sparkles, Trash2 } from 'lucide-react'
import { Button, Modal } from '@/components/ui'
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
  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      size="lg"
      title={
        <div className="cluv-chat-drawer-title">
          <ShieldCheck size={18} className="cluv-chat-drawer-title-icon" aria-hidden="true" />
          <span>Memori Percakapan &amp; Hak Privasi</span>
        </div>
      }
    >
      <div className="cluv-flex-col cluv-gap-4">
        <div className="cluv-chat-uupdp-card">
          <div className="cluv-chat-uupdp-badge">
            <ShieldCheck size={13} aria-hidden="true" /> Sesuai UU Perlindungan Data Pribadi
          </div>
          <p>
            <strong>Prinsip Minimisasi Data &amp; Isolasi Pribadi:</strong> AI hanya mengingat
            informasi esensial (seperti sensitivitas bahan atau preferensi kosmetik) yang Anda
            diskusikan agar edukasi berikutnya selalu aman dan relevan. Memori ini 100% terisolasi
            untuk akun Anda dan tidak dapat dibaca admin ataupun pihak ketiga.
          </p>
          <div className="cluv-chat-uupdp-rights">
            <span className="cluv-chat-inline-right">
              <CheckCircle2 size={12} aria-hidden="true" /> Hak Akses &amp; Hapus Data Pribadi
            </span>
            <span className="cluv-chat-inline-right">
              <CheckCircle2 size={12} aria-hidden="true" /> Isolasi Sandboxing Terenkripsi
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
          <Button
            size="sm"
            variant={memoryConsent ? 'danger' : 'primary'}
            onClick={() => onToggleMemoryConsent(!memoryConsent)}
          >
            {memoryConsent ? 'Nonaktifkan' : 'Aktifkan'}
          </Button>
        </div>

        <div className="cluv-chat-consent-card">
          <div className="cluv-chat-consent-header">
            <div className="cluv-chat-consent-title">
              <Sparkles size={15} className="cluv-text-teal" aria-hidden="true" />
              <span>Riwayat Scan AI</span>
            </div>
            <Button
              size="sm"
              variant={scanMasterConsent ? 'primary' : 'danger'}
              onClick={() => onUpdateScanConsent(!scanMasterConsent)}
            >
              {scanMasterConsent ? 'Aktif' : 'Nonaktif'}
            </Button>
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
            <Button
              variant="ghost"
              size="sm"
              onClick={onRequestClearMemories}
              className="cluv-chat-danger-text-btn"
            >
              Hapus Semua
            </Button>
          )}
        </div>

        {isLoadingMemories ? (
          <div className="cluv-chat-loader-row">
            <Loader2 size={20} className="cluv-animate-spin" aria-hidden="true" />
          </div>
        ) : clinicalMemories.length === 0 ? (
          <div className="cluv-chat-empty-box">
            <Brain size={28} className="cluv-chat-empty-icon" aria-hidden="true" />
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
                    <Trash2 size={13} aria-hidden="true" />
                  </button>
                </div>
                <div className="cluv-chat-memory-entity">{m.entity}</div>
                <div className="cluv-chat-memory-fact">{m.clinical_fact}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  )
}
