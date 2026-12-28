// src/components/privacy/PrivacyActionCards.tsx
// Daftar kontrol hak pemilik data Skincluv Sintesis (Mobile Inset Menu + Desktop Cards) sesuai UU PDP No. 27/2022.

import type { ReactNode } from 'react'
import { AlertTriangle, Download, Eye, Loader2, Lock, Trash2 } from 'lucide-react'
import { Button, Card, Separator } from '@/components/ui'
import { cn } from '@/lib/utils'

interface PrivacyActionCardsProps {
  isExporting: boolean
  onExport: () => void
  onOpenPrivacySummary: () => void
  onOpenDeleteAccount: () => void
}

function DesktopPrivacyCard(props: {
  icon: ReactNode
  iconToneClass: string
  title: ReactNode
  titleClass?: string
  description: string
  dangerCard?: boolean
  actions: ReactNode
}) {
  return (
    <Card className={cn(props.dangerCard && 'border-destructive/35 bg-danger-soft/20')}>
      <div className="flex items-start gap-3.5">
        <div
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border',
            props.iconToneClass
          )}
        >
          {props.icon}
        </div>
        <div className="min-w-0 space-y-1">
          <h3 className={cn('text-base font-bold text-foreground', props.titleClass)}>
            {props.title}
          </h3>
          <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
            {props.description}
          </p>
        </div>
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
        'flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors disabled:opacity-60',
        props.danger ? 'hover:bg-danger-soft/70' : 'hover:bg-muted/40'
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        <div
          className={cn(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
            props.iconToneClass
          )}
        >
          {props.icon}
        </div>
        <div className="min-w-0">
          <span
            className={cn(
              'block text-sm font-semibold',
              props.danger ? 'text-destructive' : 'text-foreground'
            )}
          >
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
  isExporting,
  onExport,
  onOpenPrivacySummary,
  onOpenDeleteAccount,
}: PrivacyActionCardsProps) {
  const spin = <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
  const mobileRows = [
    {
      icon: <Download className="h-4 w-4" aria-hidden="true" />,
      tone: 'bg-info-soft text-info',
      title: 'Unduh Salinan Data (JSON)',
      desc: 'Ekspor profil, paket aktif, widget & riwayat tagihan',
      onClick: onExport,
      disabled: isExporting,
      trailing: isExporting ? spin : undefined,
    },
    {
      icon: <Lock className="h-4 w-4" aria-hidden="true" />,
      tone: 'bg-brand-soft text-primary',
      title: 'Kebijakan Privasi Lengkap',
      desc: 'Kepatuhan UU PDP No. 27/2022 & proteksi data',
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
          <div className="px-1 text-xs font-bold uppercase tracking-wider text-destructive">
            Zona Kritis
          </div>
          <div className="overflow-hidden rounded-2xl border border-destructive/30 bg-card shadow-xs">
            <MobilePrivacyRow
              icon={<AlertTriangle className="h-4 w-4" aria-hidden="true" />}
              iconToneClass="bg-danger-soft text-destructive"
              title="Hapus Akun Saya Permanen"
              description="Musnahkan akun, widget, kuota & seluruh data"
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
          title={
            <>
              Unduh Salinan Data Pribadi (<em>Data Portability</em>)
            </>
          }
          description="Ekspor profil akun, status paket akses, konfigurasi Hosted Brand Widget, log permintaan Tulis Ulang AI, dan riwayat tagihan Anda dalam format JSON."
          actions={
            <Button
              variant="outline"
              size="sm"
              loading={isExporting}
              iconLeft={<Download className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={onExport}
            >
              {isExporting ? 'Menyiapkan Arsip...' : 'Unduh Data Lengkap (JSON)'}
            </Button>
          }
        />

        <DesktopPrivacyCard
          icon={<Lock className="h-5 w-5" aria-hidden="true" />}
          iconToneClass="border-border bg-secondary text-muted-foreground"
          title="Kebijakan &amp; Yurisdiksi Perlindungan Data"
          description="Pelajari bagaimana Skincluv memproses data akun secara minimal, mengamankan pemrosesan Tulis Ulang AI, dan memisahkan rekam pembukuan kas non-PII."
          actions={
            <Button
              variant="outline"
              size="sm"
              iconLeft={<Eye className="h-3.5 w-3.5" aria-hidden="true" />}
              to="/privacy"
            >
              Baca Kebijakan Privasi Lengkap
            </Button>
          }
        />

        <DesktopPrivacyCard
          icon={<AlertTriangle className="h-5 w-5" aria-hidden="true" />}
          iconToneClass="border-destructive/30 bg-danger-soft text-destructive"
          title={
            <>
              Pemusnahan Akun Permanen (<em>Right to be Forgotten</em>)
            </>
          }
          titleClass="text-destructive"
          dangerCard
          description="Menghapus akun Skincluv Anda secara permanen beserta konfigurasi widget, sisa masa aktif paket, dan seluruh berkas/rekam jejak historis yang masih tersimpan. Catatan pembukuan kas Tripay dianonimkan (user_id NULL) sesuai kewajiban audit."
          actions={
            <Button
              variant="danger"
              size="sm"
              iconLeft={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={onOpenDeleteAccount}
            >
              Hapus Akun Saya Secara Permanen
            </Button>
          }
        />
      </div>
    </>
  )
}
