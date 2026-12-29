-- ==============================================================================
-- Migration: 20240001000114_humanize_subscription_tier_copy.sql
-- Description (Batch UX-2 — Friendly Beauty-Seller Copy):
--   Updates ONLY `features_list` text on `public.subscription_tiers` for
--   `free`, `comply_monthly`, and `brand_suite_monthly` to remove internal
--   developer/architecture jargon ("Invarian 28", "Universal AI", "Lapis 0",
--   "cache", "deterministik", "Rp 0 AI", raw "/w/nama-brand" path).
--   DOES NOT modify price_idr, original_price_idr, promo_ends_at, is_active,
--   or quota numbers inside `features` JSONB.
--   (Numbered 114 because 113 is occupied by list_vault_secrets_metadata.sql.)
-- ==============================================================================

UPDATE public.subscription_tiers
SET features_list = ARRAY[
  'Cek skrip aman tayang (BPOM, TikTok & Shopee): 3x / hari',
  'Cek bentrok bahan skincare & batas BPOM: 3x / hari',
  'Tulis Ulang Aman (AI): 3x / bulan setelah masuk gratis',
  'Lihat contoh Link Konsultasi Toko secara langsung'
]
WHERE slug = 'free';

UPDATE public.subscription_tiers
SET features_list = ARRAY[
  '100x / bulan Tulis Ulang Aman (AI) untuk skrip LIVE & caption',
  'Cek cepat aturan BPOM, TikTok Shop, Shopee & klaim halal',
  'Cek bentrok bahan aktif & cari daftar bahan produk prioritas',
  'Prabayar 30 hari — sekali bayar, bebas potong otomatis',
  'Harga normal Rp 99.000/30 hari berlaku setelah 31 Jan 2027'
]
WHERE slug = 'comply_monthly';

UPDATE public.subscription_tiers
SET features_list = ARRAY[
  '1 Link Konsultasi Toko khusus brandmu untuk bio IG & WA CS',
  'Katalog hingga 30 produk lengkap dengan QR Code siap cetak',
  'Bantu pembeli cek kecocokan kulit, bumil/busui & sensitif',
  '300x / bulan Tulis Ulang Aman (AI) untuk tim konten & CS',
  'Prabayar 30 hari — sekali bayar, bebas potong otomatis',
  'Panduan aman pasang link & QR tanpa melanggar aturan toko'
]
WHERE slug = 'brand_suite_monthly';
