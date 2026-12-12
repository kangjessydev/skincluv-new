// src/hooks/useIngredientImageUpload.ts
// Race-safe label image upload hook: MIME/5MB guard, OCR compression, selfie gate & WASM/Blob cleanup.

import { useState, useRef, useEffect, useCallback, type ChangeEvent, type DragEvent } from 'react'
import { compressImageForAI } from '@/utils/imageQualityValidator'
import { detectHumanFace, disposeFaceLandmarker } from '@/utils/faceLandmarkDetector'
import { ALLOWED_IMAGE_MIME_TYPES, MAX_FACE_IMAGE_BYTES } from '@/utils/faceScanHelpers'

interface UseIngredientImageUploadOptions {
  onValidationError: (msg: string) => void
  onFileAccepted: () => void
}

async function isDominantSelfieImage(base64Data: string): Promise<boolean> {
  try {
    const faceCheck = await detectHumanFace(base64Data)
    return Boolean(faceCheck.isValidFace && faceCheck.isUnobstructed && faceCheck.faceCoverage > 25)
  } catch (err) {
    console.warn('[useIngredientImageUpload] Selfie pre-check skipped:', err)
    return false
  }
}

export function useIngredientImageUpload({
  onValidationError,
  onFileAccepted,
}: UseIngredientImageUploadOptions) {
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
      disposeFaceLandmarker()
    }
  }, [])

  const resetFileInput = () => {
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const acceptOrRejectBase64 = useCallback(
    async (base64Data: string | null, seq: number) => {
      if (!isMountedRef.current || seq !== fileSeqRef.current) return
      if (!base64Data) {
        replacePreviewUrl(null)
        setImageBase64(null)
        onValidationErrorRef.current('Gagal membaca berkas gambar. Silakan coba pilih foto lain.')
        return
      }

      const isSelfie = await isDominantSelfieImage(base64Data)
      if (!isMountedRef.current || seq !== fileSeqRef.current) return

      if (isSelfie) {
        replacePreviewUrl(null)
        setImageBase64(null)
        onValidationErrorRef.current(
          'Foto yang Anda unggah terdeteksi sebagai wajah manusia. Halaman Scan Komposisi ini khusus untuk membaca label kemasan produk skincare. Gunakan menu Scan Wajah untuk observasi kulit.'
        )
        return
      }

      setImageBase64(base64Data)
    },
    [replacePreviewUrl]
  )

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
        // High-res 1600px compression preserves small label ingredient typography for OCR.
        const base64Data = await compressImageForAI(file, 1600, 0.85)
        await acceptOrRejectBase64(base64Data, seq)
      } catch {
        const reader = new FileReader()
        reader.onload = (ev) => {
          const res = typeof ev.target?.result === 'string' ? ev.target.result : ''
          void acceptOrRejectBase64(res.split(',')[1] || null, seq)
        }
        reader.readAsDataURL(file)
      }
    },
    [acceptOrRejectBase64, replacePreviewUrl]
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
