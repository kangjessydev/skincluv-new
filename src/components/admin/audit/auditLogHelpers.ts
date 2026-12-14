import type { AdminAuditLog, Json } from '@/types/database'

export interface AuditSelectOption {
  value: string
  label: string
}

export const AUDIT_ACTION_OPTIONS: AuditSelectOption[] = [
  { value: 'ALL', label: 'Semua Aksi' },
  { value: 'ASSIGN_ROLE', label: 'ASSIGN ROLE' },
  { value: 'REVOKE_ROLE', label: 'REVOKE ROLE' },
  { value: 'ADJUST_CREDITS', label: 'ADJUST CREDITS' },
  { value: 'MANUAL_SETTLE_INVOICE', label: 'MANUAL SETTLE INVOICE' },
  { value: 'MANUAL_CREATE_AND_SETTLE_PASS', label: 'MANUAL CREATE & SETTLE PASS' },
  { value: 'SET_VAULT_SECRET', label: 'SET VAULT SECRET' },
  { value: 'PREFIX:INSERT_', label: 'Semua Mutasi Tambah (INSERT_*)' },
  { value: 'PREFIX:UPDATE_', label: 'Semua Mutasi Ubah (UPDATE_*)' },
  { value: 'PREFIX:DELETE_', label: 'Semua Mutasi Hapus (DELETE_*)' },
]

export const AUDIT_TARGET_OPTIONS: AuditSelectOption[] = [
  { value: 'ALL', label: 'Semua Target' },
  { value: 'user_roles', label: 'user_roles' },
  { value: 'coin_balances', label: 'coin_balances' },
  { value: 'tripay_invoices', label: 'tripay_invoices' },
  { value: 'vault_secret', label: 'vault_secret' },
  { value: 'subscription_tiers', label: 'subscription_tiers' },
  { value: 'quota_configs', label: 'quota_configs' },
  { value: 'ai_features', label: 'ai_features' },
  { value: 'ai_providers', label: 'ai_providers' },
  { value: 'provider_deposits', label: 'provider_deposits' },
  { value: 'model_configs', label: 'model_configs' },
  { value: 'prompt_versions', label: 'prompt_versions' },
  { value: 'skincluv_handbook', label: 'skincluv_handbook' },
  { value: 'skincare_ingredients', label: 'skincare_ingredients' },
  { value: 'skincare_product_formulas', label: 'skincare_product_formulas' },
  { value: 'ingredient_interactions', label: 'ingredient_interactions' },
  { value: 'clinical_condition_rules', label: 'clinical_condition_rules' },
  { value: 'products', label: 'products' },
  { value: 'missions', label: 'missions' },
]

export const AUDIT_ROLE_OPTIONS: AuditSelectOption[] = [
  { value: 'ALL', label: 'Semua Peran Aktor' },
  { value: 'super_admin', label: 'Super Admin' },
  { value: 'admin', label: 'Administrator' },
  { value: 'tech_lead', label: 'Tech Lead' },
  { value: 'business_lead', label: 'Business Lead' },
  { value: 'support_agent', label: 'Customer Support' },
  { value: 'clinical_reviewer', label: 'Formula Reviewer' },
]

const AUDIT_WIB_FMT = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
})

function isJsonRecord(value: unknown): value is Record<string, Json | undefined> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readStringField(obj: Record<string, Json | undefined>, key: string): string | null {
  const val = obj[key]
  return typeof val === 'string' && val.trim() ? val : null
}

function readNumberField(obj: Record<string, Json | undefined>, key: string): number | null {
  const val = obj[key]
  return typeof val === 'number' && Number.isFinite(val) ? val : null
}

export function formatWibAuditTimestamp(iso: string): string {
  const parsed = new Date(iso)
  if (!Number.isFinite(parsed.getTime())) return iso
  return `${AUDIT_WIB_FMT.format(parsed)} WIB`
}

export function getAuditRoleMeta(role: string | null): { label: string; badgeClass: string } {
  const normalized = role || 'staff'
  switch (normalized) {
    case 'super_admin':
      return { label: 'Super Admin', badgeClass: 'is-purple' }
    case 'admin':
      return { label: 'Administrator', badgeClass: 'is-purple' }
    case 'tech_lead':
      return { label: 'Tech Lead', badgeClass: 'is-teal' }
    case 'business_lead':
      return { label: 'Business Lead', badgeClass: 'is-gold' }
    case 'support_agent':
      return { label: 'Customer Support', badgeClass: 'is-blue' }
    case 'clinical_reviewer':
      return { label: 'Formula Reviewer', badgeClass: 'is-teal' }
    default:
      return { label: normalized.replace(/_/g, ' '), badgeClass: 'is-neutral' }
  }
}

export function getAuditActionMeta(action: string): {
  label: string
  badgeClass: string
  tone: 'add' | 'remove' | 'credits' | 'vault' | 'settlement' | 'config'
} {
  if (action === 'ASSIGN_ROLE') {
    return { label: 'ASSIGN ROLE', badgeClass: 'is-success', tone: 'add' }
  }
  if (action === 'REVOKE_ROLE' || action.startsWith('DELETE_')) {
    return { label: action.replace(/_/g, ' '), badgeClass: 'is-danger', tone: 'remove' }
  }
  if (action === 'ADJUST_CREDITS') {
    return { label: 'ADJUST CREDITS', badgeClass: 'is-warning', tone: 'credits' }
  }
  if (action === 'SET_VAULT_SECRET') {
    return { label: 'SET VAULT SECRET', badgeClass: 'is-purple', tone: 'vault' }
  }
  if (action === 'MANUAL_SETTLE_INVOICE' || action === 'MANUAL_CREATE_AND_SETTLE_PASS') {
    return { label: action.replace(/_/g, ' '), badgeClass: 'is-teal', tone: 'settlement' }
  }
  if (action.startsWith('INSERT_')) {
    return { label: action.replace(/_/g, ' '), badgeClass: 'is-success', tone: 'add' }
  }
  if (action.startsWith('UPDATE_')) {
    return { label: action.replace(/_/g, ' '), badgeClass: 'is-blue', tone: 'config' }
  }
  return { label: action.replace(/_/g, ' '), badgeClass: 'is-neutral', tone: 'config' }
}

export function summarizeAuditDetails(details: Json): string {
  if (!isJsonRecord(details)) {
    return typeof details === 'string' ? details : JSON.stringify(details ?? {})
  }

  const newRole = readStringField(details, 'new_role')
  if (newRole) {
    const prevRole = readStringField(details, 'previous_role') ?? 'none'
    return `Peran baru: ${newRole} (sebelumnya: ${prevRole})`
  }

  const effectiveAmount =
    readNumberField(details, 'effective_amount') ?? readNumberField(details, 'amount')
  if (effectiveAmount !== null) {
    const sign = effectiveAmount > 0 ? `+${effectiveAmount}` : String(effectiveAmount)
    const reason = readStringField(details, 'reason') ?? 'Penyesuaian admin'
    return `Penyesuaian ${sign} AI Credits (${reason})`
  }

  const secretId = readStringField(details, 'secret_id')
  if (secretId) {
    const src = readStringField(details, 'source') ?? 'Vault'
    return `Pembaruan kunci Vault (${src}) • ID: ${secretId.slice(0, 12)}`
  }

  const amountIdr = readNumberField(details, 'amount_idr')
  const planOrTier = readStringField(details, 'tier_slug') ?? readStringField(details, 'plan')
  if (amountIdr !== null || planOrTier) {
    const notes = readStringField(details, 'notes')
    const base = `${planOrTier ? `${planOrTier} • ` : ''}Rp ${(amountIdr ?? 0).toLocaleString('id-ID')}`
    return notes ? `${base} (${notes})` : base
  }

  const op = readStringField(details, 'op')
  const changes = details.changes
  if (op === 'UPDATE' && isJsonRecord(changes)) {
    const keys = Object.keys(changes)
    return keys.length > 0 ? `Ubah kolom: ${keys.join(', ')}` : 'Pembaruan baris tanpa selisih'
  }

  const summary = details.summary
  if ((op === 'INSERT' || op === 'DELETE') && isJsonRecord(summary)) {
    const entries = Object.entries(summary)
      .slice(0, 4)
      .map(([k, v]) => `${k}=${String(v)}`)
    return entries.length > 0 ? `${op}: ${entries.join(' • ')}` : op
  }

  return JSON.stringify(details)
}

export function computeAuditStats(logs: AdminAuditLog[]) {
  const roleChanges = logs.filter(
    (l) => l.action === 'ASSIGN_ROLE' || l.action === 'REVOKE_ROLE'
  ).length
  const financialAndCreditOps = logs.filter(
    (l) =>
      l.action === 'ADJUST_CREDITS' ||
      l.action === 'MANUAL_SETTLE_INVOICE' ||
      l.action === 'MANUAL_CREATE_AND_SETTLE_PASS'
  ).length
  const uniqueActors = new Set(logs.map((l) => l.actor_email).filter(Boolean)).size

  return {
    totalLoaded: logs.length,
    roleChanges,
    financialAndCreditOps,
    uniqueActors,
  }
}
