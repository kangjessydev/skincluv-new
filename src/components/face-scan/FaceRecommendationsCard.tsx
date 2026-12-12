// src/components/face-scan/FaceRecommendationsCard.tsx
// Stage 3 Hero Actives grid honoring allergy/barrier empty lists & PerBPOM-compliant copy.

import { MessageSquare, ShieldCheck, ShoppingBag } from 'lucide-react'
import { Badge, Button } from '@/components/ui'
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
    <section className="cluv-card cluv-gap-4">
      <div>
        <span className="cluv-caption cluv-font-bold cluv-text-gold cluv-uppercase">
          Formulasi Kosmetik Target
        </span>
        <h3 className="cluv-title-card cluv-mt-1 cluv-m-0">
          Hero Actives yang Selaras untuk Kulitmu
        </h3>
        <p className="cluv-caption cluv-text-muted cluv-mt-1 cluv-m-0">
          Kandungan bahan kosmetik yang relevan untuk mendukung perawatan kulit berdasarkan hasil
          foto serta preferensi pantanganmu.
        </p>
      </div>

      {heroIngredients.length === 0 ? (
        <div className="cluv-card-note">
          <ShieldCheck size={18} className="cluv-text-teal" />
          <p className="cluv-caption cluv-text-muted cluv-m-0 cluv-line-relaxed">
            Tidak ada bahan aktif tambahan yang disarankan pada observasi ini agar skin barrier
            tetap tenang dan sesuai pantangan sensitivitasmu. Prioritaskan pembersih wajah lembut,
            pelembap dasar, dan sunscreen harian.
          </p>
        </div>
      ) : (
        <div className="cluv-grid cols-2 cluv-gap-3">
          {heroIngredients.map((item, idx) => {
            const isEssential = item.priority === 'essential'
            const cleanName = item.name.replace(/^Kandungan yang cocok:\s*/i, '').trim()
            const searchKeyword = `serum ${cleanName}`
            const chatQuery = `Bagaimana cara dan urutan pemakaian ${cleanName} yang sesuai untuk profil kulitku?`
            const chatTo = createdScanId
              ? `/chatbot?scan_id=${createdScanId}&q=${encodeURIComponent(chatQuery)}`
              : `/chatbot?q=${encodeURIComponent(`Bagaimana cara pemakaian ${cleanName} yang sesuai untuk profil kulitku?`)}`

            return (
              <div key={`${cleanName}-${idx}`} className="cluv-active-item">
                <div className="cluv-active-item-header">
                  <h4 className="cluv-title-card cluv-m-0 cluv-active-item-title">{cleanName}</h4>
                  <Badge variant={isEssential ? 'teal' : 'slate'} size="sm">
                    {isEssential ? 'Prioritas Utama' : 'Pendukung'}
                  </Badge>
                </div>

                <p className="cluv-body cluv-text-muted cluv-m-0 cluv-active-item-desc">
                  {item.purpose}
                </p>

                <span className="cluv-caption cluv-text-muted cluv-active-item-disclaimer">
                  Bahan kosmetik, bukan obat — hasil bervariasi tiap orang.
                </span>

                <div className="cluv-flex-row cluv-gap-2 cluv-mt-2 cluv-flex-wrap">
                  <Button
                    variant="outline"
                    size="sm"
                    className="cluv-flex-1"
                    href={`https://shopee.co.id/search?keyword=${encodeURIComponent(searchKeyword)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    iconLeft={<ShoppingBag size={13} />}
                  >
                    Marketplace ↗
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    className="cluv-flex-1"
                    to={chatTo}
                    iconLeft={<MessageSquare size={13} />}
                  >
                    Tanya Pakai
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
