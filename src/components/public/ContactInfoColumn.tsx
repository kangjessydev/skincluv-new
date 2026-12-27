// src/components/public/ContactInfoColumn.tsx
// Left column cards for ContactPage: direct channels, support hours, and Tripay guarantee.

import { ArrowRight, Clock, Mail, MessageSquare, Phone, ShieldCheck, Sparkles } from 'lucide-react'
import { Alert, Badge, Button, Card } from '@/components/ui'
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from '@/config/contact'

const RAW_WA = import.meta.env.VITE_SUPPORT_WHATSAPP_NUMBER as string | undefined
const WA_NUM = RAW_WA ? RAW_WA.replace(/\D/g, '') : ''

export function ContactInfoColumn() {
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <div className="mb-4 space-y-1.5">
          <Badge variant="brand" size="sm" icon={<Sparkles className="h-3 w-3" aria-hidden="true" />}>
            Respons Cepat
          </Badge>
          <h2 className="text-base font-bold text-foreground">Kanal Komunikasi Langsung</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Pilih kanal resmi untuk terhubung dengan tim dukungan Skincluv.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-3 rounded-xl border border-brand-line/70 bg-brand-soft/45 p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-card text-primary shadow-xs">
                {WA_NUM ? (
                  <Phone className="h-[18px] w-[18px]" aria-hidden="true" />
                ) : (
                  <MessageSquare className="h-[18px] w-[18px]" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0 space-y-0.5">
                <div className="text-sm font-bold text-foreground">
                  {WA_NUM ? 'WhatsApp Dukungan CS' : 'Formulir Pesan Terlacak'}
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {WA_NUM
                    ? 'Respon tercepat untuk kendala tagihan Tripay'
                    : 'Kirim nomor tagihan INV-... langsung ke antrean CS'}
                </p>
              </div>
            </div>

            {WA_NUM ? (
              <Button
                variant="primary"
                size="sm"
                stackMobile
                href={`https://wa.me/${WA_NUM}?text=Halo%20Admin%20Skincluv,%20saya%20butuh%20bantuan`}
                target="_blank"
                rel="noopener noreferrer"
                iconRight={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                Chat WhatsApp
              </Button>
            ) : (
              <Button
                variant="primary"
                size="sm"
                stackMobile
                href="#contact-form"
                iconRight={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                Tulis Pesan
              </Button>
            )}
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-border bg-muted/40 p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gold-soft text-gold">
                <Mail className="h-[18px] w-[18px]" aria-hidden="true" />
              </div>
              <div className="min-w-0 space-y-0.5">
                <div className="text-sm font-bold text-foreground">Email Dukungan &amp; Masukan</div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Privasi data UU PDP, refund &amp; bantuan akun ({SUPPORT_EMAIL})
                </p>
              </div>
            </div>
            <Button
              variant="secondary"
              size="sm"
              stackMobile
              href={SUPPORT_MAILTO}
              iconRight={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Kirim Email
            </Button>
          </div>
        </div>
      </Card>

      <Card className="space-y-4">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gold-soft text-gold">
            <Clock className="h-[18px] w-[18px]" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-foreground">Jam Operasional Pelayanan</h3>
            <p className="text-xs leading-relaxed text-muted-foreground">
              <strong className="text-foreground">Senin – Jumat:</strong> 09.00 – 18.00 WIB
              <br />
              <strong className="text-foreground">Sabtu – Minggu / Libur:</strong> 10.00 – 16.00 WIB
              (Piket Khusus Kendala Tagihan)
            </p>
          </div>
        </div>

        <Alert
          variant="info"
          compact
          icon={<ShieldCheck className="h-[18px] w-[18px]" aria-hidden="true" />}
          title="Jaminan Transaksi Berizin Resmi"
        >
          Seluruh transaksi digitalmu diproses secara resmi melalui mitra payment gateway berizin
          Bank Indonesia: <strong>PT Trikarya Pratama Sukses (Tripay)</strong>.
        </Alert>
      </Card>
    </div>
  )
}
