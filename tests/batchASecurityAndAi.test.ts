import { beforeEach, describe, expect, it, vi } from 'vitest'

const storageState = vi.hoisted(() => ({
  files: [] as string[],
  listError: null as Error | null,
  removeError: null as Error | null,
  removeCalls: [] as string[][],
  rpcCalls: [] as Array<{ fn: string; args: unknown }>,
}))

vi.mock('@/lib/supabase', () => ({
  supabase: {
    storage: {
      from: () => ({
        list: async (_userId: string, opts?: { limit?: number; offset?: number }) => {
          if (storageState.listError) return { data: null, error: storageState.listError }
          const limit = opts?.limit ?? 100
          const offset = opts?.offset ?? 0
          return {
            data: storageState.files.slice(offset, offset + limit).map((name) => ({ name })),
            error: null,
          }
        },
        remove: async (paths: string[]) => {
          storageState.removeCalls.push(paths)
          if (storageState.removeError) return { data: null, error: storageState.removeError }
          const removeSet = new Set(paths.map((p) => p.split('/').pop() ?? ''))
          storageState.files = storageState.files.filter((name) => !removeSet.has(name))
          return { data: paths.map((name) => ({ name })), error: null }
        },
      }),
    },
    rpc: async (fn: string, args: unknown) => {
      storageState.rpcCalls.push({ fn, args })
      return { data: { success: true }, error: null }
    },
    auth: {
      signOut: async () => ({ error: null }),
    },
  },
}))

vi.mock('@/lib/chatAttachmentCache', () => ({
  clearAllChatAttachmentCaches: vi.fn(),
  invalidateFaceScanCache: vi.fn(),
}))

vi.mock('@/store/authStore', () => ({
  clearClientSessionArtifacts: vi.fn(async () => {}),
}))

import { toGeminiPart } from '../supabase/functions/_shared/geminiGrounding'
import {
  buildGeminiThinkingConfig,
  estimateCostUsd,
  getGeminiFallbackChain,
} from '../supabase/functions/_shared/aiPricing'
import { ControlTagStreamFilter } from '../supabase/functions/invoke-ai/attachments'
import { extractBotReplyPayload } from '@/pages/app/chatbotTypes'
import { cleanupUserFaceStorage, permanentlyDeleteAccount } from '@/lib/privacyActions'

describe('Batch A Adversarial Security, AI Provider & Privacy Guards', () => {
  beforeEach(() => {
    storageState.files = []
    storageState.listError = null
    storageState.removeError = null
    storageState.removeCalls = []
    storageState.rpcCalls = []
  })

  it('menghapus key type non-Protobuf pada payload multimodal Gemini REST (CRIT-01)', () => {
    expect(toGeminiPart({ type: 'text', text: 'halo' })).toEqual({ text: 'halo' })
    expect(
      toGeminiPart({
        type: 'inlineData',
        inlineData: { mimeType: 'image/jpeg', data: 'abc123' },
      })
    ).toEqual({ inlineData: { mimeType: 'image/jpeg', data: 'abc123' } })
    expect(toGeminiPart({ type: 'fileData', fileData: { fileUri: 'https://x' } })).toEqual({
      fileData: { fileUri: 'https://x' },
    })
  })

  it('memvalidasi thinking_level, clamping Gemini 4/3.x, skip Gemini 2.0, negatif budget & blended cost fallback (CODE-H01)', () => {
    expect(buildGeminiThinkingConfig('gemini-3.5-flash-lite', undefined, 'high')).toEqual({
      thinkingLevel: 'high',
    })
    expect(buildGeminiThinkingConfig('gemini-4-hydrogen', undefined, 'minimal')).toEqual({
      thinkingLevel: 'low',
    })
    expect(buildGeminiThinkingConfig('gemini-3.5-flash-lite', undefined, 'xhigh')).toEqual({
      thinkingLevel: 'high',
    })
    expect(buildGeminiThinkingConfig('gemini-2.0-flash', 0)).toBeUndefined()
    expect(buildGeminiThinkingConfig('gemini-2.0-flash', undefined, 'high')).toBeUndefined()
    expect(buildGeminiThinkingConfig('gemini-4-hydrogen', -1)).toBeUndefined()

    const lightweightChain = getGeminiFallbackChain('gemini-3.1-flash-lite', {
      thinking_budget: 0,
      max_tokens: 250,
    })
    expect(lightweightChain).not.toContain('gemini-4-hydrogen')

    const blendedFallbackCost = estimateCostUsd('gemini-3.5-flash-lite', 0, 0, 1000)
    expect(blendedFallbackCost).toBeCloseTo(0.0014, 6)
  })

  it('menahan blok [ARTIFACT] > 4500 karakter agar JSON mentah & tag penutup tidak pernah bocor ke chat (CODE-H04)', () => {
    const filter = new ControlTagStreamFilter()
    const full = `Sebelum [ARTIFACT:ROUTINE_PLAN]${'x'.repeat(6000)}[/ARTIFACT] Sesudah`
    let visible = ''
    for (let i = 0; i < full.length; i += 7) {
      visible += filter.push(full.slice(i, i + 7))
    }
    visible += filter.flush()

    expect(visible).toBe('Sebelum  Sesudah')
    expect(visible).not.toContain('xxx')
    expect(visible).not.toContain('[/ARTIFACT]')
  })

  it('mempertahankan actions tervalidasi dari respons server meski tag sudah dihapus dari teks (CODE-H03)', () => {
    const multi = extractBotReplyPayload({
      content: 'Halo, coba cek kulitmu.',
      actions: ['FACE_SCAN', 'INVALID_TAG', 'FACE_SCAN'],
      action: 'INGREDIENT_SCAN',
    })
    expect(multi.metadata.actions).toEqual(['FACE_SCAN'])

    const singleFallback = extractBotReplyPayload({
      content: 'Halo, coba scan produk.',
      action: 'INGREDIENT_SCAN',
    })
    expect(singleFallback.metadata.actions).toEqual(['INGREDIENT_SCAN'])
  })

  it('menghapus seluruh halaman file biometrik (115 file) & memblokir delete_user_account bila storage remove gagal (PRIV-H01)', async () => {
    storageState.files = Array.from({ length: 115 }, (_, idx) => `photo-${idx + 1}.jpg`)
    const resOk = await cleanupUserFaceStorage('user-1')
    expect(resOk.ok).toBe(true)
    expect(storageState.files).toEqual([])
    expect(storageState.removeCalls.map((c) => c.length)).toEqual([100, 15])

    storageState.files = ['photo-1.jpg']
    storageState.removeCalls = []
    storageState.removeError = new Error('Storage unavailable')
    const delRes = await permanentlyDeleteAccount('user-1')
    expect(delRes.ok).toBe(false)
    expect(storageState.rpcCalls).toEqual([])
  })
})
