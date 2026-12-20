// src/components/chat/ChatFeedbackBar.tsx
// Accessible thumbs up/down feedback bar for Skinsistant AI messages backed by record_ai_feedback RPC.

import { useEffect, useState } from 'react'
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

  useEffect(() => {
    setRating(initialFeedback)
    setErrorMsg(null)
  }, [initialFeedback, logId])

  const handleVote = async (target: 1 | -1) => {
    if (isSubmitting) return
    const previousRating = rating
    const nextRating: AiFeedbackRating = rating === target ? 0 : target

    setErrorMsg(null)
    setRating(nextRating)
    setIsSubmitting(true)

    try {
      const ok = await submitAiFeedbackRpc(logId, nextRating)
      if (!ok) {
        setRating(previousRating)
        setErrorMsg('Gagal menyimpan masukan')
      }
    } catch {
      setRating(previousRating)
      setErrorMsg('Gagal menyimpan masukan')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="cluv-chat-feedback" role="group" aria-label="Penilaian respons Skinsistant AI">
      <button
        type="button"
        className={`cluv-chat-feedback-btn is-up${rating === 1 ? ' is-active' : ''}`}
        aria-label="Respons membantu"
        aria-pressed={rating === 1}
        disabled={isSubmitting}
        onClick={() => void handleVote(1)}
      >
        <ThumbsUp size={13} />
      </button>
      <button
        type="button"
        className={`cluv-chat-feedback-btn is-down${rating === -1 ? ' is-active' : ''}`}
        aria-label="Respons kurang membantu"
        aria-pressed={rating === -1}
        disabled={isSubmitting}
        onClick={() => void handleVote(-1)}
      >
        <ThumbsDown size={13} />
      </button>
      {errorMsg ? (
        <span className="cluv-chat-feedback-note is-error" role="alert">
          {errorMsg}
        </span>
      ) : (
        rating !== 0 && (
          <span className="cluv-chat-feedback-note">Terima kasih atas masukanmu</span>
        )
      )}
    </div>
  )
}
