import { useCallback, useState } from 'react'
import { compressImageForAI } from '@/utils/imageQualityValidator'

export type ChatImageMimeType = 'image/jpeg' | 'image/png' | 'image/webp'

export interface ChatImageAttachment {
  base64: string
  mimeType: ChatImageMimeType
  previewUrl: string
  fileName: string
}

const ALLOWED_MIME_TYPES = new Set<string>(['image/jpeg', 'image/png', 'image/webp'])
const MAX_RAW_FILE_BYTES = 10 * 1024 * 1024

function detectBase64ImageMime(base64: string, fallbackType: string): ChatImageMimeType {
  if (base64.startsWith('iVBORw')) return 'image/png'
  if (base64.startsWith('UklGR')) return 'image/webp'
  if (base64.startsWith('/9j/')) return 'image/jpeg'
  if (fallbackType === 'image/png' || fallbackType === 'image/webp') return fallbackType
  return 'image/jpeg'
}

export function useChatImageAttachment() {
  const [attachment, setAttachment] = useState<ChatImageAttachment | null>(null)
  const [isCompressing, setIsCompressing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const clearAttachment = useCallback(() => {
    setAttachment(null)
    setError(null)
  }, [])

  const selectFile = useCallback(async (file: File) => {
    setError(null)
    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      setError('Format foto harus JPG, PNG, atau WebP.')
      return
    }
    if (file.size > MAX_RAW_FILE_BYTES) {
      setError('Ukuran foto maksimal 10 MB.')
      return
    }

    setIsCompressing(true)
    try {
      const rawBase64 = await compressImageForAI(file, 1400, 0.82)
      const cleaned = rawBase64.replace(/^data:image\/[^;]+;base64,/i, '').trim()
      if (!cleaned) {
        setError('Gagal membaca file gambar. Coba pilih foto lain.')
        return
      }
      const mimeType = detectBase64ImageMime(cleaned, file.type)
      setAttachment({
        base64: cleaned,
        mimeType,
        previewUrl: `data:${mimeType};base64,${cleaned}`,
        fileName: file.name || 'foto-kemasan.jpg',
      })
    } catch {
      setError('Gagal memproses foto kemasan. Silakan coba lagi.')
    } finally {
      setIsCompressing(false)
    }
  }, [])

  return {
    attachment,
    isCompressing,
    error,
    selectFile,
    clearAttachment,
  }
}
