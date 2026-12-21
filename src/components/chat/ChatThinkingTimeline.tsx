// src/components/chat/ChatThinkingTimeline.tsx
// Collapsible live stage checklist rendering real backend progress events during SSE streaming.

import { useState } from 'react'
import { CheckCircle2, ChevronDown, ChevronUp, Loader2, MinusCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { ChatStageItem } from '@/pages/app/chatbotTypes'

interface ChatThinkingTimelineProps {
  stages: ChatStageItem[]
  isLive?: boolean
}

export default function ChatThinkingTimeline({
  stages,
  isLive = true,
}: ChatThinkingTimelineProps) {
  const [isExpanded, setIsExpanded] = useState(true)

  const displayStages: ChatStageItem[] =
    stages.length > 0
      ? stages
      : [{ step: 'context', status: 'running', label: 'Menghubungkan ke Skinsistant...' }]

  const currentRunning = [...displayStages].reverse().find((s) => s.status === 'running')
  const headerLabel = currentRunning
    ? currentRunning.label
    : `Memproses ${displayStages.length} langkah analisis...`

  return (
    <div className="mb-2.5 overflow-hidden rounded-xl border border-border bg-muted/40">
      <button
        type="button"
        className="flex min-h-9 w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs font-semibold text-foreground transition-colors hover:bg-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring cursor-pointer"
        onClick={() => setIsExpanded((prev) => !prev)}
        aria-expanded={isExpanded}
      >
        <span className="flex min-w-0 items-center gap-2">
          {isLive && (
            <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-primary" aria-hidden="true" />
          )}
          <span className="truncate">{headerLabel}</span>
        </span>
        {isExpanded ? (
          <ChevronUp className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
        )}
      </button>

      {isExpanded && (
        <div className="flex flex-col gap-1.5 border-t border-border/70 px-3 py-2.5">
          {displayStages.map((stage) => (
            <div
              key={stage.step}
              className={cn(
                'flex items-start gap-2 text-xs leading-snug',
                stage.status === 'done' ? 'text-muted-foreground' : 'text-foreground'
              )}
            >
              {stage.status === 'running' ? (
                <Loader2
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 animate-spin text-primary"
                  aria-hidden="true"
                />
              ) : stage.status === 'done' ? (
                <CheckCircle2
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary"
                  aria-hidden="true"
                />
              ) : (
                <MinusCircle
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
              )}
              <span className="min-w-0 flex-1">
                {stage.label}
                {stage.detail && (
                  <span className="ml-1.5 text-[11px] text-muted-foreground">{stage.detail}</span>
                )}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
