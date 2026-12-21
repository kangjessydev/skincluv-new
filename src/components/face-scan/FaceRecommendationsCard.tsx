// src/components/face-scan/FaceRecommendationsCard.tsx
// Stage 3 Hero Actives grid honoring allergy/barrier empty lists & PerBPOM-compliant copy.

import { MessageSquare, ShieldCheck, ShoppingBag } from 'lucide-react'
import { Badge, Button, Card } from '@/components/ui'
import type { RecommendedIngredient } from '@/utils/faceScanHelpers'

export interface FaceRecommendationsCardProps {
  heroIngredients: RecommendedIngredient[]
  createdScanId: string | null
}

export function FaceRecommendationsCard({
  heroIngredients,
  createdScanId,
}: FaceRecommendationsCardProps) {
  return (
    <Card className="flex flex-col gap-4">
      <div>
        <span className="text-[11px] font-bold uppercase tracking-wider text-gold">
          Formulasi Kosmetik Target
        </span>
        <h3 className="mt-1 text-base font-bold text-foreground">
          Hero Actives yang Selaras untuk Kulitmu
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
          Kandungan bahan kosmetik yang relevan untuk mendukung perawatan kulit berdasarkan hasil
          foto serta preferensi pantanganmu.
        </p>
      </div>

      {heroIngredients.length === 0 ? (
        <div className="flex items-start gap-3 rounded-xl border border-brand-line/70 bg-brand-soft/45 p-4">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
          <p className="text-xs leading-relaxed text-foreground/85 sm:text-sm">
            Tidak ada bahan aktif tambahan yang disarankan pada observasi ini agar skin barrier
            tetap tenang dan sesuai pantangan sensitivitasmu. Prioritaskan pembersih wajah lembut,
            pelembap dasar, dan sunscreen harian.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {heroIngredients.map((item, idx) => {
            const isEssential = item.priority === 'essential'
            const cleanName = item.name.replace(/^Kandungan yang cocok:\s*/i, '').trim()
            const searchKeyword = `serum ${cleanName}`
            const chatQuery = `Bagaimana cara dan urutan pemakaian ${cleanName} yang sesuai untuk profil kulitku?`
            const chatTo = createdScanId
              ? `/chatbot?scan_id=${createdScanId}&q=${encodeURIComponent(chatQuery)}`
              : `/chatbot?q=${encodeURIComponent(`Bagaimana cara pemakaian ${cleanName} yang sesuai untuk profil kulitku?`)}`

            return (
              <div
                key={`${cleanName}-${idx}`}
                className="flex flex-col gap-2.5 rounded-xl border border-border bg-muted/25 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h4 className="text-sm font-bold text-foreground">{cleanName}</h4>
                  <Badge variant={isEssential ? 'brand' : 'secondary'} size="sm">
                    {isEssential ? 'Prioritas Utama' : 'Pendukung'}
                  </Badge>
                </div>

                <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  {item.purpose}
                </p>

                <span className="text-[11px] text-muted-foreground">
                  Bahan kosmetik, bukan obat — hasil bervariasi tiap orang.
                </span>

                <div className="mt-auto flex flex-wrap gap-2 pt-1">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    href={`https://shopee.co.id/search?keyword=${encodeURIComponent(searchKeyword)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    iconLeft={<ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />}
                  >
                    Marketplace ↗
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    className="flex-1"
                    to={chatTo}
                    iconLeft={<MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />}
                  >
                    Tanya Pakai
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </Card>
  )
}
