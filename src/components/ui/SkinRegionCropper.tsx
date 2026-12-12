import { useEffect, useMemo, useRef, useState } from 'react'
import { MapPin } from 'lucide-react'
import '@/styles/ui-components.css'

export interface SanitizeResult {
  ymin: number
  xmin: number
  ymax: number
  xmax: number
}

function sanitizeBox(box?: number[]): SanitizeResult | null {
  if (!Array.isArray(box) || box.length !== 4) return null

  const numbers = box.map((val) => Number(val))
  if (numbers.some((num) => isNaN(num))) return null

  let [ymin, xmin, ymax, xmax] = numbers

  // Clamp within 0-100%
  ymin = Math.max(0, Math.min(100, ymin))
  xmin = Math.max(0, Math.min(100, xmin))
  ymax = Math.max(0, Math.min(100, ymax))
  xmax = Math.max(0, Math.min(100, xmax))

  if (ymax <= ymin || xmax <= xmin) return null

  return { ymin, xmin, ymax, xmax }
}

interface SkinRegionCropperProps {
  imageSrc: string
  box?: number[]
  label: string
  location: string
  description: string
  severity?: 'low' | 'medium' | 'high'
  isSelected?: boolean
  onClick?: () => void
}

export function SkinRegionCropper({
  imageSrc,
  box,
  label,
  location,
  description,
  severity = 'medium',
  isSelected = false,
  onClick,
}: SkinRegionCropperProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [cropSuccess, setCropSuccess] = useState(false)

  const boxLen = box?.length ?? 0
  const b0 = box?.[0]
  const b1 = box?.[1]
  const b2 = box?.[2]
  const b3 = box?.[3]

  const sanitized = useMemo(
    () => (boxLen === 4 ? sanitizeBox([b0 ?? 0, b1 ?? 0, b2 ?? 0, b3 ?? 0]) : null),
    [boxLen, b0, b1, b2, b3]
  )

  useEffect(() => {
    setCropSuccess(false)
    if (!sanitized || !imageSrc) {
      return
    }

    let isMounted = true
    const img = new Image()
    img.crossOrigin = 'anonymous'

    img.onload = () => {
      if (!isMounted || !canvasRef.current) return

      const canvas = canvasRef.current
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      const { naturalWidth: nw, naturalHeight: nh } = img

      // Convert percentages to absolute pixel bounds
      const sx = (sanitized.xmin / 100) * nw
      const sy = (sanitized.ymin / 100) * nh
      const sw = Math.max(1, ((sanitized.xmax - sanitized.xmin) / 100) * nw)
      const sh = Math.max(1, ((sanitized.ymax - sanitized.ymin) / 100) * nh)

      // Set destination canvas size preserving natural crop aspect ratio
      const maxDim = 160
      const ratio = maxDim / Math.max(sw, sh)
      canvas.width = Math.max(1, Math.round(sw * ratio))
      canvas.height = Math.max(1, Math.round(sh * ratio))

      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height)
      setCropSuccess(true)
    }

    img.onerror = () => {
      if (isMounted) setCropSuccess(false)
    }

    img.src = imageSrc

    return () => {
      isMounted = false
    }
  }, [imageSrc, sanitized])

  const severityBadgeClass =
    severity === 'high'
      ? 'severity-high'
      : severity === 'medium'
      ? 'severity-medium'
      : 'severity-low'

  return (
    <div
      className={`skin-region-card ${isSelected ? 'is-selected' : ''}`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onClick()
              }
            }
          : undefined
      }
    >
      {/* Thumbnail Container */}
      <div className="crop-thumbnail-box">
        {sanitized && (
          <canvas
            ref={canvasRef}
            className={`crop-canvas ${cropSuccess ? '' : 'is-hidden'}`}
          />
        )}
        {(!sanitized || !cropSuccess) && (
          <div className="crop-fallback-icon">
            <MapPin size={24} />
          </div>
        )}
      </div>

      {/* Region Details */}
      <div className="region-details">
        <div className="region-header">
          <h4 className="region-label">{label}</h4>
          <span className={`severity-badge ${severityBadgeClass}`}>
            {severity === 'high' ? 'Perhatian' : severity === 'medium' ? 'Sedang' : 'Ringan'}
          </span>
        </div>
        <span className="region-location cluv-flex-row cluv-gap-1">
          <MapPin size={12} className="cluv-flex-shrink-0" />
          <span>{location}</span>
        </span>
        <p className="region-desc">{description}</p>
      </div>


    </div>
  )
}
