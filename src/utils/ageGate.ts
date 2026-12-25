// src/utils/ageGate.ts
// Helpers for Age Gate 18+ consent persistence across Email, OAuth, and existing sessions (Invariant 24).

import type { SupabaseClient } from '@supabase/supabase-js'

export const AGE_GATE_STORAGE_KEY = 'skincluv_age_verified_18_pending'

export function markPendingAgeGateConsent(): void {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(AGE_GATE_STORAGE_KEY, '1')
    }
  } catch {
    // Ignore storage restriction in strict WebView contexts
  }
}

export function hasPendingAgeGateConsent(): boolean {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      return window.sessionStorage.getItem(AGE_GATE_STORAGE_KEY) === '1'
    }
  } catch {
    return false
  }
  return false
}

export function clearPendingAgeGateConsent(): void {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.removeItem(AGE_GATE_STORAGE_KEY)
    }
  } catch {
    // Ignore storage restriction
  }
}

/**
 * Calls server-timestamped RPC `confirm_age_verification_18_plus()` so
 * `profiles.age_verified_at` is recorded using Postgres `now()` (audit-valid).
 */
export async function recordServerAgeVerification(
  client: Pick<SupabaseClient, 'rpc'>
): Promise<{ verifiedAt: string | null; error: string | null }> {
  try {
    const { data, error } = await client.rpc('confirm_age_verification_18_plus')
    if (error) {
      return { verifiedAt: null, error: error.message }
    }
    clearPendingAgeGateConsent()
    return { verifiedAt: typeof data === 'string' ? data : new Date().toISOString(), error: null }
  } catch (err: unknown) {
    return {
      verifiedAt: null,
      error: err instanceof Error ? err.message : 'Gagal menyimpan verifikasi usia.',
    }
  }
}
