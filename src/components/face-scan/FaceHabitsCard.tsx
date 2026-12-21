// src/components/face-scan/FaceHabitsCard.tsx
// Stage 3 Do/Reduce/Avoid habit guide using unified <Tabs> & bottom navigation bar.

import { MessageSquare, RotateCcw } from 'lucide-react'
import { Button, Card, Tabs, type TabItem } from '@/components/ui'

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
  const items: TabItem<'do' | 'reduce' | 'avoid'>[] = []

  if (tipsDo.length > 0) {
    items.push({
      value: 'do',
      label: 'Rutin Lakukan',
      count: tipsDo.length,
      content: (
        <div className="rounded-xl border border-brand-line/70 bg-brand-soft/45 p-4">
          <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-foreground/85">
            {tipsDo.map((tip, idx) => (
              <li key={idx}>{tip}</li>
            ))}
          </ul>
        </div>
      ),
    })
  }

  if (tipsReduce.length > 0) {
    items.push({
      value: 'reduce',
      label: 'Kurangi',
      count: tipsReduce.length,
      content: (
        <div className="rounded-xl border border-gold-line bg-gold-soft p-4">
          <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-foreground/85">
            {tipsReduce.map((tip, idx) => (
              <li key={idx}>{tip}</li>
            ))}
          </ul>
        </div>
      ),
    })
  }

  if (tipsAvoid.length > 0) {
    items.push({
      value: 'avoid',
      label: 'Hindari',
      count: tipsAvoid.length,
      content: (
        <div className="rounded-xl border border-destructive/25 bg-danger-soft p-4">
          <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-foreground/85">
            {tipsAvoid.map((tip, idx) => (
              <li key={idx}>{tip}</li>
            ))}
          </ul>
        </div>
      ),
    })
  }

  return (
    <>
      {items.length > 0 && (
        <Card className="flex flex-col gap-4">
          <div>
            <h3 className="text-base font-bold text-foreground">
              Panduan Kebiasaan &amp; Gaya Hidup Kulit
            </h3>
            <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
              Langkah praktis harian untuk menjaga stabilitas lapisan pelindung kulit
            </p>
          </div>

          <Tabs items={items} defaultValue={items[0].value} fullWidth ariaLabel="Panduan kebiasaan kulit" />
        </Card>
      )}

      <Card>
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <Button
            variant="outline"
            size="md"
            className="sm:flex-1"
            iconLeft={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
            onClick={onResetFlow}
          >
            Scan Foto Baru
          </Button>
          <Button
            variant="primary"
            size="md"
            className="sm:flex-[2]"
            iconLeft={<MessageSquare className="h-4 w-4" aria-hidden="true" />}
            to={createdScanId ? `/chatbot?scan_id=${createdScanId}` : '/chatbot'}
          >
            Diskusikan Rutinitas dengan Skinsistant AI
          </Button>
        </div>
      </Card>
    </>
  )
}
