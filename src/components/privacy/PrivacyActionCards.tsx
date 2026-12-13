// src/components/privacy/PrivacyActionCards.tsx
// Daftar kontrol hak pemilik data (Mobile Inset Menu + Desktop Cards) sesuai UU PDP & Invarian 4/23.

import type { ReactNode } from 'react'
import { AlertTriangle, Brain, Download, Eye, FlaskConical, Lock, Trash2 } from 'lucide-react'
import { Badge, Button } from '@/components/ui'

interface PrivacyActionCardsProps {
  memoryEnabled: boolean
  isExporting: boolean
  isUpdatingMemory: boolean
  isDeletingScans: boolean
  isDeletingIngredients: boolean
  onExport: () => void
  onToggleMemory: () => void
  onOpenDeleteScans: () => void
  onOpenDeleteIngredients: () => void
  onOpenPrivacySummary: () => void
  onOpenDeleteAccount: () => void
}

function DesktopPrivacyCard(props: {
  icon: ReactNode
  iconTone?: string
  title: ReactNode
  titleTone?: string
  description: string
  rightSlot?: ReactNode
  dangerCard?: boolean
  actions: ReactNode
}) {
  return (
    <div className={`cluv-card ${props.dangerCard ? 'is-danger' : ''}`}>
      <div className="cluv-flex-between cluv-items-start cluv-gap-4">
        <div className="cluv-flex-row cluv-items-start cluv-gap-4">
          <div className={`cluv-card-icon-wrap is-sm ${props.iconTone || ''}`}>{props.icon}</div>
          <div className="cluv-flex-col cluv-gap-1">
            <h3 className={`cluv-title-card ${props.titleTone || ''}`}>{props.title}</h3>
            <p className="cluv-caption cluv-text-muted">{props.description}</p>
          </div>
        </div>
        {props.rightSlot}
      </div>
      <hr className="cluv-divider is-compact cluv-my-4" />
      <div className="cluv-flex-row cluv-justify-end cluv-gap-2.5 cluv-flex-wrap">{props.actions}</div>
    </div>
  )
}

function MobilePrivacyRow(props: {
  icon: ReactNode
  iconTone: string
  title: string
  description: string
  onClick: () => void
  disabled?: boolean
  danger?: boolean
  trailing?: ReactNode
}) {
  return (
    <button
      type="button"
      className={`cluv-menu-row ${props.danger ? 'is-danger' : ''}`}
      onClick={props.onClick}
      disabled={props.disabled}
    >
      <div className="cluv-menu-row-main">
        <div className={`cluv-menu-row-icon ${props.iconTone}`}>{props.icon}</div>
        <div className="cluv-flex-col">
          <span className="cluv-menu-row-title">{props.title}</span>
          <p className="cluv-menu-row-desc">{props.description}</p>
        </div>
      </div>
      {props.trailing && <div className="cluv-menu-row-trailing">{props.trailing}</div>}
    </button>
  )
}

export function PrivacyActionCards({
  memoryEnabled,
  isExporting,
  isUpdatingMemory,
  isDeletingScans,
  isDeletingIngredients,
  onExport,
  onToggleMemory,
  onOpenDeleteScans,
  onOpenDeleteIngredients,
  onOpenPrivacySummary,
  onOpenDeleteAccount,
}: PrivacyActionCardsProps) {
  return (
    <>
      <div className="cluv-hide-desktop cluv-flex-col cluv-gap-4">
        <div>
          <div className="cluv-menu-group-label">Hak Data Pribadi (UU PDP)</div>
          <div className="cluv-menu-group">
            <MobilePrivacyRow
              icon={<Download size={17} />}
              iconTone="is-blue"
              title="Unduh Salinan Data (JSON)"
              description="Ekspor profil, scan, riwayat & AI Credits"
              onClick={onExport}
              disabled={isExporting}
              trailing={isExporting ? <span className="cluv-spinner is-sm" /> : undefined}
            />
            <MobilePrivacyRow
              icon={<Brain size={17} />}
              iconTone="is-teal"
              title="Memori Percakapan AI"
              description={memoryEnabled ? 'Aktif — klik untuk matikan & hapus' : 'Nonaktif — klik untuk aktifkan'}
              onClick={onToggleMemory}
              disabled={isUpdatingMemory}
              trailing={
                isUpdatingMemory ? (
                  <span className="cluv-spinner is-sm" />
                ) : (
                  <Badge variant={memoryEnabled ? 'teal' : 'slate'} size="sm">
                    {memoryEnabled ? 'Aktif' : 'Nonaktif'}
                  </Badge>
                )
              }
            />
            <MobilePrivacyRow
              icon={<Trash2 size={17} />}
              iconTone="is-gold"
              title="Hapus Data Scan Wajah Saja"
              description="Musnahkan foto biometrik, akun tetap aktif"
              onClick={onOpenDeleteScans}
              disabled={isDeletingScans}
              trailing={isDeletingScans ? <span className="cluv-spinner is-sm" /> : undefined}
            />
            <MobilePrivacyRow
              icon={<FlaskConical size={17} />}
              iconTone="is-gold"
              title="Hapus Riwayat Analisis Komposisi"
              description="Bersihkan hasil pemindaian produk"
              onClick={onOpenDeleteIngredients}
              disabled={isDeletingIngredients}
              trailing={isDeletingIngredients ? <span className="cluv-spinner is-sm" /> : undefined}
            />
            <MobilePrivacyRow
              icon={<Lock size={17} />}
              iconTone="is-teal"
              title="Kebijakan Privasi Lengkap"
              description="Kepatuhan UU PDP & proteksi data"
              onClick={onOpenPrivacySummary}
            />
          </div>
        </div>

        <div>
          <div className="cluv-menu-group-label cluv-text-rose">Zona Kritis</div>
          <div className="cluv-menu-group">
            <MobilePrivacyRow
              icon={<AlertTriangle size={17} />}
              iconTone="is-rose"
              title="Hapus Akun Saya Permanen"
              description="Musnahkan akun, kuota & seluruh data"
              onClick={onOpenDeleteAccount}
              danger
            />
          </div>
        </div>
      </div>

      <div className="cluv-hide-mobile cluv-flex-col cluv-gap-5">
        <DesktopPrivacyCard
          icon={<Download size={20} />}
          iconTone="is-blue"
          title={<>Unduh Salinan Data Pribadi (<em>Data Portability</em>)</>}
          description="Ekspor profil, preferensi kulit, riwayat scan wajah & komposisi, sesi chat, memori AI, riwayat tagihan, dan saldo AI Credits dalam format JSON."
          actions={
            <Button variant="outline" size="sm" loading={isExporting} iconLeft={<Download size={15} />} onClick={onExport}>
              {isExporting ? 'Menyiapkan Arsip...' : 'Unduh Data Lengkap (JSON)'}
            </Button>
          }
        />

        <DesktopPrivacyCard
          icon={<Brain size={20} />}
          iconTone="is-teal"
          title="Kendali Memori Percakapan Skinsistant AI"
          description="Saat dimatikan, seluruh ingatan preferensi dan ringkasan percakapan AI dihapus bersih secara atomik (sesuai Invarian 4 UU PDP) tanpa menghapus sesi obrolan manual."
          rightSlot={
            <Badge variant={memoryEnabled ? 'teal' : 'slate'} size="sm">
              {memoryEnabled ? 'Memori Aktif' : 'Memori Nonaktif'}
            </Badge>
          }
          actions={
            <Button variant={memoryEnabled ? 'outline' : 'primary'} size="sm" loading={isUpdatingMemory} onClick={onToggleMemory}>
              {memoryEnabled ? 'Matikan & Hapus Memori AI' : 'Aktifkan Memori AI'}
            </Button>
          }
        />

        <DesktopPrivacyCard
          icon={<Trash2 size={20} />}
          iconTone="is-gold"
          title="Pembersihan Data Biometrik & Analisis"
          description="Musnahkan foto wajah beserta profil kulit terkait atau bersihkan riwayat analisis komposisi secara terpisah tanpa menghapus akun maupun saldo AI Credits."
          actions={
            <>
              <Button variant="outline" size="sm" iconLeft={<FlaskConical size={15} />} loading={isDeletingIngredients} onClick={onOpenDeleteIngredients}>
                Hapus Riwayat Komposisi
              </Button>
              <Button variant="outline" size="sm" iconLeft={<Trash2 size={15} />} loading={isDeletingScans} onClick={onOpenDeleteScans}>
                Hapus Scan Wajah &amp; Profil Kulit
              </Button>
            </>
          }
        />

        <DesktopPrivacyCard
          icon={<Lock size={20} />}
          title="Kebijakan & Yurisdiksi Perlindungan Data"
          description="Pelajari bagaimana kami mengamankan foto wajah di storage tertutup (private bucket) dan mengisolasi data transaksi kas non-PII."
          actions={
            <Button variant="outline" size="sm" iconLeft={<Eye size={15} />} to="/privacy">
              Baca Kebijakan Privasi Lengkap
            </Button>
          }
        />

        <DesktopPrivacyCard
          icon={<AlertTriangle size={20} />}
          iconTone="is-rose"
          title={<>Pemusnahan Akun Permanen (<em>Right to be Forgotten</em>)</>}
          titleTone="cluv-text-rose"
          dangerCard
          description="Menghapus akun Skincluv Anda secara permanen. Seluruh foto wajah, riwayat percakapan AI, profil kulit, saldo AI Credits, dan kuota akses akan dimusnahkan seketika."
          actions={
            <Button variant="danger" size="sm" iconLeft={<Trash2 size={15} />} onClick={onOpenDeleteAccount}>
              Hapus Akun Saya Secara Permanen
            </Button>
          }
        />
      </div>
    </>
  )
}
