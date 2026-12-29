// src/utils/brandWidgetValidation.ts
// Canonical client-side validators mirroring Migration 106 CHECK constraints 1:1.

import type { BrandWidgetAccentToken } from '@/types/database'

export const BRAND_SLUG_REGEX = /^[a-z0-9-]{3,40}$/
export const BRAND_SLUG_EDGE_OR_DOUBLE_HYPHEN_RE = /(^-|-$|--)/
export const MAX_WIDGET_SKUS = 30
export const MAX_SKU_INCI_ITEMS = 80
export const MAX_SKU_SKIN_TYPES = 10
export const MAX_WIDGET_URL_CHARS = 500

export const RESERVED_BRAND_SLUGS: ReadonlySet<string> = new Set([
  'admin', 'api', 'login', 'register', 'pricing', 'paket', 'dashboard',
  'demo', 'auth', 'checkout', 'chatbot', 'profile', 'privacy', 'terms',
  'faq', 'contact', 'w', 'app', 'static', 'assets', 'support', 'billing',
  'refund-policy', 'medical-disclaimer', 'scan-history', 'ingredient-scan',
  'face-scan', 'missions', 'payment-success', 'privacy-center',
  'reset-password', 'forgot-password', '404',
])

export interface AccentTokenMeta {
  value: BrandWidgetAccentToken
  label: string
  headerClass: string
  badgeVariant: 'brand' | 'gold' | 'info' | 'purple' | 'success'
  buttonClass: string
  swatchClass: string
}

export const WIDGET_ACCENT_TOKENS: readonly AccentTokenMeta[] = [
  {
    value: 'brand',
    label: 'Teal Skincluv',
    headerClass: 'border-brand-line bg-brand-soft/60',
    badgeVariant: 'brand',
    buttonClass: 'bg-primary text-primary-foreground hover:bg-brand-hover',
    swatchClass: 'bg-primary',
  },
  {
    value: 'gold',
    label: 'Amber Hangat',
    headerClass: 'border-gold-line bg-gold-soft/70',
    badgeVariant: 'gold',
    buttonClass: 'bg-gold text-primary-foreground hover:opacity-90',
    swatchClass: 'bg-gold',
  },
  {
    value: 'info',
    label: 'Biru Bersih',
    headerClass: 'border-info/30 bg-info-soft/70',
    badgeVariant: 'info',
    buttonClass: 'bg-info text-primary-foreground hover:opacity-90',
    swatchClass: 'bg-info',
  },
  {
    value: 'purple',
    label: 'Violet Lembut',
    headerClass: 'border-purple/30 bg-purple-soft/70',
    badgeVariant: 'purple',
    buttonClass: 'bg-purple text-primary-foreground hover:opacity-90',
    swatchClass: 'bg-purple',
  },
  {
    value: 'success',
    label: 'Mint Alami',
    headerClass: 'border-success/30 bg-success-soft/70',
    badgeVariant: 'success',
    buttonClass: 'bg-success text-primary-foreground hover:opacity-90',
    swatchClass: 'bg-success',
  },
] as const

export function getAccentTokenMeta(token?: string | null): AccentTokenMeta {
  return (
    WIDGET_ACCENT_TOKENS.find((item) => item.value === token) ?? WIDGET_ACCENT_TOKENS[0]
  )
}

export function normalizeBrandSlug(raw: string): string {
  return raw.trim().toLowerCase()
}

export function validateBrandSlug(
  raw: string
): { ok: true; slug: string } | { ok: false; error: string } {
  const slug = normalizeBrandSlug(raw)
  if (!BRAND_SLUG_REGEX.test(slug)) {
    return {
      ok: false,
      error: 'Nama link toko harus 3–40 huruf kecil, angka, atau tanda hubung (-).',
    }
  }
  if (BRAND_SLUG_EDGE_OR_DOUBLE_HYPHEN_RE.test(slug)) {
    return {
      ok: false,
      error: 'Nama link toko tidak boleh diawali/diakhiri tanda hubung atau memakai "--".',
    }
  }
  if (RESERVED_BRAND_SLUGS.has(slug)) {
    return {
      ok: false,
      error: `Nama link "${slug}" sudah dipakai. Coba pilih nama lain ya.`,
    }
  }
  return { ok: true, slug }
}

/**
 * Strict anti-XSS URL validator: only accepts `https://` URLs with non-empty hostname.
 * Explicitly rejects `http://`, `javascript:`, `data:`, `vbscript:`, and whitespace.
 */
export function toStrictHttpsUrl(raw?: string | null): string | null {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed || trimmed.length > MAX_WIDGET_URL_CHARS || /\s/.test(trimmed)) return null
  if (!/^https:\/\//i.test(trimmed)) return null
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'https:' || !parsed.hostname) return null
    return parsed.href
  } catch {
    return null
  }
}

export function normalizeUserStoreUrl(raw?: string | null): string | null {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed || /\s/.test(trimmed)) return null
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    return toStrictHttpsUrl(trimmed)
  }
  return toStrictHttpsUrl(`https://${trimmed}`)
}

export function parseInciCsvList(raw: string): string[] {
  const seen = new Set<string>()
  const result: string[] = []
  for (const part of raw.split(/[,\n;]+/)) {
    const cleaned = part.trim().replace(/\s+/g, ' ')
    if (!cleaned) continue
    const key = cleaned.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    result.push(cleaned)
  }
  return result
}

export interface ValidatedSkuInput {
  product_name: string
  bpom_nie: string | null
  category: string
  inci_list: string[]
  skin_types: string[]
  buy_url: string
  price_idr: number
  is_active: boolean
  sort_order: number
}

export function validateBrandWidgetSkuInput(input: {
  product_name: string
  bpom_nie?: string | null
  category: string
  inci_raw: string
  skin_types: string[]
  buy_url: string
  price_idr: number
  is_active: boolean
  sort_order: number
}): { ok: true; data: ValidatedSkuInput } | { ok: false; error: string } {
  const productName = input.product_name.trim()
  if (productName.length < 2 || productName.length > 120) {
    return { ok: false, error: 'Nama produk wajib 2–120 karakter.' }
  }

  const rawNie = (input.bpom_nie ?? '').trim()
  if (rawNie.length > 0 && (rawNie.length < 4 || rawNie.length > 40)) {
    return { ok: false, error: 'Nomor NIE BPOM wajib 4–40 karakter jika diisi.' }
  }

  const category = input.category.trim()
  if (category.length < 2 || category.length > 60) {
    return { ok: false, error: 'Kategori produk wajib 2–60 karakter.' }
  }

  const inciList = parseInciCsvList(input.inci_raw)
  if (inciList.length > MAX_SKU_INCI_ITEMS) {
    return {
      ok: false,
      error: `Maksimal ${MAX_SKU_INCI_ITEMS} bahan per produk (saat ini ${inciList.length}).`,
    }
  }

  const cleanSkinTypes = Array.from(
    new Set(input.skin_types.map((s) => s.trim().toLowerCase()).filter(Boolean))
  ).slice(0, MAX_SKU_SKIN_TYPES)

  const safeBuyUrl = normalizeUserStoreUrl(input.buy_url)
  if (!safeBuyUrl) {
    return {
      ok: false,
      error: 'Masukkan tautan toko yang valid ya.',
    }
  }

  if (!Number.isInteger(input.price_idr) || input.price_idr < 0) {
    return { ok: false, error: 'Masukkan harga dalam angka Rupiah yang valid ya.' }
  }

  return {
    ok: true,
    data: {
      product_name: productName,
      bpom_nie: rawNie.length > 0 ? rawNie : null,
      category,
      inci_list: inciList,
      skin_types: cleanSkinTypes,
      buy_url: safeBuyUrl,
      price_idr: input.price_idr,
      is_active: input.is_active,
      sort_order: Number.isInteger(input.sort_order) ? input.sort_order : 0,
    },
  }
}

export function buildPublicWidgetUrl(brandSlug: string, origin?: string): string {
  const safeOrigin =
    origin ?? (typeof window !== 'undefined' ? window.location.origin : 'https://skincluv.com')
  return `${safeOrigin.replace(/\/+$/, '')}/w/${encodeURIComponent(normalizeBrandSlug(brandSlug))}`
}
