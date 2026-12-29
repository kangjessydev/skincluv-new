// src/components/admin/operations/systemVaultService.ts
// Supabase Vault API key management & connection tester for Skincluv Sintesis runtime.

import { supabase } from '@/lib/supabase'
import { sanitizeAdminError } from '@/utils/adminPermissions'
import {
  GEMINI_VAULT_SECRET_NAME,
  SINTESIS_RUNTIME_MODEL,
} from './aiCostHelpers'

export {
  GEMINI_VAULT_SECRET_NAME,
  SINTESIS_DAILY_CAPS_LABEL,
  SINTESIS_RUNTIME_MODEL,
} from './aiCostHelpers'

export interface VaultConnectionTestResult {
  latencyMs: number
  modelName: string
  output: string
}

export interface VaultSecretMetadata {
  name: string
  description: string
  createdAt: string | null
  updatedAt: string | null
}

async function parseEdgeError(error: unknown, fallback: string): Promise<string> {
  if (typeof error === 'object' && error !== null && 'context' in error) {
    const ctx = (error as { context?: unknown }).context
    if (ctx instanceof Response) {
      try {
        const body = (await ctx.clone().json()) as { error?: unknown }
        if (typeof body.error === 'string' && body.error.trim()) {
          return sanitizeAdminError(new Error(body.error), body.error)
        }
      } catch {
        // Fallback below
      }
    }
  }
  return sanitizeAdminError(error, fallback)
}

export async function saveGeminiVaultKey(secretValue: string): Promise<void> {
  const trimmed = secretValue.trim()
  if (trimmed.length < 8 || trimmed.length > 512) {
    throw new Error('Panjang nilai API key Gemini harus antara 8 hingga 512 karakter.')
  }

  const { data, error } = await supabase.functions.invoke('admin-set-api-key', {
    body: {
      secret_name: GEMINI_VAULT_SECRET_NAME,
      secret_value: trimmed,
    },
  })

  if (error) {
    throw new Error(await parseEdgeError(error, 'Gagal menyimpan Kunci API ke Supabase Vault.'))
  }

  if (!data || typeof data !== 'object' || (data as { success?: unknown }).success !== true) {
    const msg =
      data && typeof data === 'object' && 'error' in data
        ? String((data as { error?: unknown }).error ?? '')
        : ''
    throw new Error(msg || 'Respons penyimpanan Vault tidak valid.')
  }
}

export async function testGeminiVaultConnection(
  candidateKey = ''
): Promise<VaultConnectionTestResult> {
  const { data, error } = await supabase.functions.invoke('admin-set-api-key', {
    body: {
      action: 'test_connection',
      provider: 'google',
      model_name: SINTESIS_RUNTIME_MODEL,
      secret_name: GEMINI_VAULT_SECRET_NAME,
      secret_value: candidateKey.trim(),
    },
  })

  if (error) {
    throw new Error(
      await parseEdgeError(error, 'Gagal menguji koneksi Google Gemini dari Vault.')
    )
  }

  if (!data || typeof data !== 'object' || (data as { success?: unknown }).success !== true) {
    const msg =
      data && typeof data === 'object' && 'error' in data
        ? String((data as { error?: unknown }).error ?? '')
        : ''
    throw new Error(msg || 'Tes koneksi Google Gemini gagal.')
  }

  const record = data as Record<string, unknown>
  return {
    latencyMs: typeof record.latency_ms === 'number' ? record.latency_ms : 0,
    modelName:
      typeof record.model_name === 'string' && record.model_name
        ? record.model_name
        : SINTESIS_RUNTIME_MODEL,
    output: typeof record.output === 'string' ? record.output : 'Aktif',
  }
}

export async function listVaultSecretsMetadata(): Promise<VaultSecretMetadata[]> {
  const { data, error } = await supabase.functions.invoke('admin-set-api-key', {
    body: { action: 'list_secrets' },
  })

  if (error) {
    throw new Error(
      await parseEdgeError(error, 'Gagal memuat daftar metadata kunci di Supabase Vault.')
    )
  }

  if (!data || typeof data !== 'object' || (data as { success?: unknown }).success !== true) {
    throw new Error('Respons daftar metadata Vault tidak valid.')
  }

  const rawSecrets = (data as { secrets?: unknown }).secrets
  if (!Array.isArray(rawSecrets)) return []

  return rawSecrets
    .filter(
      (item): item is Record<string, unknown> =>
        Boolean(item && typeof item === 'object' && typeof (item as Record<string, unknown>).name === 'string')
    )
    .map((item) => ({
      name: String(item.name),
      description: typeof item.description === 'string' ? item.description : '',
      createdAt: typeof item.created_at === 'string' ? item.created_at : null,
      updatedAt: typeof item.updated_at === 'string' ? item.updated_at : null,
    }))
}
