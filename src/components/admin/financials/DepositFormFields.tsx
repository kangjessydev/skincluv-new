import { useId, type Dispatch, type SetStateAction } from 'react'
import { Button, Field, Input, Select } from '@/components/ui'
import { formatIdrCurrency } from '@/utils/ledgerFormatters'
import {
  BILLING_TYPE_LABEL_MAP,
  FALLBACK_USD_TO_IDR,
  PAYMENT_METHOD_OPTIONS,
  type AiProviderRecord,
  type DepositFormState,
} from './types'

interface DepositFormFieldsProps {
  form: DepositFormState
  setForm: Dispatch<SetStateAction<DepositFormState>>
  providers: AiProviderRecord[]
  selectedProvider: AiProviderRecord | null
  wacRate: number
  liveRate: number | null
}

const QUICK_NOMINALS = [100_000, 250_000, 500_000, 1_000_000, 2_000_000] as const

export function DepositFormFields({
  form,
  setForm,
  providers,
  selectedProvider,
  wacRate,
  liveRate,
}: DepositFormFieldsProps) {
  const providerId = useId()
  const amountId = useId()
  const usdId = useId()
  const tokensId = useId()
  const invoiceId = useId()
  const methodId = useId()
  const dateId = useId()
  const notesId = useId()

  const safeWac = wacRate > 0 ? wacRate : FALLBACK_USD_TO_IDR
  const isUsdProvider = selectedProvider?.billing_type === 'prepaid_usd'
  const isTokenProvider = selectedProvider?.billing_type === 'prepaid_tokens'

  const handleAmountChange = (val: string) => {
    const idr = Number.parseFloat(val) || 0
    const currUsd = Number.parseFloat(form.credited_amount_usd) || 0
    setForm((prev) => ({
      ...prev,
      amount_paid_idr: val,
      credited_amount_usd:
        isUsdProvider && (currUsd === 0 || prev.amount_paid_idr === '')
          ? idr > 0
            ? (idr / safeWac).toFixed(2)
            : ''
          : prev.credited_amount_usd,
    }))
  }

  return (
    <>
      <Field id={providerId} label="Provider / Vendor" required>
        <Select
          id={providerId}
          value={form.provider_id}
          onChange={(e) => setForm((prev) => ({ ...prev, provider_id: e.target.value }))}
          required
        >
          {providers.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} [{p.category.toUpperCase()}] ({BILLING_TYPE_LABEL_MAP[p.billing_type]})
            </option>
          ))}
        </Select>
      </Field>

      <Field id={amountId} label="Nominal Pembayaran Riil (IDR)" required>
        <Input
          id={amountId}
          type="number"
          placeholder="Contoh: 500000"
          value={form.amount_paid_idr}
          onChange={(e) => handleAmountChange(e.target.value)}
          min={1}
          step="any"
          required
          className="tabular-nums"
        />
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {QUICK_NOMINALS.map((nom) => (
            <Button
              key={nom}
              variant="outline"
              size="sm"
              onClick={() => handleAmountChange(String(nom))}
              className="h-7 px-2.5 text-[11px] tabular-nums"
            >
              +{nom >= 1_000_000 ? `${nom / 1_000_000}jt` : `${nom / 1000}rb`}
            </Button>
          ))}
        </div>
      </Field>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field
          id={usdId}
          label={isUsdProvider ? 'Saldo Masuk (USD)' : 'Saldo Masuk (USD, Opsional)'}
          required={isUsdProvider}
        >
          <Input
            id={usdId}
            type="number"
            step="0.0001"
            min={0}
            placeholder={isTokenProvider ? 'Kosongkan untuk token pack' : 'Contoh: 31.25'}
            value={form.credited_amount_usd}
            onChange={(e) => setForm((prev) => ({ ...prev, credited_amount_usd: e.target.value }))}
            required={isUsdProvider}
            className="tabular-nums"
          />
        </Field>

        <Field
          id={tokensId}
          label={isTokenProvider ? 'Kuota Token' : 'Kuota Token (Opsional)'}
          required={isTokenProvider}
        >
          <Input
            id={tokensId}
            type="number"
            min={0}
            placeholder="Contoh: 10000000"
            value={form.credited_tokens}
            onChange={(e) => setForm((prev) => ({ ...prev, credited_tokens: e.target.value }))}
            required={isTokenProvider}
            className="tabular-nums"
          />
        </Field>
      </div>

      {liveRate !== null && (
        <div className="rounded-xl border border-brand-line bg-brand-soft/60 px-3.5 py-2.5 text-xs tabular-nums">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Kurs Efektif Transaksi:</span>
            <strong className="font-bold text-foreground">
              {formatIdrCurrency(liveRate)} / USD
            </strong>
          </div>
          <span className="mt-0.5 block text-[11px] text-muted-foreground">
            Pembanding WAC saat ini ({formatIdrCurrency(Math.round(safeWac))}/USD): selisih{' '}
            {(((liveRate - safeWac) / safeWac) * 100).toFixed(1)}%.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field id={invoiceId} label="No. Invoice / Referensi">
          <Input
            id={invoiceId}
            type="text"
            placeholder="Contoh: INV-GCP-2026-09"
            value={form.invoice_number}
            onChange={(e) => setForm((prev) => ({ ...prev, invoice_number: e.target.value }))}
          />
        </Field>

        <Field id={methodId} label="Metode Pembayaran">
          <Select
            id={methodId}
            value={form.payment_method}
            onChange={(e) => setForm((prev) => ({ ...prev, payment_method: e.target.value }))}
          >
            {PAYMENT_METHOD_OPTIONS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field id={dateId} label="Waktu Transaksi (WIB / UTC+7)" required>
          <Input
            id={dateId}
            type="datetime-local"
            value={form.deposited_at}
            onChange={(e) => setForm((prev) => ({ ...prev, deposited_at: e.target.value }))}
            required
          />
        </Field>

        <Field id={notesId} label="Catatan Tambahan">
          <Input
            id={notesId}
            type="text"
            placeholder="Alokasi / keterangan"
            value={form.notes}
            onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
          />
        </Field>
      </div>
    </>
  )
}
