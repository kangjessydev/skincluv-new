# Handoff: role-asisten → role-frontend (Fase 6 Batch 6F-1: Admin Knowledge Hub)

- **Dari:** role-asisten   **Untuk:** role-frontend
- **Tanggal:** 2026-12-14
- **Status:** done  <!-- open → accepted → done | rejected -->
- **Diselesaikan di:** [`2026-12-14-phase6f1-admin-knowledge-hub.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-14-phase6f1-admin-knowledge-hub.md)
- **Prioritas:** tinggi (P0/P1 Deterministic AI Guardrails, Schema Mirroring BPOM & Formula Cache)

## Masalah / kebutuhan
Menutup temuan audit Fase 6 ([`docs/reports/2026-12-13-phase6-admin-public-audit.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-13-phase6-admin-public-audit.md)) pada tiga halaman Knowledge Hub portal Admin (`[ADM-09]` Knowledge Base, `[ADM-18]` Formula Cache, `[ADM-19]` Handbook, serta cakupan Batch 6F-1 `[ADM-20]`–`[ADM-25]`):
1. **`[ADM-19]` Guardrail Invarian 15 & Integritas Slug (`AdminHandbookPage`):**
   - Tambahkan deteksi & pemblokiran nilai harga (`Rp ...`), jumlah kredit/koin (`X kredit/koin`), atau kuota (`Xx scan/bulan`) hardcoded saat simpan (`description`, `what_it_is_not`, `workflow`).
   - Wajibkan `description.trim()` terisi, kunci input `slug` saat mode edit (`disabled` + tidak ikut `.update()`), perbaiki footer simulasi prompt selaras backend `chatbotContext.ts:274`, selaraskan kosakata kategori Invarian 19/23 (`Paket Akses`, `Tagihan & AI Credits`, `Panduan Evaluasi Kulit`), pisahkan state `isDeleting` dari `isLoading`, tampilkan tanggal WIB `last_reviewed`, dan tambahkan `.limit(200)`.
2. **`[ADM-09]` Tabel Deterministik Invarian 6 & 6 Kolom Regulasi (`AdminKnowledgeBasePage`):**
   - Lengkapi Schema Mirroring `skincare_ingredients` dengan **6 kolom regulasi `Migration 050` yang sebelumnya absen**: `aliases`, `is_banned_substance`, `is_drug_only`, `photosensitizing`, `pregnancy_safe`, dan `usage_time` (`'am' | 'pm' | 'both'`), plus dukungan hapus entri & pencarian alias.
   - Bangun tab & CRUD penuh untuk dua tabel deterministik Invarian 6 yang sebelumnya nihil antarmuka: **`ingredient_interactions`** (`Migration 050`, penanganan indeks unik dua arah) dan **`clinical_condition_rules`** (`Migration 058`, flag kanonikal + kategori bahan + toggle `is_active`).
   - Hilangkan frasa terlarang Invarian 13/19 (`Aman` -> label UI `"Ramah / Risiko Rendah"`, `"Klinis"` -> `"Utama"`/`"Bahan"`).
3. **`[ADM-18]` Fix Crash Nullable & Schema Mirroring Formula Cache (`AdminProductFormulasPage`):**
   - Lindungi seluruh field angka nullable (`estimated_tokens_saved ?? 0`, `scan_hit_count ?? 0`, `overall_safety_score` nullable) agar tidak crash `null.toLocaleString()`.
   - Tampilkan kolom `category`, `is_verified`, & `updated_at` (WIB), tambah filter kategori & verifikasi, toggle verifikasi inline, modal edit metadata & modal hapus, serta ganti metrik fiktif `"< 0.3s (vs ~12s)"` ke hitungan database nyata (`reusedFormulas` / `verifiedCount`).
4. **`[ADM-20]`–`[ADM-25]` Token Cluv, Zero Inline Style, WCAG, Fast Refresh & `<= 300` Baris:**
   - Hapus `126` inline `style={{}}` (`72` Handbook + `21` KB + `33` Formulas), ganti `#f8fafc` (`admin-handbook.css`) dan `rgba(31, 157, 151, 0.15)` (`admin-knowledge-base.css`, `admin-product-formulas.css`) menjadi token `var(--cluv-*)`, hapus `animate-spin` standalone / `text-slate-400` / `: any` / `key={idx}`, dan pecah menjadi `24` berkas `.ts`/`.tsx` `<= 300` baris.

## Bukti
- [`src/pages/admin/AdminHandbookPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminHandbookPage.tsx) (`943` baris, `72` inline `style={{}}`, tanpa deteksi harga/kredit Invarian 15, tidak cek `!description.trim()`, `slug` dapat diubah saat edit).
- [`src/pages/admin/AdminKnowledgeBasePage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminKnowledgeBasePage.tsx) (`637` baris, kehilangan 6 kolom regulasi `skincare_ingredients`, `0` UI untuk `ingredient_interactions` & `clinical_condition_rules`, `21` inline `style={{}}`).
- [`src/pages/admin/AdminProductFormulasPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminProductFormulasPage.tsx) (`418` baris, `estimated_tokens_saved.toLocaleString()` crash saat `null`, kehilangan `category`/`is_verified`, metrik fiktif `"< 0.3s (vs ~12s)"`, `33` inline `style={{}}`).
- [`src/styles/admin-handbook.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/admin-handbook.css#L101), [`src/styles/admin-knowledge-base.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/admin-knowledge-base.css#L46), [`src/styles/admin-product-formulas.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/admin-product-formulas.css#L31) (`#f8fafc` & `rgba(...)` literal).

## Tindakan yang disarankan
1. Hardening & modularisasi `AdminHandbookPage` (`7` `.ts`/`.tsx` + `admin-handbook.css`).
2. Hardening & modularisasi `AdminKnowledgeBasePage` (`11` `.ts`/`.tsx` + `admin-knowledge-base.css`).
3. Hardening & modularisasi `AdminProductFormulasPage` (`6` `.ts`/`.tsx` + `admin-product-formulas.css`).
4. Perbarui `CHANGELOG.md`, tulis laporan akhir, tutup Handoff `058`, dan jalankan verifikasi final Batch 6F-1.

## Di luar cakupan
- Tidak mengubah migrasi SQL, Edge Functions, `src/App.tsx`, `AdminLayout.tsx`, `AdminRoute.tsx`, `database.types.ts`, `.gitignore`, maupun halaman Batch 6F-2 (`AdminProductsPage`, `AdminMissionsPage`, `AdminMarketIntelligencePage`, `AdminTrainingDatasetsPage`).

## Kriteria selesai
1. Seluruh `24` berkas `.ts`/`.tsx` Batch 6F-1 berukuran `<= 300` baris dengan `0` `: any`/`as any`, `0` inline `style={{}}`, `0` `alert()`/`window.alert()`, `0` `<style>`, `0` standalone `animate-spin`, `0` `key={idx}`, `0` `text-slate-400`, `0` `font-mono`, dan `0` `#hex`/`rgba(` di CSS & TSX.
2. `npm run lint` mengembalikan `Found 0 warnings and 0 errors.` dan `npm run build` (`tsc -b && vite build`) selesai dengan kode `0`.
3. `git status --short` hanya berisi allowlist Batch 6F-1 dan dibiarkan uncommitted untuk review pengguna.

## Disetujui user
ya (persetujuan commit Batch 6E-2 & eksekusi Batch 6F-1)
