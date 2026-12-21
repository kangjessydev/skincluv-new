import { ArrowUpRight, FlaskConical, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  Skeleton,
  buttonVariants,
} from '@/components/ui/shadcn'
import type { DashboardProductSummary } from '@/hooks/useDashboardData'
import { cn } from '@/lib/utils'

export interface DashboardProductCardProps {
  loading: boolean
  productSummary: DashboardProductSummary
}

export function DashboardProductCard({
  loading,
  productSummary,
}: DashboardProductCardProps) {
  const { total_products_scanned, safe_products_count, avg_safety_score } = productSummary
  const hasProducts = total_products_scanned > 0
  const formattedAvg =
    typeof avg_safety_score === 'number' && Number.isFinite(avg_safety_score)
      ? Math.round(avg_safety_score)
      : null

  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="pb-4">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-brand-line/70 bg-brand-soft text-primary"
          >
            <FlaskConical className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <CardTitle>Ringkasan Produk</CardTitle>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Kesesuaian komposisi terhadap profil kulitmu
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex-1">
        {loading ? (
          <div className="grid grid-cols-2 gap-3">
            <Skeleton className="h-20 w-full rounded-xl" />
            <Skeleton className="h-20 w-full rounded-xl" />
          </div>
        ) : hasProducts ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-border bg-muted/45 p-3.5">
                <span className="block text-[11px] font-medium text-muted-foreground">
                  Produk Dipindai
                </span>
                <strong className="mt-1 block text-2xl font-extrabold text-foreground tabular-nums">
                  {total_products_scanned}
                </strong>
              </div>
              <div className="rounded-xl border border-brand-line/80 bg-brand-soft/65 p-3.5">
                <span className="block text-[11px] font-medium text-brand-foreground">
                  Formula Sesuai
                </span>
                <strong className="mt-1 block text-2xl font-extrabold text-primary tabular-nums">
                  {safe_products_count}
                </strong>
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-xl border border-border/80 bg-card p-3 text-xs leading-relaxed text-muted-foreground">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span>
                Rata-rata skor kesesuaian formula:{' '}
                <strong className="font-bold text-foreground tabular-nums">
                  {formattedAvg !== null ? `${formattedAvg}/100` : 'Belum tersedia'}
                </strong>
              </span>
            </div>
          </div>
        ) : (
          <div className="flex h-full min-h-[156px] flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/35 px-4 py-6 text-center">
            <FlaskConical className="h-7 w-7 text-muted-foreground" strokeWidth={1.6} aria-hidden="true" />
            <h3 className="mt-2.5 text-sm font-bold text-foreground">Belum ada produk dipindai</h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Foto label komposisi skincare untuk memeriksa potensi iritan dan kecocokannya dengan
              profil kulitmu.
            </p>
          </div>
        )}
      </CardContent>

      <CardFooter>
        <Link
          to="/ingredient-scan"
          className={cn(
            buttonVariants({ variant: 'outline', size: 'sm' }),
            'w-full rounded-full'
          )}
        >
          <FlaskConical className="h-4 w-4" aria-hidden="true" />
          <span>Analisis Komposisi Produk</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </CardFooter>
    </Card>
  )
}
