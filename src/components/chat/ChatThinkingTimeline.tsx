// src/components/chat/ChatThinkingTimeline.tsx
// Collapsible Cluv live stage checklist rendering real backend progress events during SSE streaming.

import { useState } from 'react'
import { CheckCircle2, ChevronDown, ChevronUp, Loader2, MinusCircle } from 'lucide-react'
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
    <div className="cluv-chat-timeline">
      <button
        type="button"
        className="cluv-chat-timeline-toggle"
        onClick={() => setIsExpanded((prev) => !prev)}
        aria-expanded={isExpanded}
      >
        <span className="cluv-chat-timeline-toggle-left">
          {isLive && <Loader2 size={14} className="cluv-animate-spin cluv-text-teal" />}
          <span className="cluv-chat-timeline-heading">{headerLabel}</span>
        </span>
        {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>

      {isExpanded && (
        <div className="cluv-chat-timeline-steps">
          {displayStages.map((stage) => (
            <div
              key={stage.step}
              className={`cluv-chat-timeline-step ${stage.status === 'done' ? 'is-done' : ''}`}
            >
              {stage.status === 'running' ? (
                <Loader2 size={13} className="cluv-chat-timeline-icon cluv-animate-spin cluv-text-teal" />
              ) : stage.status === 'done' ? (
                <CheckCircle2 size={13} className="cluv-chat-timeline-icon cluv-text-teal" />
              ) : (
                <MinusCircle size={13} className="cluv-chat-timeline-icon cluv-text-muted" />
              )}
              <span className="cluv-chat-timeline-label">
                {stage.label}
                {stage.detail && stage.step !== 'web_search' && (
                  <span className="cluv-chat-timeline-detail">{stage.detail}</span>
                )}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
