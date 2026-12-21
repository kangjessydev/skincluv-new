// src/components/chat/ChatFeedbackBar.tsx
// Accessible thumbs up/down feedback bar for Skinsistant AI messages backed by record_ai_feedback RPC.

import { useEffect, useRef, useState } from 'react'
import { ThumbsDown, ThumbsUp } from 'lucide-react'
import { submitAiFeedbackRpc } from '@/lib/chatbotPersistence'
import type { AiFeedbackRating } from '@/pages/app/chatbotTypes'

interface ChatFeedbackBarProps {
  logId: string
  initialFeedback?: AiFeedbackRating
}

export default function ChatFeedbackBar({ logId, initialFeedback = 0 }: ChatFeedbackBarProps) {
  const [rating, setRating] = useState<AiFeedbackRating>(initialFeedback)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const activeLogIdRef = useRef(logId)

  useEffect(() => {
    activeLogIdRef.current = logId
    setRating(initialFeedback)
    setErrorMsg(null)
    setIsSubmitting(false)
  }, [initialFeedback, logId])

  const handleVote = async (target: 1 | -1) => {
    if (isSubmitting) return
    const requestLogId = logId
    const previousRating = rating
    const nextRating: AiFeedbackRating = rating === target ? 0 : target

    setErrorMsg(null)
    setRating(nextRating)
    setIsSubmitting(true)

    try {
      const ok = await submitAiFeedbackRpc(requestLogId, nextRating)
      if (activeLogIdRef.current !== requestLogId) return
      if (!ok) {
        setRating(previousRating)
        setErrorMsg('Gagal menyimpan masukan')
      }
    } catch {
      if (activeLogIdRef.current !== requestLogId) return
      setRating(previousRating)
      setErrorMsg('Gagal menyimpan masukan')
    } finally {
      if (activeLogIdRef.current === requestLogId) setIsSubmitting(false)
    }
  }

  return (
    <div
      className="mt-2 flex flex-wrap items-center gap-2"
      role="group"
      aria-label="Penilaian respons Skinsistant AI"
      data-feedback-rating={rating}
    >
      <button
        type="button"
        className={`inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg border transition-[background-color,border-color,color,transform] duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 cursor-pointer ${
          rating === 1
            ? 'border-brand-line bg-brand-soft text-brand-foreground'
            : 'border-border bg-card text-muted-foreground hover:border-brand-line/70 hover:bg-brand-soft/50 hover:text-brand-foreground'
        }`}
        aria-label="Respons membantu"
        aria-pressed={rating === 1}
        disabled={isSubmitting}
        onClick={() => void handleVote(1)}
      >
        <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        className={`inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg border transition-[background-color,border-color,color,transform] duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 cursor-pointer ${
          rating === -1
            ? 'border-destructive/35 bg-danger-soft text-destructive'
            : 'border-border bg-card text-muted-foreground hover:border-destructive/30 hover:bg-danger-soft/60 hover:text-destructive'
        }`}
        aria-label="Respons kurang membantu"
        aria-pressed={rating === -1}
        disabled={isSubmitting}
        onClick={() => void handleVote(-1)}
      >
        <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      {errorMsg ? (
        <span className="text-xs font-medium text-destructive" role="alert">
          {errorMsg}
        </span>
      ) : (
        rating !== 0 && (
          <span className="text-xs font-medium text-muted-foreground">
            Terima kasih atas masukanmu
          </span>
        )
      )}
    </div>
  )
}
