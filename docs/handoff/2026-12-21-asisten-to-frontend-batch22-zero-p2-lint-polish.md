# Brief: Batch 2.2 — Zero-P2, Zero-Hook-Warning & Final Polish (`feat/tailwind-shadcn-rebuild`)

- **Untuk:** `role-frontend`   **Dari:** `role-asisten`   **Tanggal:** 2026-12-21
- **Status:** done
- **Disetujui user:** ya (delegasi otonom eksplisit dengan syarat wajib `role-tester` + `role-inspektur` setelah selesai)
- **Diselesaikan di:** [`docs/reports/2026-12-21-frontend-batch22-zero-p2-lint-polish.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-21-frontend-batch22-zero-p2-lint-polish.md)

## Tujuan
Menutup seluruh sisa temuan **P2** dari re-audit Batch 2.1 (`2026-12-21-inspektur-tahap2-full-tailwind.md` §8), menghilangkan seluruh **22 warning `react-hooks(exhaustive-deps)`**, serta menerapkan perbaikan **P3** bernilai tinggi agar branch `feat/tailwind-shadcn-rebuild` siap naik dari `APPROVED WITH MINOR NOTES` menjadi **`APPROVED`**.

## Konteks
- Branch aktif: `feat/tailwind-shadcn-rebuild` (`HEAD`: `268f07b`).
- Acuan wajib: `AGENTS.md`, `docs/decisions.md` (`ADR 003`, `ADR 004`), `docs/conventions.md`, `docs/project-brief.md`, dan [`docs/reports/2026-12-21-inspektur-tahap2-full-tailwind.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-21-inspektur-tahap2-full-tailwind.md) (§4 & §8).
- Profil risiko proyek: **Ketat (Strict)**.

## Yang diminta
1. **P2-1 — Dynamic `--font-display` di [`src/index.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/index.css) (saat ini `126L`, wajib tetap `< 130L`):**
   - Pindahkan `--font-display` dan `--font-admin` keluar dari blok `@theme inline { ... }` ke blok non-inline `@theme { ... }` tepat setelah `@theme inline`:
     ```css
     @theme {
       --font-display: 'Nunito', 'Plus Jakarta Sans', system-ui, sans-serif;
       --font-admin: 'Inter', system-ui, sans-serif;
     }
     ```
   - Pertahankan `0` `@layer legacy`, `0` `--cluv-`, `0` `./styles/`, `prefers-reduced-motion: reduce`, dan `0` `transition: all`.
   - Verifikasi setelah build bahwa `dist/assets/index-*.css` mengompilasi `.font-display` menjadi `font-family:var(--font-display)` (bukan literal `Nunito`).

2. **P2-2 + `exhaustive-deps` — [`src/components/admin/knowledge-base/IngredientsSection.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/knowledge-base/IngredientsSection.tsx) (saat ini `299L`, wajib tetap `<= 295L` / `<= 300L`):**
   - Import `useCallback` bersama `useMemo`; bungkus `renderActions` dengan `useCallback(..., [onEdit, onRequestDelete])`; ubah deps `columns` `useMemo` menjadi `[renderActions]`.
   - Pulihkan **`>= 90px`** lebar horizontal pada viewport `1280×800` **tanpa menghapus kolom atau menyembunyikan data**:
     - **PERINGATAN:** Tailwind `xl:` aktif tepat di `1280px`; gunakan `2xl:` (`>= 1536px`) untuk pelebaran layar besar, jangan `xl:`.
     - Kolom `name`: `className: 'max-w-[180px] 2xl:max-w-[230px] px-2.5'`, deskripsi `max-w-[175px] 2xl:max-w-[220px]`.
     - Kolom ringkas (`category`, `safety`, `comedo`, `count`, `verified`, `actions`): tambahkan `px-2` pada `className` kolom.
     - Sel `comedo`: tampilkan `{item.comedogenic_rating}/5` dengan `whitespace-nowrap`.
     - Tombol `Edit` di `renderActions`: tambahkan `className="px-2.5"`.
   - Padatkan JSX multiline seperlunya agar jumlah baris `<= 295L`.

3. **P2-3 — Hilangkan seluruh warning `react-hooks(exhaustive-deps)` pada 4 tabel Admin lainnya (`22 → 0` warning hooks):**
   - [`src/components/admin/users/AdminUsersTable.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/users/AdminUsersTable.tsx): pindahkan fungsi murni `renderTierBadge` ke scope modul; bungkus `renderActions` dengan `useCallback(..., [currentUserId, canManageRoles, canAssignSuperAdmin, onOpenCsSummary, onOpenAdjustCredits, onOpenManageRole])`; deps `columns` `useMemo` → `[renderActions]`.
   - [`src/components/admin/products/ProductsTable.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/products/ProductsTable.tsx) (wajib tetap `<= 296L`): bungkus `renderActions` dengan `useCallback(..., [togglingId, onEdit, onToggleActive])`; deps `columns` `useMemo` → `[renderActions]`.
   - [`src/components/admin/knowledge-base/InteractionsSection.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/knowledge-base/InteractionsSection.tsx): bungkus `renderActions` dengan `useCallback(..., [onEdit, onRequestDelete])`; deps `columns` `useMemo` → `[renderActions]`.
   - [`src/components/admin/knowledge-base/ConditionRulesSection.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/knowledge-base/ConditionRulesSection.tsx): bungkus `renderActions` dengan `useCallback(..., [togglingRuleId, onToggleActive, onEdit, onRequestDelete])`; deps `columns` `useMemo` → `[renderActions]`.
   - **JANGAN** mengubah `src/components/ui/Button.tsx`, `src/components/ui/Badge.tsx`, atau `.oxlintrc.json` (2 warning CVA `only-export-components` bersifat standar shadcn).

4. **P3 Polish Bernilai Tinggi:**
   - [`src/components/admin/users/CsCustomerSummaryModal.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/users/CsCustomerSummaryModal.tsx) (tetap `<= 300L`):
     - Reuse `formatSignedCredits`, `getCoinDirection`, `getCoinTypeLabel` dari `@/utils/coinLedgerHelpers`.
     - Ganti `{tx.amount > 0 ? `+${tx.amount}` : tx.amount}` → `{formatSignedCredits(tx.amount)}`.
     - Ganti `render: (tx) => tx.type` → `render: (tx) => getCoinTypeLabel(tx.type, getCoinDirection(tx.amount))`.
     - Tambahkan `timeZone: 'Asia/Jakarta'` ke semua pemanggilan `toLocaleDateString('id-ID', ...)` di file ini (`invoiceColumns`, `coinTxColumns`, `registered_at`, `expires_at`).
   - [`src/utils/ledgerFormatters.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/ledgerFormatters.ts): `formatIdrCurrency` untuk `safe < 0` mengembalikan `` `-Rp ${Math.abs(safe).toLocaleString('id-ID')}` ``.
   - [`src/components/admin/financials/financialCalculations.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/financials/financialCalculations.ts) (tetap `<= 300L`): `formatUsd` untuk `safe < 0` mengembalikan `` `-$${Math.abs(safe).toFixed(decimals)}` ``.
   - [`src/components/missions/DailyCheckinCard.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/missions/DailyCheckinCard.tsx): saat `currentStreakDays === 0`, ubah badge menjadi `'Mulai Streak Hari Ini'` (menghapus duplikasi dengan `<h2>Check-in Harian (WIB)</h2>`).
   - [`src/components/missions/MissionsWalletCard.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/missions/MissionsWalletCard.tsx): hapus prop `dot` dan `pulse` pada `<Badge>` `readyCount > 0` yang sudah membawa `icon={<Zap ... />}` (menghapus `• ⚡`).
   - [`src/components/admin/knowledge-base/IngredientEditorModal.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/knowledge-base/IngredientEditorModal.tsx): ubah label tombol submit menjadi `{isSaving ? 'Menyimpan...' : form.id ? 'Simpan Perubahan' : 'Simpan Bahan'}`.

5. **Pembaruan `CHANGELOG.md`** (`[Unreleased]` → `### Ditambahkan & Diperbaiki`) untuk Batch 2.2.

6. **Laporan & Penutupan Handoff:**
   - Tulis laporan ke `docs/reports/2026-12-21-frontend-batch22-zero-p2-lint-polish.md`.
   - Ubah `Status: done` dan isi `Diselesaikan di:` pada handoff ini.

## Di luar cakupan
- **DILARANG** mengubah `tests/`, `supabase/`, `src/store/`, `src/types/`, `src/hooks/`, `src/components/ui/Button.tsx`, `src/components/ui/Badge.tsx`, `package.json`, `.oxlintrc.json`, `vite.config.ts`, `docs/decisions.md`, atau `.env*`.
- **DILARANG** menjalankan `git commit`, `git push`, merge, atau deploy.
- **DILARANG** melakukan panggilan API Gemini berbayar.
- **DILARANG** menambahkan class `.cluv-*`, file `.css` baru, literal `#hex`/`rgb()`/`rgba()` di `.ts`/`.tsx`, `any`, atau `transition-all`.

## Kriteria selesai
- `src/index.css` `< 130` baris dengan `@theme` non-inline untuk `--font-display` dan `--font-admin`; `dist/assets/index-*.css` memuat `.font-display{font-family:var(--font-display)}`.
- Seluruh berkas `src/` tersentuh `<= 300` baris (`IngredientsSection.tsx <= 295L`, `ProductsTable.tsx <= 296L`), `0 any`, `0 #hex/rgb()/rgba()`, `0 transition-all`.
- `npm run lint` → **`0 errors`**, **`2 warnings`** (hanya CVA `Button.tsx` & `Badge.tsx`; **`0` `react-hooks(exhaustive-deps)`**).
- `npm test` → seluruh tes lulus (`exit 0`).
- `npm run build:app` (`0` chunk admin) dan `npm run build:admin` (`0` chunk consumer) lulus (`exit 0`).
- `CHANGELOG.md`, laporan `docs/reports/2026-12-21-frontend-batch22-zero-p2-lint-polish.md`, dan handoff ini (`Status: done`) terbarui rapi.
