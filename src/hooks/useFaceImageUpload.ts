// src/hooks/useFaceImageUpload.ts
// Race-safe image upload hook: MIME/5MB guard, Blob URL cleanup & input reset.

import { useState, useRef, useEffect, useCallback, type ChangeEvent, type DragEvent } from 'react'
import { compressImageForAI } from '@/utils/imageQualityValidator'
import { ALLOWED_IMAGE_MIME_TYPES, MAX_FACE_IMAGE_BYTES } from '@/utils/faceScanHelpers'

interface UseFaceImageUploadOptions {
  onValidationError: (msg: string) => void
  onFileAccepted: () => void
}

export function useFaceImageUpload({ onValidationError, onFileAccepted }: UseFaceImageUploadOptions) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [imageBase64, setImageBase64] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const previewUrlRef = useRef<string | null>(null)
  const fileSeqRef = useRef(0)
  const isMountedRef = useRef(true)
  const onValidationErrorRef = useRef(onValidationError)
  const onFileAcceptedRef = useRef(onFileAccepted)

  onValidationErrorRef.current = onValidationError
  onFileAcceptedRef.current = onFileAccepted

  const replacePreviewUrl = useCallback((nextUrl: string | null) => {
    if (previewUrlRef.current && previewUrlRef.current !== nextUrl) {
      URL.revokeObjectURL(previewUrlRef.current)
    }
    previewUrlRef.current = nextUrl
    setPreviewUrl(nextUrl)
  }, [])

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current)
        previewUrlRef.current = null
      }
    }
  }, [])

  const resetFileInput = () => {
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const processFile = useCallback(
    async (file: File) => {
      const mime = file.type.toLowerCase()
      if (!ALLOWED_IMAGE_MIME_TYPES.has(mime)) {
        onValidationErrorRef.current('Format foto harus JPG, PNG, atau WEBP.')
        resetFileInput()
        return
      }
      if (file.size > MAX_FACE_IMAGE_BYTES) {
        onValidationErrorRef.current('Ukuran foto maksimal 5 MB. Silakan pilih file yang lebih ringan.')
        resetFileInput()
        return
      }

      const seq = ++fileSeqRef.current
      onFileAcceptedRef.current()
      setImageBase64(null)
      replacePreviewUrl(URL.createObjectURL(file))
      resetFileInput()

      try {
        const base64Data = await compressImageForAI(file, 800, 0.7)
        if (!isMountedRef.current || seq !== fileSeqRef.current) return
        setImageBase64(base64Data)
      } catch {
        const reader = new FileReader()
        reader.onload = (ev) => {
          if (!isMountedRef.current || seq !== fileSeqRef.current) return
          const res = typeof ev.target?.result === 'string' ? ev.target.result : ''
          setImageBase64(res.split(',')[1] || null)
        }
        reader.readAsDataURL(file)
      }
    },
    [replacePreviewUrl]
  )

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) void processFile(file)
  }

  const handleDragOver = (e: DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = (e: DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }

  const handleDrop = (e: DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) void processFile(file)
  }

  const clearImage = useCallback(() => {
    fileSeqRef.current++
    replacePreviewUrl(null)
    setImageBase64(null)
    resetFileInput()
  }, [replacePreviewUrl])

  return {
    previewUrl,
    imageBase64,
    isDragging,
    fileInputRef,
    handleFileChange,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    clearImage,
  }
}
