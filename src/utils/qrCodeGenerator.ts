// src/utils/qrCodeGenerator.ts
// Lightweight lazy-loaded QR generator backed by uqr (~4 KB gzipped, 0 KB on `/` & `/w/:brandSlug`).
// Uses pure high-contrast 'black' / 'white' modules (zero #hex/rgba literals, safe SVG/Canvas output).

export interface QrMatrixData {
  size: number
  modules: boolean[][]
}

export async function generateQrMatrix(value: string): Promise<QrMatrixData> {
  const { encode } = await import('uqr')
  const encoded = encode(value, { ecc: 'M', border: 2 })
  return {
    size: encoded.size,
    modules: encoded.data,
  }
}

export function buildQrSvgMarkup(matrix: QrMatrixData, pixelSize = 512): string {
  const rects: string[] = []
  for (let y = 0; y < matrix.size; y++) {
    const row = matrix.modules[y]
    for (let x = 0; x < row.length; x++) {
      if (row[x]) {
        rects.push(`<rect x="${x}" y="${y}" width="1" height="1" />`)
      }
    }
  }
  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${matrix.size} ${matrix.size}" width="${pixelSize}" height="${pixelSize}" shape-rendering="crispEdges">`,
    `<rect width="100%" height="100%" fill="white" />`,
    `<g fill="black">${rects.join('')}</g>`,
    `</svg>`,
  ].join('')
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function sanitizeQrFilename(slug: string, ext: 'png' | 'svg'): string {
  const clean = slug.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/(^-|-$)/g, '') || 'widget'
  return `skincluv-qr-${clean}.${ext}`
}

export function downloadQrSvg(matrix: QrMatrixData, slug: string): void {
  const svg = buildQrSvgMarkup(matrix, 1024)
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
  triggerBlobDownload(blob, sanitizeQrFilename(slug, 'svg'))
}

export async function downloadQrPng(
  matrix: QrMatrixData,
  slug: string,
  pixelSize = 1024
): Promise<boolean> {
  if (typeof document === 'undefined') return false
  const canvas = document.createElement('canvas')
  canvas.width = pixelSize
  canvas.height = pixelSize
  const ctx = canvas.getContext('2d')
  if (!ctx) return false

  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, pixelSize, pixelSize)

  const cellSize = Math.floor(pixelSize / matrix.size)
  const offset = Math.floor((pixelSize - cellSize * matrix.size) / 2)
  ctx.fillStyle = 'black'

  for (let y = 0; y < matrix.size; y++) {
    const row = matrix.modules[y]
    for (let x = 0; x < row.length; x++) {
      if (row[x]) {
        ctx.fillRect(offset + x * cellSize, offset + y * cellSize, cellSize, cellSize)
      }
    }
  }

  return new Promise<boolean>((resolve) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        resolve(false)
        return
      }
      triggerBlobDownload(blob, sanitizeQrFilename(slug, 'png'))
      resolve(true)
    }, 'image/png')
  })
}
