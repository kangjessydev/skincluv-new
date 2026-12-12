// src/components/face-scan/FaceHabitsCard.tsx
// Stage 3 Do/Reduce/Avoid habit guide (no fake filler arrays) & bottom navigation bar.

import { MessageSquare, RotateCcw } from 'lucide-react'
import { Button, Card } from '@/components/ui'

export interface FaceHabitsCardProps {
  tipsDo: string[]
  tipsReduce: string[]
  tipsAvoid: string[]
  createdScanId: string | null
  onResetFlow: () => void
}

export function FaceHabitsCard({
  tipsDo,
  tipsReduce,
  tipsAvoid,
  createdScanId,
  onResetFlow,
}: FaceHabitsCardProps) {
  const hasAnyTips = tipsDo.length > 0 || tipsReduce.length > 0 || tipsAvoid.length > 0

  return (
    <>
      {hasAnyTips && (
        <section className="cluv-card cluv-gap-4">
          <div>
            <h3 className="cluv-title-card cluv-m-0">Panduan Kebiasaan &amp; Gaya Hidup Kulit</h3>
            <p className="cluv-caption cluv-text-muted cluv-mt-1 cluv-m-0">
              Langkah praktis harian untuk menjaga stabilitas lapisan pelindung kulit
            </p>
          </div>

          <div className="cluv-tips-grid">
            {tipsDo.length > 0 && (
              <div className="cluv-tip-card is-do">
                <h4 className="cluv-font-bold cluv-text-teal cluv-m-0 cluv-body">Rutin Lakukan</h4>
                <ul className="cluv-list-bullet cluv-caption cluv-text-muted cluv-line-relaxed">
                  {tipsDo.map((tip, idx) => (
                    <li key={idx}>{tip}</li>
                  ))}
                </ul>
              </div>
            )}

            {tipsReduce.length > 0 && (
              <div className="cluv-tip-card is-reduce">
                <h4 className="cluv-font-bold cluv-text-gold cluv-m-0 cluv-body">Kurangi</h4>
                <ul className="cluv-list-bullet cluv-caption cluv-text-muted cluv-line-relaxed">
                  {tipsReduce.map((tip, idx) => (
                    <li key={idx}>{tip}</li>
                  ))}
                </ul>
              </div>
            )}

            {tipsAvoid.length > 0 && (
              <div className="cluv-tip-card is-avoid">
                <h4 className="cluv-font-bold cluv-text-rose cluv-m-0 cluv-body">Hindari</h4>
                <ul className="cluv-list-bullet cluv-caption cluv-text-muted cluv-line-relaxed">
                  {tipsAvoid.map((tip, idx) => (
                    <li key={idx}>{tip}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      )}

      <Card>
        <div className="cluv-flex-row cluv-justify-between cluv-items-center cluv-flex-wrap cluv-gap-3">
          <Button
            variant="outline"
            size="md"
            className="cluv-flex-1"
            iconLeft={<RotateCcw size={16} />}
            onClick={onResetFlow}
          >
            Scan Foto Baru
          </Button>
          <Button
            variant="primary"
            size="md"
            className="cluv-flex-2"
            iconLeft={<MessageSquare size={16} />}
            to={createdScanId ? `/chatbot?scan_id=${createdScanId}` : '/chatbot'}
          >
            Diskusikan Rutinitas dengan Skinsistant AI
          </Button>
        </div>
      </Card>
    </>
  )
}
