// src/pages/app/CheckoutPage.tsx
// Thin Cluv orchestrator for Checkout Mode 1 (Order Review) & Mode 2 (Invoice Status Check).

import { useCallback, useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { RefreshCw, ShieldAlert } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import { Button, Card } from '@/components/ui'
import { CheckoutOrderReview } from '@/components/checkout/CheckoutOrderReview'
import { CheckoutInvoiceDetail } from '@/components/checkout/CheckoutInvoiceDetail'
import {
  extractSafeEdgeError,
  isSafeTripayUrl,
  isValidTripayRef,
  resolveCheckoutPlanParam,
  type InvoiceRecord,
  type SafeTripayDetail,
  type TripayCheckStatusResponse,
} from '@/utils/tripayHelpers'

export default function CheckoutPage() {
  const { reference } = useParams<{ reference?: string }>()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { session, profile } = useAuthStore()

  const resolvedPlan = resolveCheckoutPlanParam(searchParams.get('plan'))
  const [tierPrice, setTierPrice] = useState<number | null>(null)
  const [tierLoading, setTierLoading] = useState(!reference)
  const [tierError, setTierError] = useState<string | null>(null)

  const [selectedMethod, setSelectedMethod] = useState('QRIS')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const [loadingInvoice, setLoadingInvoice] = useState(Boolean(reference))
  const [invoice, setInvoice] = useState<InvoiceRecord | null>(null)
  const [tripayDetail, setTripayDetail] = useState<SafeTripayDetail | null>(null)
  const [settlementError, setSettlementError] = useState(false)
  const [isCheckingStatus, setIsCheckingStatus] = useState(false)
  const [checkError, setCheckError] = useState<string | null>(null)

  const isMountedRef = useRef(true)
  const submittingRef = useRef(false)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  const fetchTierPrice = useCallback(async () => {
    if (reference || !resolvedPlan) return
    setTierLoading(true)
    setTierError(null)
    try {
      const { data, error } = await supabase
        .from('subscription_tiers')
        .select('price_idr')
        .eq('slug', resolvedPlan.tierSlug)
        .eq('is_active', true)
        .maybeSingle()
      if (!isMountedRef.current) return
      if (error) throw error
      if (!data || typeof data.price_idr !== 'number' || data.price_idr <= 0) {
        setTierPrice(null)
        setTierError('Paket yang dipilih sedang tidak tersedia atau belum diaktifkan.')
        return
      }
      setTierPrice(data.price_idr)
    } catch (err) {
      console.error('[CheckoutPage] Load tier price error:', err)
      if (isMountedRef.current) {
        setTierPrice(null)
        setTierError('Tidak dapat mengambil tarif terbaru dari server.')
      }
    } finally {
      if (isMountedRef.current) setTierLoading(false)
    }
  }, [reference, resolvedPlan])

  useEffect(() => {
    if (!reference && resolvedPlan) void fetchTierPrice()
  }, [fetchTierPrice, reference, resolvedPlan])

  const fetchInvoiceStatus = useCallback(
    async (showSpinner = false) => {
      if (!reference) return
      if (!isValidTripayRef(reference)) {
        setLoadingInvoice(false)
        setCheckError('Format nomor referensi tagihan tidak valid.')
        return
      }

      if (showSpinner) setIsCheckingStatus(true)
      setCheckError(null)

      try {
        const { data, error } = await supabase.functions.invoke<TripayCheckStatusResponse>(
          'tripay-check-status',
          { body: { reference: reference.trim() } }
        )
        if (!isMountedRef.current) return

        if (error) {
          const msg = await extractSafeEdgeError(
            error,
            'Gagal menghubungi server status pembayaran. Silakan coba lagi.'
          )
          if (isMountedRef.current) setCheckError(msg)
          return
        }

        if (!data?.success || !data.invoice) {
          setCheckError(
            await extractSafeEdgeError(
              data?.error ? new Error(data.error) : null,
              'Data tagihan tidak ditemukan atau tidak tersedia.'
            )
          )
          return
        }

        setInvoice(data.invoice)
        if (data.tripay_detail) setTripayDetail(data.tripay_detail)
        setSettlementError(Boolean(data.settlement_error || data.status === 'SETTLEMENT_PENDING'))

        if (data.is_paid === true && data.status === 'PAID' && !data.settlement_error) {
          navigate(`/payment-success?reference=${encodeURIComponent(reference.trim())}`, {
            replace: true,
          })
        }
      } catch (err) {
        console.error('[CheckoutPage] fetchInvoiceStatus error:', err)
        if (isMountedRef.current) {
          setCheckError('Koneksi terganggu saat mengecek status pembayaran. Silakan coba lagi.')
        }
      } finally {
        if (isMountedRef.current) {
          setLoadingInvoice(false)
          if (showSpinner) setIsCheckingStatus(false)
        }
      }
    },
    [navigate, reference]
  )

  useEffect(() => {
    if (reference) void fetchInvoiceStatus(false)
    else setLoadingInvoice(false)
  }, [fetchInvoiceStatus, reference])

  const handleProceedToPayment = async () => {
    if (submittingRef.current || !resolvedPlan || tierPrice === null) return
    submittingRef.current = true
    setIsSubmitting(true)
    setErrorMessage(null)

    let didRedirect = false
    try {
      const { data, error } = await supabase.functions.invoke<{
        success?: boolean
        checkout_url?: string
        error?: string
      }>('tripay-invoice', {
        body: { plan: resolvedPlan.planApi, method: selectedMethod },
      })
      if (!isMountedRef.current) return

      if (error) {
        setErrorMessage(await extractSafeEdgeError(error, 'Gagal membuat tagihan pembayaran.'))
        return
      }

      if (data?.checkout_url && isSafeTripayUrl(data.checkout_url)) {
        didRedirect = true
        window.location.href = data.checkout_url
        return
      }

      setErrorMessage(
        await extractSafeEdgeError(
          data?.error ? new Error(data.error) : null,
          'URL pembayaran gateway tidak valid atau belum tersedia.'
        )
      )
    } catch (err) {
      if (isMountedRef.current) {
        setErrorMessage(
          await extractSafeEdgeError(err, 'Gagal memproses pembayaran. Periksa koneksi internetmu.')
        )
      }
    } finally {
      if (!didRedirect) {
        submittingRef.current = false
        if (isMountedRef.current) setIsSubmitting(false)
      }
    }
  }

  if (!reference && !resolvedPlan) return <Navigate to="/paket" replace />

  if (!reference && resolvedPlan) {
    return (
      <CheckoutOrderReview
        planTitle={resolvedPlan.title}
        planDesc={resolvedPlan.quotaLabel}
        isHighlight={resolvedPlan.tierSlug === 'brand_suite_monthly' || resolvedPlan.tierSlug === 'premium'}
        tierPrice={tierPrice}
        tierLoading={tierLoading}
        tierError={tierError}
        onRetryTier={() => void fetchTierPrice()}
        fullName={profile?.full_name}
        userEmail={session?.user?.email}
        selectedMethod={selectedMethod}
        onSelectMethod={setSelectedMethod}
        isSubmitting={isSubmitting}
        errorMessage={errorMessage}
        onSubmit={() => void handleProceedToPayment()}
      />
    )
  }

  if (loadingInvoice) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-8 lg:px-8">
        <Card>
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <div
              className="h-7 w-7 animate-spin rounded-full border-2 border-brand-line border-t-primary"
              aria-hidden="true"
            />
            <p className="text-sm text-muted-foreground">Memuat rincian tagihan pembayaran…</p>
          </div>
        </Card>
      </div>
    )
  }

  if (!invoice) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-8 lg:px-8">
        <Card>
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-destructive/25 bg-danger-soft text-destructive">
              <ShieldAlert className="h-8 w-8" aria-hidden="true" />
            </div>
            <h1 className="text-lg font-bold text-foreground">Tagihan Tidak Dapat Dimuat</h1>
            <p className="max-w-md text-sm text-muted-foreground">
              {checkError || 'Nomor referensi tagihan tidak valid atau tidak terdaftar di akunmu.'}
            </p>
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              {isValidTripayRef(reference) && (
                <Button
                  variant="outline"
                  size="sm"
                  iconLeft={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
                  onClick={() => void fetchInvoiceStatus(true)}
                >
                  Coba Lagi
                </Button>
              )}
              <Button variant="secondary" size="sm" to="/transactions">
                Lihat Riwayat Tagihan
              </Button>
            </div>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <CheckoutInvoiceDetail
      invoice={invoice}
      tripayDetail={tripayDetail}
      settlementError={settlementError}
      isCheckingStatus={isCheckingStatus}
      checkError={checkError}
      onCheckStatus={() => void fetchInvoiceStatus(true)}
    />
  )
}
