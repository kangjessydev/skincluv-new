// src/components/dashboard/BrandWidgetManagerPanel.tsx
// Management panel for Link Konsultasi Toko (`/w/:brandSlug`), max 30 products CRUD, QR export & marketplace safety guide.

import { useCallback, useEffect, useId, useState } from 'react'
import { Check, Copy, ExternalLink, QrCode, ShieldAlert, Store } from 'lucide-react'
import { Alert, Badge, Button, Card, ConfirmDialog, Field, Input, Skeleton } from '@/components/ui'
import {
  deleteBrandWidgetProduct, fetchOwnerBrandWidget, formatWidgetDbError,
  saveBrandWidgetProduct, saveOwnerBrandWidget,
} from '@/lib/brandWidgetApi'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/authStore'
import type { BrandWidget, BrandWidgetAccentToken, BrandWidgetProduct } from '@/types/database'
import {
  buildPublicWidgetUrl, normalizeUserStoreUrl, validateBrandSlug,
  WIDGET_ACCENT_TOKENS, type ValidatedSkuInput,
} from '@/utils/brandWidgetValidation'
import { canManageBrandWidget } from '@/utils/subscriptionHelpers'
import { copyTextSafely } from '@/utils/tripayHelpers'
import { BrandWidgetQrModal } from './BrandWidgetQrModal'
import { BrandWidgetSkuListCard } from './BrandWidgetSkuListCard'
import { BrandWidgetSkuModal } from './BrandWidgetSkuModal'

export function BrandWidgetManagerPanel() {
  const { user, subscription, isAdmin } = useAuthStore()
  const canPublish = canManageBrandWidget(subscription, isAdmin)

  const slugId = useId()
  const nameId = useId()
  const waId = useId()
  const logoId = useId()

  const [widget, setWidget] = useState<BrandWidget | null>(null)
  const [products, setProducts] = useState<BrandWidgetProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [savingWidget, setSavingWidget] = useState(false)
  const [savingSku, setSavingSku] = useState(false)
  const [deletingSku, setDeletingSku] = useState(false)

  const [brandSlug, setBrandSlug] = useState('')
  const [brandName, setBrandName] = useState('')
  const [waCsUrl, setWaCsUrl] = useState('')
  const [logoUrl, setLogoUrl] = useState('')
  const [accentToken, setAccentToken] = useState<BrandWidgetAccentToken>('brand')
  const [isPublished, setIsPublished] = useState(false)

  const [feedback, setFeedback] = useState<{ type: 'success' | 'danger'; text: string } | null>(null)
  const [copied, setCopied] = useState(false)
  const [qrOpen, setQrOpen] = useState(false)
  const [skuModalOpen, setSkuModalOpen] = useState(false)
  const [editingSku, setEditingSku] = useState<BrandWidgetProduct | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<BrandWidgetProduct | null>(null)

  const loadData = useCallback(async () => {
    if (!user?.id) return
    setLoading(true)
    try {
      const res = await fetchOwnerBrandWidget(user.id)
      setWidget(res.widget)
      setProducts(res.products)
      if (res.widget) {
        setBrandSlug(res.widget.brand_slug)
        setBrandName(res.widget.brand_name)
        setWaCsUrl(res.widget.wa_cs_url ?? '')
        setLogoUrl(res.widget.logo_url ?? '')
        setAccentToken(res.widget.accent_token)
        setIsPublished(res.widget.is_published)
      }
    } catch (err) {
      setFeedback({ type: 'danger', text: formatWidgetDbError(err, 'Gagal memuat pengaturan Link Toko.') })
    } finally {
      setLoading(false)
    }
  }, [user?.id])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const publicUrl = buildPublicWidgetUrl(widget?.brand_slug || brandSlug || 'nama-brand')

  const handleSaveWidget = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user?.id) return
    setFeedback(null)

    const slugRes = validateBrandSlug(brandSlug)
    if (!slugRes.ok) return setFeedback({ type: 'danger', text: slugRes.error })
    const cleanName = brandName.trim()
    if (cleanName.length < 2 || cleanName.length > 80) {
      return setFeedback({ type: 'danger', text: 'Nama brand wajib 2–80 karakter.' })
    }
    const cleanWa = waCsUrl.trim() ? normalizeUserStoreUrl(waCsUrl) : null
    if (waCsUrl.trim() && !cleanWa) {
      return setFeedback({ type: 'danger', text: 'Masukkan tautan WhatsApp CS yang valid ya (contoh: wa.me/628...).' })
    }
    const cleanLogo = logoUrl.trim() ? normalizeUserStoreUrl(logoUrl) : null
    if (logoUrl.trim() && !cleanLogo) {
      return setFeedback({ type: 'danger', text: 'Masukkan tautan gambar logo yang valid ya.' })
    }

    setSavingWidget(true)
    try {
      const saved = await saveOwnerBrandWidget({
        id: widget?.id, owner_user_id: user.id, brand_slug: slugRes.slug,
        brand_name: cleanName, logo_url: cleanLogo, wa_cs_url: cleanWa,
        accent_token: accentToken, is_published: isPublished,
      })
      setWidget(saved)
      setBrandSlug(saved.brand_slug)
      setWaCsUrl(saved.wa_cs_url ?? '')
      setLogoUrl(saved.logo_url ?? '')
      setIsPublished(saved.is_published)
      setFeedback({ type: 'success', text: 'Pengaturan Link Konsultasi Toko berhasil disimpan.' })
    } catch (err) {
      setFeedback({ type: 'danger', text: formatWidgetDbError(err, 'Gagal menyimpan pengaturan Link Toko.') })
    } finally {
      setSavingWidget(false)
    }
  }

  const handleSaveSku = async (sku: ValidatedSkuInput, productId?: string) => {
    if (!widget?.id) return { ok: false, error: 'Simpan profil toko terlebih dahulu.' }
    setSavingSku(true)
    try {
      const saved = await saveBrandWidgetProduct(widget.id, sku, productId)
      setProducts((prev) => (productId ? prev.map((p) => (p.id === saved.id ? saved : p)) : [...prev, saved]))
      setSkuModalOpen(false)
      setEditingSku(null)
      setFeedback({ type: 'success', text: productId ? 'Produk berhasil diperbarui.' : 'Produk baru ditambahkan.' })
      return { ok: true }
    } catch (err) {
      return { ok: false, error: formatWidgetDbError(err, 'Gagal menyimpan produk.') }
    } finally {
      setSavingSku(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setDeletingSku(true)
    try {
      await deleteBrandWidgetProduct(deleteTarget.id)
      setProducts((prev) => prev.filter((item) => item.id !== deleteTarget.id))
      setDeleteTarget(null)
      setFeedback({ type: 'success', text: 'Produk dihapus dari Link Toko.' })
    } catch (err) {
      setFeedback({ type: 'danger', text: formatWidgetDbError(err, 'Gagal menghapus produk.') } )
    } finally {
      setDeletingSku(false)
    }
  }

  const handleCopyUrl = async () => {
    if (await copyTextSafely(publicUrl)) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <Alert variant="warning" icon={<ShieldAlert className="h-5 w-5" aria-hidden="true" />} title="Tips Aman Pasang Link & QR Code">
        <p className="text-xs leading-relaxed">
          Pasang link toko &amp; QR Code di <strong>bio Instagram/TikTok, Lynk.id, Desty Page, balasan WA CS,</strong> dan{' '}
          <strong>kartu ucapan dalam paket</strong>. Hindari menaruh tautan luar di <strong>Chat Shopee</strong> maupun{' '}
          <strong>layar LIVE TikTok</strong> supaya akun tokomu tetap aman dari pelanggaran.
        </p>
      </Alert>

      {feedback && (
        <Alert variant={feedback.type === 'success' ? 'success' : 'danger'} compact onClose={() => setFeedback(null)}>
          {feedback.text}
        </Alert>
      )}

      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-primary">
              <Store className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-bold text-foreground">Pengaturan Link Konsultasi Toko</h2>
              <p className="text-xs text-muted-foreground">
                Bantu pembeli cek kecocokan bahan produkmu langsung dari 1 link praktis.
              </p>
            </div>
          </div>
          <Button variant="outline" size="sm" to="/w/demo-glowlab" iconRight={<ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />}>
            Lihat Contoh Toko
          </Button>
        </div>

        <form onSubmit={(e) => void handleSaveWidget(e)} className="space-y-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field id={nameId} label="Nama Brand" required>
              <Input id={nameId} value={brandName} onChange={(e) => setBrandName(e.target.value)} placeholder="Contoh: GlowLab Nusantara" maxLength={80} required />
            </Field>
            <Field id={slugId} label="Nama Link Toko" hint="Akan jadi skincluv.com/w/nama-link (huruf kecil, angka, atau -)" required>
              <Input id={slugId} value={brandSlug} onChange={(e) => setBrandSlug(e.target.value.toLowerCase())} placeholder="glowlab-id" maxLength={40} required />
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field id={waId} label="Link WhatsApp CS (Opsional)">
              <Input id={waId} type="text" inputMode="url" value={waCsUrl} onChange={(e) => setWaCsUrl(e.target.value)} placeholder="wa.me/6281234567890" maxLength={500} />
            </Field>
            <Field id={logoId} label="Link Gambar Logo (Opsional)" hint="Jika kosong, otomatis pakai inisial brand.">
              <Input id={logoId} type="text" inputMode="url" value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} placeholder="contoh: cdn.brandmu.com/logo.png" maxLength={500} />
            </Field>
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-foreground sm:text-sm">Warna Tema</span>
            <div className="flex flex-wrap gap-2">
              {WIDGET_ACCENT_TOKENS.map((t) => (
                <button key={t.value} type="button" aria-pressed={accentToken === t.value} onClick={() => setAccentToken(t.value)} className={cn('inline-flex min-h-8 items-center gap-2 rounded-full border px-3 text-xs font-semibold cursor-pointer', accentToken === t.value ? 'border-foreground bg-muted text-foreground' : 'border-border bg-card text-muted-foreground hover:text-foreground')}>
                  <span className={cn('h-3 w-3 rounded-full', t.swatchClass)} aria-hidden="true" />
                  <span>{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/35 p-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-foreground">
              <input type="checkbox" checked={isPublished} disabled={!canPublish && !isPublished} onChange={(e) => setIsPublished(e.target.checked)} className="h-4 w-4 accent-primary disabled:cursor-not-allowed" />
              <span>Tayangkan link toko ke publik</span>
            </label>
            {canPublish ? (
              <Badge variant={isPublished ? 'brand' : 'secondary'} size="sm">{isPublished ? 'Sudah Tayang' : 'Draf'}</Badge>
            ) : (
              <Button variant="outline" size="sm" to="/paket">Aktifkan Brand Suite</Button>
            )}
          </div>
          {!canPublish && (
            <p className="text-xs text-muted-foreground">
              Kamu bisa menyiapkan katalog sekarang. Untuk menayangkan link ke pembeli, aktifkan paket <strong>Skincluv Brand Suite</strong>.
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <Button type="submit" variant="primary" size="sm" loading={savingWidget}>
              {widget ? 'Simpan Pengaturan Toko' : 'Buat Draf Link Toko'}
            </Button>
            {widget && (
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" variant="outline" size="sm" iconLeft={copied ? <Check className="h-3.5 w-3.5 text-primary" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />} onClick={() => void handleCopyUrl()}>
                  {copied ? 'Tersalin' : 'Salin Link'}
                </Button>
                <Button type="button" variant="outline" size="sm" iconLeft={<QrCode className="h-3.5 w-3.5" aria-hidden="true" />} onClick={() => setQrOpen(true)}>
                  QR Code
                </Button>
                <Button variant="ghost" size="sm" to={`/w/${widget.brand_slug}`} iconRight={<ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />}>
                  Buka
                </Button>
              </div>
            )}
          </div>
        </form>
      </Card>

      <BrandWidgetSkuListCard
        hasWidget={Boolean(widget)}
        products={products}
        onAdd={() => { setEditingSku(null); setSkuModalOpen(true) }}
        onEdit={(sku) => { setEditingSku(sku); setSkuModalOpen(true) }}
        onDelete={setDeleteTarget}
      />

      <BrandWidgetQrModal open={qrOpen} brandName={widget?.brand_name || brandName || 'Brand'} brandSlug={widget?.brand_slug || brandSlug || 'toko'} publicUrl={publicUrl} onClose={() => setQrOpen(false)} />
      <BrandWidgetSkuModal open={skuModalOpen} editingProduct={editingSku} nextSortOrder={products.length + 1} isSaving={savingSku} onClose={() => { if (!savingSku) setSkuModalOpen(false) }} onSave={handleSaveSku} />
      <ConfirmDialog open={Boolean(deleteTarget)} onClose={() => { if (!deletingSku) setDeleteTarget(null) }} onConfirm={() => void handleConfirmDelete()} title="Hapus Produk?" description={`Produk "${deleteTarget?.product_name ?? ''}" akan dihapus dari Link Konsultasi Tokomu.`} confirmLabel="Hapus Produk" variant="danger" loading={deletingSku} />
    </div>
  )
}
