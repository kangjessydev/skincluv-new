import { useId, type Dispatch, type SetStateAction } from 'react'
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
      <div className="cluv-field">
        <label htmlFor={providerId} className="admin-field-label">
          Provider / Vendor *
        </label>
        <select
          id={providerId}
          className="cluv-select"
          value={form.provider_id}
          onChange={(e) => setForm((prev) => ({ ...prev, provider_id: e.target.value }))}
          required
        >
          {providers.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} [{p.category.toUpperCase()}] ({BILLING_TYPE_LABEL_MAP[p.billing_type]})
            </option>
          ))}
        </select>
      </div>

      <div className="cluv-field">
        <label htmlFor={amountId} className="admin-field-label">
          Nominal Pembayaran Riil (IDR) *
        </label>
        <input
          id={amountId}
          type="number"
          className="cluv-input"
          placeholder="Contoh: 500000"
          value={form.amount_paid_idr}
          onChange={(e) => handleAmountChange(e.target.value)}
          min={1}
          step="any"
          required
        />
        <div className="fin-quick-tags">
          {QUICK_NOMINALS.map((nom) => (
            <button
              key={nom}
              type="button"
              className="fin-amount-tag cluv-tabular-nums"
              onClick={() => handleAmountChange(String(nom))}
            >
              +{nom >= 1_000_000 ? `${nom / 1_000_000}jt` : `${nom / 1000}rb`}
            </button>
          ))}
        </div>
      </div>

      <div className="fin-form-grid-2">
        <div className="cluv-field">
          <label htmlFor={usdId} className="admin-field-label">
            Saldo Masuk (USD) {isUsdProvider ? '*' : '(Opsional)'}
          </label>
          <input
            id={usdId}
            type="number"
            step="0.0001"
            min={0}
            className="cluv-input"
            placeholder={isTokenProvider ? 'Kosongkan untuk token pack' : 'Contoh: 31.25'}
            value={form.credited_amount_usd}
            onChange={(e) => setForm((prev) => ({ ...prev, credited_amount_usd: e.target.value }))}
            required={isUsdProvider}
          />
        </div>

        <div className="cluv-field">
          <label htmlFor={tokensId} className="admin-field-label">
            Kuota Token {isTokenProvider ? '*' : '(Opsional)'}
          </label>
          <input
            id={tokensId}
            type="number"
            min={0}
            className="cluv-input"
            placeholder="Contoh: 10000000"
            value={form.credited_tokens}
            onChange={(e) => setForm((prev) => ({ ...prev, credited_tokens: e.target.value }))}
            required={isTokenProvider}
          />
        </div>
      </div>

      {liveRate !== null && (
        <div className="fin-live-rate-box cluv-tabular-nums">
          <div className="fin-sim-row">
            <span>Kurs Efektif Transaksi:</span>
            <strong>{formatIdrCurrency(liveRate)} / USD</strong>
          </div>
          <span className="admin-td-muted">
            Pembanding WAC saat ini ({formatIdrCurrency(Math.round(safeWac))}/USD): selisih{' '}
            {(((liveRate - safeWac) / safeWac) * 100).toFixed(1)}%.
          </span>
        </div>
      )}

      <div className="fin-form-grid-2">
        <div className="cluv-field">
          <label htmlFor={invoiceId} className="admin-field-label">
            No. Invoice / Referensi
          </label>
          <input
            id={invoiceId}
            type="text"
            className="cluv-input"
            placeholder="Contoh: INV-GCP-2026-09"
            value={form.invoice_number}
            onChange={(e) => setForm((prev) => ({ ...prev, invoice_number: e.target.value }))}
          />
        </div>

        <div className="cluv-field">
          <label htmlFor={methodId} className="admin-field-label">
            Metode Pembayaran
          </label>
          <select
            id={methodId}
            className="cluv-select"
            value={form.payment_method}
            onChange={(e) => setForm((prev) => ({ ...prev, payment_method: e.target.value }))}
          >
            {PAYMENT_METHOD_OPTIONS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="fin-form-grid-2">
        <div className="cluv-field">
          <label htmlFor={dateId} className="admin-field-label">
            Waktu Transaksi (WIB / UTC+7) *
          </label>
          <input
            id={dateId}
            type="datetime-local"
            className="cluv-input"
            value={form.deposited_at}
            onChange={(e) => setForm((prev) => ({ ...prev, deposited_at: e.target.value }))}
            required
          />
        </div>

        <div className="cluv-field">
          <label htmlFor={notesId} className="admin-field-label">
            Catatan Tambahan
          </label>
          <input
            id={notesId}
            type="text"
            className="cluv-input"
            placeholder="Alokasi / keterangan"
            value={form.notes}
            onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
          />
        </div>
      </div>
    </>
  )
}
