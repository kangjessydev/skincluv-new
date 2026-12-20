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
      className="cluv-chat-feedback"
      role="group"
      aria-label="Penilaian respons Skinsistant AI"
      data-feedback-rating={rating}
    >
      <button
        type="button"
        className={`cluv-chat-feedback-btn is-up${rating === 1 ? ' is-active' : ''}`}
        aria-label="Respons membantu"
        aria-pressed={rating === 1}
        disabled={isSubmitting}
        onClick={() => void handleVote(1)}
      >
        <ThumbsUp size={13} aria-hidden="true" />
      </button>
      <button
        type="button"
        className={`cluv-chat-feedback-btn is-down${rating === -1 ? ' is-active' : ''}`}
        aria-label="Respons kurang membantu"
        aria-pressed={rating === -1}
        disabled={isSubmitting}
        onClick={() => void handleVote(-1)}
      >
        <ThumbsDown size={13} aria-hidden="true" />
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
