// src/utils/downloadJson.ts
// Safari-safe client-side JSON file download helper using an attached anchor and deferred revokeObjectURL.

export function downloadJsonFile(payload: unknown, filename: string): boolean {
  try {
    const serialized = JSON.stringify(payload, null, 2)
    const blob = new Blob([serialized], { type: 'application/json;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    return true
  } catch {
    return false
  }
}
