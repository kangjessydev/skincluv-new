# Laporan Fase 6 Batch 6D-2 — Hardening & Modularisasi Admin Pricing & Quota Engine

- **Tanggal:** 2026-12-14
- **Peran:** `role-frontend` (melanjutkan tiket [`Handoff 055`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/055-asisten-to-frontend-phase6d2-admin-pricing-quotas.md))
- **Base Commit:** `a130d6a` (`feat(admin-ui): phase 6 batch 6d-1 modular admin financials & dual-track treasury`)
- **Status Handoff:** `done` (Batch 6D-2 siap direview sebelum commit; belum di-commit)
- **Temuan Audit Ditutup:** Cakupan Batch 6D-2 dari `[ADM-04]`, `[ADM-12]`, dan `[ADM-20]`–`[ADM-25]`

---

## 1. Ringkasan Perbaikan Teknis Batch 6D-2

### A. Proteksi Harga, Anti-Bypass Kredit & Integritas Kuota (`[ADM-04]`, `[ADM-12]`, `[ADM-20]`)
- **`pricingService.ts` & `useAdminPricing.ts`:**
  - Membatasi ukuran kueri (`subscription_tiers` `.limit(50)`, `ai_features` `.limit(100)`, `quota_configs` `.limit(500)`) serta membungkus pesan error lewat `sanitizeAdminError` dengan `isMountedRef` + `reqSeqRef`.
  - Mencegah penonaktifan maupun pengubahan harga menjadi non-Rp 0 pada paket `'free'`, menolak harga tagih `<= 0` pada paket berbayar, serta menolak `original_price_idr < 0`.
  - Mengunci fitur invariant (`face_validation`, `universal_ai`) dan menolak `credit_cost < 1` atau `> 100` pada fitur berbayar sehingga celah `creditCost === 0` (`invoke-ai/billing.ts:94`) tertutup di level antarmuka selaras constraint DB `Migration 097`.
  - Mengizinkan batas kuota bulanan `>= -1` melalui `.upsert(..., { onConflict: 'tier_id,feature_id' })` (`UNIQUE (tier_id, feature_id)` dari `Migration 003:40`).

### B. Input Terkontrol (`InlineCommitInput`), Pemisahan Matriks Universal AI & Tokenisasi (`[ADM-12]`, `[ADM-21]`–`[ADM-25]`)
- **[`InlineCommitInput.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/pricing/InlineCommitInput.tsx) (`91` baris):** Menggantikan input `defaultValue` yang sebelumnya tidak tersinkronisasi saat validasi/RPC gagal; mendukung commit lewat `Enter`/`onBlur`, pembatalan draft lewat `Escape`, serta pemulihan otomatis ke nilai database terakhir bila `onCommit` mengembalikan `false`.
- **[`QuotaMatrixTable.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/pricing/QuotaMatrixTable.tsx) (`177` baris):** Menempatkan `universal_ai` sebagai **Kuota Utama Aktif (Runtime Engine — Invarian 1)** dengan badge `Unlimited` eksplisit saat nilai `-1`, panduan nilai `-1`/`0`/`>= 1`, serta memindahkan fitur non-universal ke bagian lipat (*collapsible disclosure* `aria-expanded`) dengan status `0-Credit Gratis` untuk `face_validation`.
- **[`SubscriptionTiersTable.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/pricing/SubscriptionTiersTable.tsx) (`205` baris), [`FeatureCreditsTable.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/pricing/FeatureCreditsTable.tsx) (`105` baris), & [`TierBulletsModal.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/pricing/TierBulletsModal.tsx) (`185` baris):** Mengunci input harga & checkbox aktif `'free'`, mengganti `key={idx}` dengan ID stabil (`uid`), menyelaraskan istilah `"Paket Akses"` dan `"AI Credits"`, serta menyingkirkan seluruh `50` inline `style={{}}`.
- **[`admin-pricing.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/admin-pricing.css) (`159` → `361` baris) & [`AdminPricingPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminPricingPage.tsx) (`715` → `131` baris):** Menghapus `#b91c1c` fallback di CSS (`0` literal `#hex`), mengganti `animate-spin` dengan `cluv-animate-spin`, dan memecah kode menjadi 9 berkas `.ts`/`.tsx` `<= 300` baris.

---

## 2. Tabel Metrik Ukuran Berkas Batch 6D-2 (`wc -l`)

| Berkas | Sebelum | Sesudah | Batas `<= 300` |
| :--- | :---: | :---: | :---: |
| `src/hooks/useAdminPricing.ts` | *(baru)* | `153` | Lulus |
| `src/pages/admin/AdminPricingPage.tsx` | `715` | `131` | Lulus |
| `src/components/admin/pricing/types.ts` | *(baru)* | `55` | Lulus |
| `src/components/admin/pricing/pricingService.ts` | *(baru)* | `227` | Lulus |
| `src/components/admin/pricing/InlineCommitInput.tsx` | *(baru)* | `91` | Lulus |
| `src/components/admin/pricing/SubscriptionTiersTable.tsx` | *(baru)* | `205` | Lulus |
| `src/components/admin/pricing/FeatureCreditsTable.tsx` | *(baru)* | `105` | Lulus |
| `src/components/admin/pricing/QuotaMatrixTable.tsx` | *(baru)* | `177` | Lulus |
| `src/components/admin/pricing/TierBulletsModal.tsx` | *(baru)* | `185` | Lulus |
| **Total 9 berkas `.ts`/`.tsx` Batch 6D-2** | `715` | **`1,329`** | **9 / 9 Lulus** |
| **Stylesheet `src/styles/admin-pricing.css`** | `159` | `361` | `0` `#hex` |

---

## 3. Hasil Verifikasi Teknis

Seluruh pemeriksaan dijalankan langsung setelah suntingan kode/CSS terakhir:

1. **Batas Ukuran Berkas (`<= 300` baris):** `OVER_300_OK=0` pada 9 berkas `.ts`/`.tsx` (`1,329` total baris; maks `227` di `pricingService.ts`).
2. **Pola Terlarang TS/TSX & Hex CSS:** `0` `: any`/`as any`, `0` `style={{`, `0` `alert()`/`window.alert()`, `0` `<style`, `0` `animate-spin` standalone (memakai `cluv-animate-spin`), dan `CSS_PRICING_HEX_OK=0` pada `admin-pricing.css`.
3. **Linting (`npm run lint` → `oxlint`):** `Found 0 warnings and 0 errors. Finished in 133ms on 278 files with 104 rules using 2 threads.`
4. **Type Check & Production Build (`npm run build` → `tsc -b && vite build`):**
   - Exit `0`, `✓ 2108 modules transformed.`, `✓ built in 2.44s` (`PWA v1.3.0`, `precache 108 entries (2877.20 KiB)`).
   - `NO_DECLARATION_ARTIFACT_OK` (tidak ada `vite.config.d.ts`).

---

## 4. Diff Allowlist Check (Batch 6D-2)

- **Modifikasi (3):** `CHANGELOG.md`, `src/pages/admin/AdminPricingPage.tsx`, `src/styles/admin-pricing.css`.
- **Baru (10 termasuk dokumentasi):**
  - `docs/handoff/055-asisten-to-frontend-phase6d2-admin-pricing-quotas.md`
  - `docs/reports/2026-12-14-phase6d2-admin-pricing-quotas.md`
  - `src/hooks/useAdminPricing.ts`
  - `src/components/admin/pricing/{types,pricingService}.ts`
  - `src/components/admin/pricing/{InlineCommitInput,SubscriptionTiersTable,FeatureCreditsTable,QuotaMatrixTable,TierBulletsModal}.tsx`

---

## 5. Keterbukaan Epistemik (*Epistemic Honesty*)

- Verifikasi lokal bersifat **statis dan kompilasi/bundle (`oxlint`, `tsc -b`, `vite build`, dan grep invarian)**.
- Di workspace lokal tidak tersedia `.env.local` maupun CLI `supabase`/`deno`, sehingga `Migration 096`, `Migration 097`, Edge Function `admin-system-health`, dan pembaruan `tripay-check-status` **masih menunggu `supabase db push` / `supabase functions deploy` ke proyek remote**, serta uji interaktif browser terhadap mutasi tabel `subscription_tiers`, `ai_features`, dan `quota_configs` belum dijalankan ke remote.
