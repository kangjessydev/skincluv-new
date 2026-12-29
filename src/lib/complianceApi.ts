// src/lib/complianceApi.ts
// Typed client for Edge Function `check-script-compliance` (1:1 contract parity with SQL RPC).

import { supabase } from '@/lib/supabase'
import type { ComplianceCategory, ComplianceSeverity } from '@/utils/complianceDisclaimer'

export interface ComplianceFindingDto {
  rule_id: string
  matched_snippet: string
  category: ComplianceCategory
  severity: ComplianceSeverity
  regulation_ref: string
  reason_id: string
  safe_alternative_id: string
}

export interface ComplianceSummaryDto {
  high_count: number
  medium_count: number
  total_findings: number
}

export interface ComplianceQuotaDto {
  allowed: boolean
  current_count: number
  remaining: number
  limit_value: number
  period: 'daily' | 'monthly'
}

export interface ScriptComplianceResponse {
  success: true
  mode: 'check_script'
  findings: ComplianceFindingDto[]
  summary: ComplianceSummaryDto
  quota: ComplianceQuotaDto
  disclaimer: string
}

export interface InciCachedProductDto {
  id: string
  product_name: string
  brand: string | null
  category: string | null
  overall_safety_score: number | null
  ingredients_list: string[]
}

export interface InciConflictDto {
  pair: string
  severity: string
  risk_title: string
  risk_description: string
  clinical_action: string
  bpom_warning: string | null
}

export interface InciRestrictedDto {
  canonical_name: string
  is_banned_substance: boolean
  is_drug_only: boolean
  description: string | null
}

export interface InciComplianceResponse {
  success: true
  mode: 'check_inci'
  cache_hit: boolean
  cached_product: InciCachedProductDto | null
  matched_products: InciCachedProductDto[]
  parsed_ingredients: string[]
  conflicts: InciConflictDto[]
  restricted_substances: InciRestrictedDto[]
  regulatory_findings: ComplianceFindingDto[]
  regulatory_summary: ComplianceSummaryDto
  requires_ocr_fallback: boolean
  quota: ComplianceQuotaDto
  disclaimer: string
}

export interface SafeRewriteResponse {
  success: true
  mode: 'rewrite_safe'
  rewritten_text: string
  model_used: string
  remaining_findings: ComplianceFindingDto[]
  remaining_summary: ComplianceSummaryDto
  quota: ComplianceQuotaDto
  disclaimer: string
}

export interface ComplianceApiError {
  success: false
  error: string
  code?: string
  status: number
  quota?: ComplianceQuotaDto
}

type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ComplianceApiError }

function getComplianceEndpoint(): string {
  const baseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.replace(/\/+$/, '') ?? ''
  return `${baseUrl}/functions/v1/check-script-compliance`
}

async function postCompliance<T>(
  body: Record<string, unknown>,
  options?: { useUserJwt?: boolean; optionalUserJwt?: boolean }
): Promise<ApiResult<T>> {
  const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ?? ''
  let bearer = anonKey

  if (options?.useUserJwt || options?.optionalUserJwt) {
    const { data } = await supabase.auth.getSession()
    const token = data.session?.access_token
    if (options.useUserJwt && !token) {
      return {
        ok: false,
        error: {
          success: false,
          status: 401,
          code: 'AUTH_REQUIRED',
          error: 'Masuk dulu pakai kode email ya untuk memakai fitur Tulis Ulang Aman (AI).',
        },
      }
    }
    if (token) bearer = token
  }

  try {
    const res = await fetch(getComplianceEndpoint(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: anonKey,
        ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}),
      },
      body: JSON.stringify(body),
    })

    const json = (await res.json().catch(() => null)) as Record<string, unknown> | null
    if (!res.ok || !json || json.success !== true) {
      return {
        ok: false,
        error: {
          success: false,
          status: res.status,
          code: typeof json?.code === 'string' ? json.code : undefined,
          error:
            typeof json?.error === 'string'
              ? json.error
              : 'Layanan pengecekan sedang sibuk sebentar. Coba klik sekali lagi ya.',
          quota: json?.quota as ComplianceQuotaDto | undefined,
        },
      }
    }

    return { ok: true, data: json as unknown as T }
  } catch {
    return {
      ok: false,
      error: {
        success: false,
        status: 0,
        error: 'Koneksi sedang terganggu. Periksa jaringan internetmu lalu coba lagi ya.',
      },
    }
  }
}

export function checkScriptCompliance(params: {
  text: string
  captchaToken: string | null
}): Promise<ApiResult<ScriptComplianceResponse>> {
  return postCompliance<ScriptComplianceResponse>(
    {
      mode: 'check_script',
      text: params.text,
      ...(params.captchaToken ? { captcha_token: params.captchaToken } : {}),
    },
    { optionalUserJwt: true }
  )
}

export function checkInciCompliance(params: {
  inciText: string
  productQuery: string
  captchaToken: string | null
}): Promise<ApiResult<InciComplianceResponse>> {
  return postCompliance<InciComplianceResponse>(
    {
      mode: 'check_inci',
      inci_text: params.inciText,
      product_query: params.productQuery,
      ...(params.captchaToken ? { captcha_token: params.captchaToken } : {}),
    },
    { optionalUserJwt: true }
  )
}

export function requestSafeScriptRewrite(params: {
  text: string
}): Promise<ApiResult<SafeRewriteResponse>> {
  return postCompliance<SafeRewriteResponse>(
    { mode: 'rewrite_safe', text: params.text },
    { useUserJwt: true }
  )
}
