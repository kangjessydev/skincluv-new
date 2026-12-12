// src/lib/chatAttachmentCache.ts
// TTL-bounded in-memory scan cache for chat attachment cards with cross-session/deletion invalidation (Invariant 12).

import type { FaceScan, IngredientScan } from '@/types/database'

const CACHE_TTL_MS = 5 * 60 * 1000

interface CacheEntry<T> {
  value: T | null
  cachedAt: number
}

const faceScanCache = new Map<string, CacheEntry<FaceScan>>()
const ingredientScanCache = new Map<string, CacheEntry<IngredientScan>>()
const listeners = new Set<() => void>()

function notifyInvalidation(): void {
  listeners.forEach((listener) => {
    try {
      listener()
    } catch {
      // Ignore individual subscriber errors during cache teardown
    }
  })
}

function getCachedEntry<T>(
  store: Map<string, CacheEntry<T>>,
  id: string
): { hit: boolean; value: T | null | undefined } {
  const entry = store.get(id)
  if (!entry) return { hit: false, value: undefined }
  if (Date.now() - entry.cachedAt > CACHE_TTL_MS) {
    store.delete(id)
    return { hit: false, value: undefined }
  }
  return { hit: true, value: entry.value }
}

export function getCachedFaceScan(id: string): { hit: boolean; value: FaceScan | null | undefined } {
  return getCachedEntry(faceScanCache, id)
}

export function setCachedFaceScan(id: string, value: FaceScan | null): void {
  faceScanCache.set(id, { value, cachedAt: Date.now() })
}

export function invalidateFaceScanCache(id?: string): void {
  if (id) {
    faceScanCache.delete(id)
  } else {
    faceScanCache.clear()
  }
  notifyInvalidation()
}

export function getCachedIngredientScan(
  id: string
): { hit: boolean; value: IngredientScan | null | undefined } {
  return getCachedEntry(ingredientScanCache, id)
}

export function setCachedIngredientScan(id: string, value: IngredientScan | null): void {
  ingredientScanCache.set(id, { value, cachedAt: Date.now() })
}

export function invalidateIngredientScanCache(id?: string): void {
  if (id) {
    ingredientScanCache.delete(id)
  } else {
    ingredientScanCache.clear()
  }
  notifyInvalidation()
}

export function clearAllChatAttachmentCaches(): void {
  faceScanCache.clear()
  ingredientScanCache.clear()
  notifyInvalidation()
}

export function subscribeAttachmentCacheInvalidation(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
