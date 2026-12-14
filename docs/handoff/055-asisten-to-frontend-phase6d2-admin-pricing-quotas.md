# Handoff: role-asisten → role-frontend (Fase 6 Batch 6D-2: Admin Pricing & Quota Engine)

- **Dari:** role-asisten   **Untuk:** role-frontend
- **Tanggal:** 2026-12-14
- **Status:** done  <!-- open → accepted → done | rejected -->
- **Diselesaikan di:** [`2026-12-14-phase6d2-admin-pricing-quotas.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-14-phase6d2-admin-pricing-quotas.md)
- **Prioritas:** tinggi (P0/P1 Admin Pricing, Quota Engine & Modularisasi `<= 300` Baris)

## Masalah / kebutuhan
Menutup temuan audit Fase 6 ([`docs/reports/2026-12-13-phase6-admin-public-audit.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-13-phase6-admin-public-audit.md)) untuk [`AdminPricingPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminPricingPage.tsx) (`715` baris) dan [`admin-pricing.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/admin-pricing.css) (`159` baris):
1. **`[ADM-04]` Pencegahan Bypass Harga, Paket Free, & `credit_cost = 0`:** Tolak `credit_cost < 1` untuk fitur non-invariant (`face_validation`, `universal_ai`) karena `invoke-ai/billing.ts:94` melewati billing jika `creditCost === 0`; blokir penonaktifan maupun pengubahan harga non-nol pada paket `'free'`, tolak harga negatif/nol pada paket berbayar, serta validasi `original_price_idr >= 0`.
2. **`[ADM-12]` Kuota `-1` Unlimited, Sync Input Terkontrol, & Matriks Universal AI:**
   - Ganti input `defaultValue` tidak terkontrol menjadi `<InlineCommitInput />` terkontrol yang otomatis mengembalikan draft saat validasi atau RPC gagal serta mendukung `Enter` (commit) / `Escape` (batal).
   - Izinkan `monthly_limit >= -1` pada `quota_configs` via `.upsert(..., { onConflict: 'tier_id,feature_id' })` dan tampilkan badge `Unlimited` saat nilai `-1`.
   - Tonjolkan baris `universal_ai` sebagai **Kuota Utama Aktif (Runtime Engine — Invarian 1)** dan pisahkan baris per-fitur non-universal ke bagian lipat (*collapsible disclosure*) berpenjelasan agar operator tidak keliru mengira angka per-fitur mengatur kuota subscriber aktif.
3. **`[ADM-20]`–`[ADM-25]` Hygiene, Cluv Tokens, WCAG, & Modularisasi `<= 300` Baris:** Tambahkan `.limit()` eksplisit di semua kueri, bungkus error dengan `sanitizeAdminError`, ganti `50` inline `style={{}}` dan literal `#b91c1c` di `admin-pricing.css` dengan token `var(--cluv-*)`, ganti `animate-spin` menjadi `cluv-animate-spin`, hapus `key={idx}`, selaraskan kosakata Invarian 23 (`"Paket Akses"`, `"AI Credits"`), dan pecah seluruh `.ts`/`.tsx` ke batas ketat `<= 300` baris.

## Bukti
- [`src/pages/admin/AdminPricingPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminPricingPage.tsx) (`715` baris, `50` inline `style={{}}`, input `min={0}` menghalangi `-1`, `defaultValue` out-of-sync saat error, `min={0}` membolehkan `credit_cost = 0`, `animate-spin` mati, `key={idx}`).
- [`src/styles/admin-pricing.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/admin-pricing.css#L132) (`#b91c1c` literal fallback).

## Tindakan yang disarankan
1. Bersihkan literal `#hex` & perluas kelas token Cluv di `src/styles/admin-pricing.css`.
2. Buat `src/components/admin/pricing/{types,pricingService}.ts` dan `src/hooks/useAdminPricing.ts`.
3. Pecah komponen ke `src/components/admin/pricing/{InlineCommitInput,SubscriptionTiersTable,FeatureCreditsTable,QuotaMatrixTable,TierBulletsModal}.tsx` dan refaktor `src/pages/admin/AdminPricingPage.tsx` (`<= 150` baris).
4. Verifikasi seluruh 9 berkas `.ts`/`.tsx` Batch 6D-2 `<= 300` baris, `0` anti-pattern, `oxlint`, dan `npm run build`.

## Di luar cakupan
- Tidak menyentuh Batch 6E (`AdminModelsPage`, `AdminPromptsPage`, `AdminLogsPage`, `AdminAuditLogsPage`, `AdminSystemHealthPage`), Batch 6F, maupun file migrasi SQL.

## Kriteria selesai
1. Seluruh 9 berkas `.ts`/`.tsx` Batch 6D-2 berukuran `<= 300` baris dengan `0` `: any`/`as any`, `0` inline `style={{}}`, `0` `alert()`/`window.alert()`, `0` `<style>`, `0` `animate-spin`, dan `0` `#hex` (termasuk `admin-pricing.css`).
2. `npm run lint` mengembalikan `0 warnings, 0 errors` dan `npm run build` selesai kode `0`.
3. `git status --short` hanya berisi allowlist Batch 6D-2 dan dibiarkan uncommitted untuk review pengguna.

## Disetujui user
ya (persetujuan commit Batch 6D-1 & eksekusi Batch 6D-2)
