// src/components/privacy/PrivacyActionCards.tsx
// Daftar kontrol privasi akun (Mobile Inset Menu + Desktop Cards) sesuai UU PDP No. 27/2022.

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
      title: 'Unduh Salinan Data Akun',
      desc: 'Simpan profil, paket aktif, Link Toko & riwayat tagihan',
      onClick: onExport,
      disabled: isExporting,
      trailing: isExporting ? spin : undefined,
    },
    {
      icon: <Lock className="h-4 w-4" aria-hidden="true" />,
      tone: 'bg-brand-soft text-primary',
      title: 'Ringkasan Kebijakan Privasi',
      desc: 'Cara kami menjaga & melindungi data akunmu',
      onClick: onOpenPrivacySummary,
    },
  ]

  return (
    <>
      <div className="flex flex-col gap-5 lg:hidden">
        <div className="space-y-2">
          <div className="px-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Kelola Data Akun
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
            Hapus Akun
          </div>
          <div className="overflow-hidden rounded-2xl border border-destructive/30 bg-card shadow-xs">
            <MobilePrivacyRow
              icon={<AlertTriangle className="h-4 w-4" aria-hidden="true" />}
              iconToneClass="bg-danger-soft text-destructive"
              title="Hapus Akun Permanen"
              description="Hapus akun, Link Toko, kuota & seluruh data pribadimu"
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
          title="Unduh Salinan Data Akun"
          description="Simpan salinan profil akun, status paket aktif, Link Konsultasi Toko, dan riwayat tagihanmu dalam satu berkas cadangan."
          actions={
            <Button
              variant="outline"
              size="sm"
              loading={isExporting}
              iconLeft={<Download className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={onExport}
            >
              {isExporting ? 'Menyiapkan Data...' : 'Unduh Salinan Data Akun'}
            </Button>
          }
        />

        <DesktopPrivacyCard
          icon={<Lock className="h-5 w-5" aria-hidden="true" />}
          iconToneClass="border-border bg-secondary text-muted-foreground"
          title="Kebijakan Privasi"
          description="Pelajari bagaimana Skincluv menjaga kerahasiaan data akun, melindungi naskah yang kamu cek, dan mematuhi UU PDP."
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
          title="Hapus Akun Permanen"
          titleClass="text-destructive"
          dangerCard
          description="Menghapus akun Skincluv kamu secara permanen beserta Link Konsultasi Toko, sisa masa aktif paket, dan seluruh data pribadimu. Catatan transaksi tetap disimpan secara anonim sesuai aturan perpajakan."
          actions={
            <Button
              variant="danger"
              size="sm"
              iconLeft={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={onOpenDeleteAccount}
            >
              Hapus Akun Permanen
            </Button>
          }
        />
      </div>
    </>
  )
}
