// src/components/privacy/PrivacyActionCards.tsx
// Daftar kontrol hak pemilik data (Mobile Inset Menu + Desktop Cards) sesuai UU PDP & Invarian 4/23.

import type { ReactNode } from 'react'
import { AlertTriangle, Brain, Download, Eye, FlaskConical, Loader2, Lock, Trash2 } from 'lucide-react'
import { Badge, Button, Card, Separator } from '@/components/ui'
import { cn } from '@/lib/utils'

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
  iconToneClass: string
  title: ReactNode
  titleClass?: string
  description: string
  rightSlot?: ReactNode
  dangerCard?: boolean
  actions: ReactNode
}) {
  return (
    <Card className={cn(props.dangerCard && 'border-destructive/35 bg-danger-soft/20')}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3.5">
          <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border', props.iconToneClass)}>
            {props.icon}
          </div>
          <div className="min-w-0 space-y-1">
            <h3 className={cn('text-base font-bold text-foreground', props.titleClass)}>{props.title}</h3>
            <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">{props.description}</p>
          </div>
        </div>
        {props.rightSlot && <div className="shrink-0">{props.rightSlot}</div>}
      </div>
      <Separator className="my-4" />
      <div className="flex flex-wrap items-center justify-end gap-2.5">{props.actions}</div>
    </Card>
  )
}

function MobilePrivacyRow(props: {
  icon: ReactNode
  iconToneClass: string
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
      onClick={props.onClick}
      disabled={props.disabled}
      className={cn(
        'flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors disabled:opacity-60 cursor-pointer',
        props.danger ? 'hover:bg-danger-soft/70' : 'hover:bg-muted/40'
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        <div className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', props.iconToneClass)}>
          {props.icon}
        </div>
        <div className="min-w-0">
          <span className={cn('block text-sm font-semibold', props.danger ? 'text-destructive' : 'text-foreground')}>
            {props.title}
          </span>
          <p className="text-xs leading-snug text-muted-foreground">{props.description}</p>
        </div>
      </div>
      {props.trailing && <div className="shrink-0">{props.trailing}</div>}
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
  const spin = <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
  const mobileRows = [
    {
      icon: <Download className="h-4 w-4" aria-hidden="true" />,
      tone: 'bg-info-soft text-info',
      title: 'Unduh Salinan Data (JSON)',
      desc: 'Ekspor profil, scan, riwayat & AI Credits',
      onClick: onExport,
      disabled: isExporting,
      trailing: isExporting ? spin : undefined,
    },
    {
      icon: <Brain className="h-4 w-4" aria-hidden="true" />,
      tone: 'bg-brand-soft text-primary',
      title: 'Memori Percakapan AI',
      desc: memoryEnabled ? 'Aktif — klik untuk matikan & hapus' : 'Nonaktif — klik untuk aktifkan',
      onClick: onToggleMemory,
      disabled: isUpdatingMemory,
      trailing: isUpdatingMemory ? spin : (
        <Badge variant={memoryEnabled ? 'brand' : 'secondary'} size="sm">
          {memoryEnabled ? 'Aktif' : 'Nonaktif'}
        </Badge>
      ),
    },
    {
      icon: <Trash2 className="h-4 w-4" aria-hidden="true" />,
      tone: 'bg-gold-soft text-gold',
      title: 'Hapus Data Scan Wajah Saja',
      desc: 'Musnahkan foto biometrik, akun tetap aktif',
      onClick: onOpenDeleteScans,
      disabled: isDeletingScans,
      trailing: isDeletingScans ? spin : undefined,
    },
    {
      icon: <FlaskConical className="h-4 w-4" aria-hidden="true" />,
      tone: 'bg-gold-soft text-gold',
      title: 'Hapus Riwayat Analisis Komposisi',
      desc: 'Bersihkan hasil pemindaian produk',
      onClick: onOpenDeleteIngredients,
      disabled: isDeletingIngredients,
      trailing: isDeletingIngredients ? spin : undefined,
    },
    {
      icon: <Lock className="h-4 w-4" aria-hidden="true" />,
      tone: 'bg-brand-soft text-primary',
      title: 'Kebijakan Privasi Lengkap',
      desc: 'Kepatuhan UU PDP & proteksi data',
      onClick: onOpenPrivacySummary,
    },
  ]

  return (
    <>
      <div className="flex flex-col gap-5 lg:hidden">
        <div className="space-y-2">
          <div className="px-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Hak Data Pribadi (UU PDP)
          </div>
          <div className="divide-y divide-border/70 overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
            {mobileRows.map((row) => (
              <MobilePrivacyRow
                key={row.title}
                icon={row.icon}
                iconToneClass={row.tone}
                title={row.title}
                description={row.desc}
                onClick={row.onClick}
                disabled={row.disabled}
                trailing={row.trailing}
              />
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="px-1 text-xs font-bold uppercase tracking-wider text-destructive">Zona Kritis</div>
          <div className="overflow-hidden rounded-2xl border border-destructive/30 bg-card shadow-xs">
            <MobilePrivacyRow
              icon={<AlertTriangle className="h-4 w-4" aria-hidden="true" />}
              iconToneClass="bg-danger-soft text-destructive"
              title="Hapus Akun Saya Permanen"
              description="Musnahkan akun, kuota & seluruh data"
              onClick={onOpenDeleteAccount}
              danger
            />
          </div>
        </div>
      </div>

      <div className="hidden flex-col gap-4 lg:flex">
        <DesktopPrivacyCard
          icon={<Download className="h-5 w-5" aria-hidden="true" />}
          iconToneClass="border-info/25 bg-info-soft text-info"
          title={<>Unduh Salinan Data Pribadi (<em>Data Portability</em>)</>}
          description="Ekspor profil, preferensi kulit, riwayat scan wajah & komposisi, sesi chat, memori AI, riwayat tagihan, dan saldo AI Credits dalam format JSON."
          actions={
            <Button variant="outline" size="sm" loading={isExporting} iconLeft={<Download className="h-3.5 w-3.5" aria-hidden="true" />} onClick={onExport}>
              {isExporting ? 'Menyiapkan Arsip...' : 'Unduh Data Lengkap (JSON)'}
            </Button>
          }
        />

        <DesktopPrivacyCard
          icon={<Brain className="h-5 w-5" aria-hidden="true" />}
          iconToneClass="border-brand-line bg-brand-soft text-primary"
          title="Kendali Memori Percakapan Skinsistant AI"
          description="Saat dimatikan, seluruh ingatan preferensi dan ringkasan percakapan AI dihapus bersih secara atomik (sesuai Invarian 4 UU PDP) tanpa menghapus sesi obrolan manual."
          rightSlot={
            <Badge variant={memoryEnabled ? 'brand' : 'secondary'} size="sm">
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
          icon={<Trash2 className="h-5 w-5" aria-hidden="true" />}
          iconToneClass="border-gold-line bg-gold-soft text-gold"
          title="Pembersihan Data Biometrik & Analisis"
          description="Musnahkan foto wajah beserta profil kulit terkait atau bersihkan riwayat analisis komposisi secara terpisah tanpa menghapus akun maupun saldo AI Credits."
          actions={
            <>
              <Button variant="outline" size="sm" iconLeft={<FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />} loading={isDeletingIngredients} onClick={onOpenDeleteIngredients}>
                Hapus Riwayat Komposisi
              </Button>
              <Button variant="outline" size="sm" iconLeft={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />} loading={isDeletingScans} onClick={onOpenDeleteScans}>
                Hapus Scan Wajah &amp; Profil Kulit
              </Button>
            </>
          }
        />

        <DesktopPrivacyCard
          icon={<Lock className="h-5 w-5" aria-hidden="true" />}
          iconToneClass="border-border bg-secondary text-muted-foreground"
          title="Kebijakan & Yurisdiksi Perlindungan Data"
          description="Pelajari bagaimana kami mengamankan foto wajah di storage tertutup (private bucket) dan mengisolasi data transaksi kas non-PII."
          actions={
            <Button variant="outline" size="sm" iconLeft={<Eye className="h-3.5 w-3.5" aria-hidden="true" />} to="/privacy">
              Baca Kebijakan Privasi Lengkap
            </Button>
          }
        />

        <DesktopPrivacyCard
          icon={<AlertTriangle className="h-5 w-5" aria-hidden="true" />}
          iconToneClass="border-destructive/30 bg-danger-soft text-destructive"
          title={<>Pemusnahan Akun Permanen (<em>Right to be Forgotten</em>)</>}
          titleClass="text-destructive"
          dangerCard
          description="Menghapus akun Skincluv Anda secara permanen. Seluruh foto wajah, riwayat percakapan AI, profil kulit, saldo AI Credits, dan kuota akses akan dimusnahkan seketika."
          actions={
            <Button variant="danger" size="sm" iconLeft={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />} onClick={onOpenDeleteAccount}>
              Hapus Akun Saya Secara Permanen
            </Button>
          }
        />
      </div>
    </>
  )
}
