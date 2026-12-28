// src/components/profile/ProfileNavigationHub.tsx
// Hub navigasi sub-halaman Profil, Paket & Tagihan, dan Privasi UU PDP Skincluv Sintesis.

import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ChevronRight,
  Crown,
  LogOut,
  Receipt,
  ShieldCheck,
} from 'lucide-react'
import { Badge, Button, Card } from '@/components/ui'
import { AdminPortalLink } from '@/components/layout/AdminPortalLink'

interface ProfileNavigationHubProps {
  planBadgeLabel: string
  canAccessAdmin: boolean
  signingOut: boolean
  onSignOut: () => void
}

export function ProfileNavigationHub({
  planBadgeLabel,
  canAccessAdmin,
  signingOut,
  onSignOut,
}: ProfileNavigationHubProps) {
  return (
    <>
      {/* Mobile Grouped Menu Rows */}
      <div className="flex flex-col gap-4 lg:hidden">
        <div className="divide-y divide-border/70 overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
          <Link
            to="/profile/billing"
            className="flex min-h-14 items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-muted/40"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-primary">
                <Crown className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
              <span className="truncate text-sm font-semibold text-foreground">
                Paket &amp; Kuota AI
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">{planBadgeLabel}</span>
              <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            </div>
          </Link>

          <Link
            to="/privacy-center"
            className="flex min-h-14 items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-muted/40"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gold-soft text-gold">
                <ShieldCheck className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
              <span className="truncate text-sm font-semibold text-foreground">
                Pusat Privasi &amp; Data
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">UU PDP</span>
              <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            </div>
          </Link>
        </div>

        <div className="divide-y divide-border/70 overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
          <Link
            to="/profile/billing?tab=tagihan"
            className="flex min-h-14 items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-muted/40"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-info-soft text-info">
                <Receipt className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
              <span className="truncate text-sm font-semibold text-foreground">Riwayat Tagihan</span>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          </Link>

          {canAccessAdmin && (
            <AdminPortalLink className="flex min-h-14 items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-muted/40">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-danger-soft text-destructive">
                  <ShieldCheck className="h-4.5 w-4.5" aria-hidden="true" />
                </div>
                <span className="truncate text-sm font-semibold text-foreground">
                  Admin Control Center
                </span>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </AdminPortalLink>
          )}

          <button
            type="button"
            onClick={onSignOut}
            disabled={signingOut}
            className="flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-danger-soft/60 disabled:opacity-60"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-danger-soft text-destructive">
                <LogOut className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
              <span className="truncate text-sm font-semibold text-destructive">
                {signingOut ? 'Keluar dari akun...' : 'Keluar dari Akun'}
              </span>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-destructive/70" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Desktop Hub Cards */}
      <div className="hidden flex-col gap-5 lg:flex">
        <Card className="flex flex-col gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-brand-line bg-brand-soft text-primary">
              <Crown className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <h3 className="text-base font-bold text-foreground">Paket Akses &amp; Kuota Bulanan</h3>
              <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                Pantau masa aktif paket Skincluv Comply atau Brand Suite, kuota Tulis Ulang Aman
                (AI), serta status tagihan pembayaran prabayar 30 hari.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Badge variant="brand">
              Paket Aktif: <strong className="ml-1">{planBadgeLabel}</strong>
            </Badge>
            <Badge variant="secondary">Prabayar 30 Hari • Tanpa Auto-Debit</Badge>
          </div>

          <Button
            variant="outline"
            size="sm"
            block
            iconRight={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
            to="/profile/billing"
            className="justify-between"
          >
            Kelola Paket &amp; Riwayat Tagihan
          </Button>
        </Card>

        <Card className="flex flex-col gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gold-line bg-gold-soft text-gold">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <h3 className="text-base font-bold text-foreground">
                Pusat Privasi &amp; Hak Hapus Data
              </h3>
              <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                Unduh salinan data akun dalam format JSON atau ajukan penghapusan akun permanen
                sesuai UU Pelindungan Data Pribadi (UU PDP No. 27/2022).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Badge variant="brand">
              Perlindungan: <strong className="ml-1">UU PDP No. 27/2022</strong>
            </Badge>
            <Badge variant="secondary">Portabilitas Data &amp; Hak Hapus</Badge>
          </div>

          <Button
            variant="outline"
            size="sm"
            block
            iconRight={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
            to="/privacy-center"
            className="justify-between"
          >
            Buka Pusat Privasi &amp; Data
          </Button>
        </Card>

        <Card className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Transaksi &amp; Kontrol Akun
          </h3>
          <div className="flex flex-col gap-2.5">
            <Link
              to="/profile/billing?tab=tagihan"
              className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/25 p-3.5 transition-colors hover:border-brand-line hover:bg-brand-soft/30"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-info-soft text-info">
                  <Receipt className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-foreground">Riwayat Tagihan</h4>
                  <p className="text-xs text-muted-foreground">
                    Status pembayaran paket akses via Tripay
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </Link>

            {canAccessAdmin && (
              <AdminPortalLink className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/25 p-3.5 transition-colors hover:border-destructive/30 hover:bg-danger-soft/40">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-danger-soft text-destructive">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-foreground">Admin Control Center</h4>
                    <p className="text-xs text-muted-foreground">Panel operasional Skincluv Sintesis</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </AdminPortalLink>
            )}
          </div>
        </Card>
      </div>
    </>
  )
}
