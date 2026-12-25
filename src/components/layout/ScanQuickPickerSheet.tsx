import { ChevronRight, FlaskConical, ScanFace } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ENABLE_FACE_SCAN } from '@/config/featureFlags'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui'

interface ScanQuickPickerSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const SCAN_OPTIONS = [
  ...(ENABLE_FACE_SCAN
    ? [
        {
          to: '/face-scan',
          title: 'Skin Assessment AI',
          description: 'Pemetaan visual kondisi kulit wajah dalam hitungan detik.',
          icon: ScanFace,
          toneClass: 'bg-brand-soft text-primary border-brand-line/70',
        },
      ]
    : []),
  {
    to: '/ingredient-scan',
    title: 'Analisis Komposisi Produk',
    description: 'Foto label kemasan untuk cek kecocokan bahan terhadap kulitmu.',
    icon: FlaskConical,
    toneClass: 'bg-purple-soft text-purple border-purple/20',
  },
] as const

export default function ScanQuickPickerSheet({
  open,
  onOpenChange,
}: ScanQuickPickerSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        isOpen={open}
        onBackClose={() => onOpenChange(false)}
        className="px-4 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]"
      >
        <SheetHeader className="px-1 pt-2 pb-3 pr-12">
          <SheetTitle className="font-display text-lg">Pilih Jenis Pemindaian</SheetTitle>
          <SheetDescription>
            Pilih pemindaian visual kulit atau analisis komposisi kemasan skincare.
          </SheetDescription>
        </SheetHeader>

        <div className="grid gap-3">
          {SCAN_OPTIONS.map(({ to, title, description, icon: Icon, toneClass }) => (
            <Link
              key={to}
              to={to}
              onClick={() => onOpenChange(false)}
              className="group flex min-h-20 items-center gap-3.5 rounded-2xl border border-border bg-card p-4 shadow-xs transition-[background-color,border-color,transform] duration-150 hover:border-brand-line hover:bg-brand-soft/40 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border ${toneClass}`}
                aria-hidden="true"
              >
                <Icon className="h-6 w-6" strokeWidth={2} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-foreground">{title}</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                  {description}
                </span>
              </span>
              <ChevronRight
                className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  )
}
