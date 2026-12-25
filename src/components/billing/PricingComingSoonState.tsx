// src/components/billing/PricingComingSoonState.tsx
// Clean Stage 0 empty-tier state shown while legacy Glow/Pro plans are paused (ADR 005).

import { ArrowRight, CheckCircle2, Sparkles, Store } from 'lucide-react'
import { Badge, Button, Card } from '@/components/ui'

export function PricingComingSoonState() {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <Card size="lg" className="flex h-full flex-col justify-between gap-6 border-2 border-primary/40">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="brand" size="sm" icon={<Sparkles className="h-3 w-3" aria-hidden="true" />}>
              Segera Hadir · Early Bird
            </Badge>
          </div>
          <div>
            <h2 className="font-display text-xl font-extrabold tracking-tight text-foreground">
              Skincluv Comply
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              Untuk kreator &amp; seller beauty yang ingin mengecek naskah live/deskripsi produk
              terhadap rujukan PerBPOM 18/2024 dan batas bahan PerBPOM 25/2025.
            </p>
          </div>
          <p className="font-display text-2xl font-extrabold tracking-tight text-foreground tabular-nums">
            Rp 99.000 <span className="text-sm font-semibold text-muted-foreground">/ 30 hari</span>
          </p>
          <ul className="space-y-2 text-sm text-foreground">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span>Pemeriksaan naskah anti-AHR &amp; overclaim kosmetik (Lapis 0)</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span>Opsi tulis ulang naskah aman berbasis AI (kuota terkendali)</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span>Cek bentrok bahan INCI &amp; batas konsentrasi regulasi</span>
            </li>
          </ul>
        </div>
        <Button
          variant="primary"
          size="md"
          block
          to="/contact"
          iconRight={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          Daftar Antrean Early Bird
        </Button>
      </Card>

      <Card size="lg" className="flex h-full flex-col justify-between gap-6">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="gold" size="sm" icon={<Store className="h-3 w-3" aria-hidden="true" />}>
              Segera Hadir · Brand Suite
            </Badge>
          </div>
          <div>
            <h2 className="font-display text-xl font-extrabold tracking-tight text-foreground">
              Skincluv Brand Suite
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              Solusi untuk brand UMKM &amp; maklon kosmetik lengkap dengan halaman tautan bio
              katalog produk dan matriks kecocokan bahan.
            </p>
          </div>
          <p className="font-display text-2xl font-extrabold tracking-tight text-foreground tabular-nums">
            Rp 399.000 <span className="text-sm font-semibold text-muted-foreground">/ 30 hari</span>
          </p>
          <ul className="space-y-2 text-sm text-foreground">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
              <span>1 Hosted Link-in-Bio Widget katalog SKU hingga 30 produk</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
              <span>QR Code kartu paket &amp; panduan penempatan link aman</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
              <span>Pemeriksaan kepatuhan tim &amp; konsultan katalog terbatas</span>
            </li>
          </ul>
        </div>
        <Button
          variant="outline"
          size="md"
          block
          to="/contact"
          iconRight={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          Hubungi Tim Early Bird
        </Button>
      </Card>
    </div>
  )
}
