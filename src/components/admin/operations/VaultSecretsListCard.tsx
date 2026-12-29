import { RefreshCw, ShieldCheck } from 'lucide-react'
import { Alert, Badge, Button, Card, Skeleton } from '@/components/ui'
import { GEMINI_VAULT_SECRET_NAME, type VaultSecretMetadata } from './systemVaultService'

interface VaultSecretsListCardProps {
  secrets: VaultSecretMetadata[]
  isLoading: boolean
  errorMessage: string | null
  onRefresh: () => void
}

function formatWibTimestamp(iso: string | null): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  const formatted = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
  return `${formatted} WIB`
}

export function VaultSecretsListCard({
  secrets,
  isLoading,
  errorMessage,
  onRefresh,
}: VaultSecretsListCardProps) {
  return (
    <Card size="sm" aria-label="Daftar Kunci Tersimpan di Vault">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-brand-line/70 bg-brand-soft text-brand-foreground"
          >
            <ShieldCheck className="h-[18px] w-[18px]" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-foreground">Daftar Kunci Tersimpan di Vault</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Menampilkan metadata saja (nama &amp; waktu perbaruan). Nilai kunci tetap terenkripsi
              dan tidak pernah dikirim ke browser.
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          loading={isLoading}
          disabled={isLoading}
          onClick={onRefresh}
          iconLeft={!isLoading ? <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> : undefined}
        >
          Segarkan Daftar
        </Button>
      </div>

      {errorMessage && (
        <div className="mt-3">
          <Alert variant="danger" compact>
            {errorMessage}
          </Alert>
        </div>
      )}

      <div className="mt-4">
        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-12 w-full rounded-xl" />
          </div>
        ) : secrets.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-muted/30 px-4 py-5 text-center text-xs text-muted-foreground">
            Belum ada kunci API tersimpan di Supabase Vault.
          </div>
        ) : (
          <ul className="divide-y divide-border/70 rounded-xl border border-border/80 bg-card">
            {secrets.map((item) => {
              const isPrimary = item.name === GEMINI_VAULT_SECRET_NAME
              return (
                <li
                  key={item.name}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <code className="font-mono font-semibold text-foreground">{item.name}</code>
                      <Badge size="sm" variant={isPrimary ? 'teal' : 'neutral'}>
                        {isPrimary ? 'Aktif Dipakai' : 'Tersimpan'}
                      </Badge>
                    </div>
                    <p className="text-muted-foreground">
                      {item.description.trim() || 'Terenkripsi di Supabase Vault'}
                    </p>
                  </div>
                  <div className="text-right text-[11px] text-muted-foreground tabular-nums">
                    <div className="font-medium text-foreground">Terakhir diperbarui</div>
                    <div>{formatWibTimestamp(item.updatedAt ?? item.createdAt)}</div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </Card>
  )
}
