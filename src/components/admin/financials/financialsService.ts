import { supabase } from '@/lib/supabase'
import { sanitizeAdminError } from '@/utils/adminPermissions'
import { isValidHttpUrl } from './financialCalculations'
import { fromWibDateTimeLocalInput } from './periodHelpers'
import {
  extractJoinedProvider,
  parseAdminFinancialSummary,
  parseBillingType,
} from './financialParsers'
import type {
  AdminFinancialSummary,
  AiProviderRecord,
  DepositFormState,
  PeriodRange,
  ProviderDepositRecord,
  VendorFormState,
} from './types'

export async function fetchFinancialSummary(range: PeriodRange): Promise<AdminFinancialSummary> {
  const { data, error } = await supabase.rpc('get_admin_financial_summary', {
    p_start: range.startIso,
    p_end: range.endIso,
    p_prev_start: range.prevStartIso,
    p_prev_end: range.prevEndIso,
  })
  if (error) throw error
  return parseAdminFinancialSummary(data)
}

export async function fetchAiProviders(): Promise<AiProviderRecord[]> {
  const { data, error } = await supabase
    .from('ai_providers')
    .select('id, name, billing_type, category, currency, is_active, website_url')
    .order('name', { ascending: true })
    .limit(100)

  if (error) throw error
  return (data ?? []).map((p) => ({
    id: p.id,
    name: p.name,
    billing_type: parseBillingType(p.billing_type),
    category: p.category,
    currency: p.currency,
    is_active: p.is_active,
    website_url: p.website_url,
  }))
}

export async function fetchProviderDepositsPage(
  limit: number,
  providerFilter: string
): Promise<{ deposits: ProviderDepositRecord[]; totalCount: number; hasMore: boolean }> {
  let query = supabase
    .from('provider_deposits')
    .select(
      `
      id,
      provider_id,
      amount_paid_idr,
      credited_amount_usd,
      credited_tokens,
      effective_rate_idr,
      invoice_number,
      payment_method,
      deposited_at,
      notes,
      created_at,
      ai_providers (
        name,
        billing_type,
        category
      )
    `,
      { count: 'exact' }
    )
    .order('deposited_at', { ascending: false })
    .range(0, Math.max(0, limit - 1))

  if (providerFilter !== 'all') {
    query = query.eq('provider_id', providerFilter)
  }

  const { data, count, error } = await query
  if (error) throw error

  const deposits: ProviderDepositRecord[] = (data ?? []).map((row) => ({
    id: row.id,
    provider_id: row.provider_id,
    amount_paid_idr: Number(row.amount_paid_idr) || 0,
    credited_amount_usd: Number(row.credited_amount_usd) || 0,
    credited_tokens: Number(row.credited_tokens) || 0,
    effective_rate_idr: row.effective_rate_idr !== null ? Number(row.effective_rate_idr) : null,
    invoice_number: row.invoice_number,
    payment_method: row.payment_method,
    deposited_at: row.deposited_at,
    notes: row.notes,
    created_at: row.created_at,
    providerMeta: extractJoinedProvider(row.ai_providers),
  }))

  const totalCount = count ?? deposits.length
  return {
    deposits,
    totalCount,
    hasMore: totalCount > deposits.length,
  }
}

export async function saveProviderDeposit(
  editingId: string | null,
  form: DepositFormState,
  providers: AiProviderRecord[]
): Promise<{ ok: boolean; errorMessage?: string }> {
  const idr = Number.parseFloat(form.amount_paid_idr)
  const usd = Number.parseFloat(form.credited_amount_usd) || 0
  const tokens = Number.parseInt(form.credited_tokens, 10) || 0
  const provider = providers.find((p) => p.id === form.provider_id)

  if (!form.provider_id || !provider) {
    return { ok: false, errorMessage: 'Pilih provider / vendor yang valid terlebih dahulu.' }
  }
  if (!Number.isFinite(idr) || idr <= 0) {
    return { ok: false, errorMessage: 'Nominal pembayaran IDR wajib lebih besar dari 0.' }
  }
  if (usd < 0 || tokens < 0) {
    return { ok: false, errorMessage: 'Saldo USD maupun kuota token tidak boleh negatif.' }
  }
  if (provider.billing_type === 'prepaid_usd' && usd <= 0) {
    return { ok: false, errorMessage: `${provider.name} memakai Prepaid USD; isi Saldo Masuk (USD) > 0.` }
  }
  if (provider.billing_type === 'prepaid_tokens' && tokens <= 0) {
    return { ok: false, errorMessage: `${provider.name} memakai Token Pack; isi Kuota Token > 0.` }
  }
  if (usd <= 0 && tokens <= 0) {
    return { ok: false, errorMessage: 'Isi minimal Saldo USD atau Kuota Token lebih dari 0.' }
  }

  const depositedAtIso = fromWibDateTimeLocalInput(form.deposited_at)
  if (!depositedAtIso) {
    return { ok: false, errorMessage: 'Format tanggal dan waktu deposit (WIB) tidak valid.' }
  }

  const payload = {
    provider_id: form.provider_id,
    amount_paid_idr: idr,
    credited_amount_usd: usd,
    credited_tokens: tokens,
    invoice_number: form.invoice_number.trim() || null,
    payment_method: form.payment_method.trim() || null,
    notes: form.notes.trim() || null,
    deposited_at: depositedAtIso,
  }

  try {
    const query = editingId
      ? supabase.from('provider_deposits').update(payload).eq('id', editingId)
      : supabase.from('provider_deposits').insert(payload)

    const { error } = await query
    if (error) {
      if (error.code === '23505' && error.message.includes('invoice_number')) {
        return {
          ok: false,
          errorMessage: `Nomor invoice "${form.invoice_number.trim()}" sudah tercatat sebelumnya.`,
        }
      }
      throw error
    }
    return { ok: true }
  } catch (err) {
    console.error('[financialsService] saveProviderDeposit error:', err)
    return {
      ok: false,
      errorMessage: sanitizeAdminError(err, 'Gagal menyimpan catatan deposit ke server.'),
    }
  }
}

export async function deleteProviderDeposit(
  depositId: string
): Promise<{ ok: boolean; errorMessage?: string }> {
  try {
    const { error } = await supabase.from('provider_deposits').delete().eq('id', depositId)
    if (error) throw error
    return { ok: true }
  } catch (err) {
    console.error('[financialsService] deleteProviderDeposit error:', err)
    return {
      ok: false,
      errorMessage: sanitizeAdminError(err, 'Gagal menghapus catatan deposit.'),
    }
  }
}

export async function registerAiVendor(
  form: VendorFormState
): Promise<{ ok: boolean; errorMessage?: string }> {
  const slug = form.id.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '')
  if (!/^[a-z0-9][a-z0-9_-]{0,40}$/.test(slug)) {
    return {
      ok: false,
      errorMessage: 'Slug vendor wajib diawali huruf/angka (hanya a-z, 0-9, -, _).',
    }
  }
  const cleanName = form.name.trim()
  if (cleanName.length < 2) {
    return { ok: false, errorMessage: 'Nama vendor minimal 2 karakter wajib diisi.' }
  }
  if (!isValidHttpUrl(form.website_url)) {
    return { ok: false, errorMessage: 'URL konsol harus diawali https:// atau http:// yang valid.' }
  }

  try {
    const { error } = await supabase.from('ai_providers').insert({
      id: slug,
      name: cleanName,
      category: form.category,
      billing_type: form.billing_type,
      currency: 'USD',
      website_url: form.website_url.trim() || null,
      is_active: true,
    })
    if (error) {
      if (error.code === '23505') {
        return { ok: false, errorMessage: `Vendor dengan identifier "${slug}" sudah terdaftar.` }
      }
      throw error
    }
    return { ok: true }
  } catch (err) {
    console.error('[financialsService] registerAiVendor error:', err)
    return {
      ok: false,
      errorMessage: sanitizeAdminError(err, 'Gagal mendaftarkan vendor baru.'),
    }
  }
}
