# Handoff: role-asisten → role-frontend (Fase 6 Batch 6E-1: Admin Models, Vault & Prompts)

- **Dari:** role-asisten   **Untuk:** role-frontend
- **Tanggal:** 2026-12-14
- **Status:** done  <!-- open → accepted → done | rejected -->
- **Diselesaikan di:** [`2026-12-14-phase6e1-admin-models-prompts.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-14-phase6e1-admin-models-prompts.md)
- **Prioritas:** tinggi (P0/P1 Admin AI Runtime: Models, Vault & Prompts)

## Masalah / kebutuhan
Menutup temuan audit Fase 6 ([`docs/reports/2026-12-13-phase6-admin-public-audit.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-13-phase6-admin-public-audit.md)) untuk [`AdminModelsPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminModelsPage.tsx) (`704` baris), [`admin-models.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/admin-models.css) (`208` baris), [`AdminPromptsPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminPromptsPage.tsx) (`375` baris), dan [`admin-prompts.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/admin-prompts.css) (`228` baris):
1. **`[ADM-07]` Proteksi Invarian 2/3 & Blokir `'openai'` (`AdminModelsPage`):**
   - Hapus opsi `'openai'` dari dropdown provider & tes koneksi (provider aktif backend hanya `google`, `anthropic`, `groq` sesuai `admin-set-api-key` dan `Migration 097` `chk_model_configs_active_supported_provider`).
   - Kunci `thinking_budget: 0` untuk fitur `face_validation` dan `ingredient_scan` di Google Gemini; pertahankan parameter kanonikal per-fitur (`temperature`, `top_p`, `seed`, `max_tokens`, `response_mime_type`) dari `Migration 088` dan konfigurasi aktif tanpa menimpa `{ temperature: 0.3, max_tokens: 8192 }`.
   - Hapus diksi medis Invarian 19 (`'Konsultasi Medis'`, `'Akurasi Medis Tinggi'`) di `RECOMMENDED_MODELS`.
2. **`[ADM-17]` `universal_ai`, Vault+DB Recovery, `FLASH_FALLBACKS`, & No Refetch-on-Select (`AdminModelsPage` & `AdminPromptsPage`):**
   - Kecualikan `universal_ai` dari dropdown target fitur `AdminModelsPage` maupun sidebar `AdminPromptsPage` (Invarian 1 — `universal_ai` hanya jangkar kuota, tidak memanggil LLM langsung).
   - Periksa `.error` pada seluruh kueri `Promise.all` (`ai_features`, `model_configs`, `prompt_versions`) dan tampilkan jalur pemulihan eksplisit bila penulisan Vault berhasil namun `insert` `model_configs` gagal.
   - Tampilkan rantai failover Gemini `FLASH_FALLBACKS` (`gemini-3.5-flash` -> `gemini-3.6-flash` -> `gemini-2.5-flash-lite` -> `gemini-2.5-flash` dari `_shared/geminiProvider.ts`) pada tabel model.
   - Hapus `selectedFeatureId` dari dependensi `useCallback` `loadData` agar pindah fitur tidak melakukan kueri ulang DB yang tidak perlu.
3. **`[ADM-20]`–`[ADM-25]` Hygiene, Cluv Tokens, WCAG, WIB & Modularisasi `<= 300` Baris:** Tambahkan `.limit()` eksplisit di semua kueri, bungkus error dengan `sanitizeAdminError`, ganti seluruh `82` inline `style={{}}` (`59` Models + `23` Prompts), `#ffffff` di `admin-prompts.css`, dan `animate-spin` menjadi `cluv-animate-spin`, perbaiki `htmlFor`/`id` label dan tanggal WIB (`formatWibBriefDate`), serta pecah semua `.ts`/`.tsx` ke batas ketat `<= 300` baris.

## Bukti
- [`src/pages/admin/AdminModelsPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminModelsPage.tsx) (`704` baris, `59` inline `style={{}}`, menyertakan `'openai'`, menimpa `parameters` `{ temperature: 0.3, max_tokens: 8192 }`, membolehkan hapus `thinking_budget = 0`, tidak mengecek `.error` pada `Promise.all`).
- [`src/pages/admin/AdminPromptsPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminPromptsPage.tsx) (`375` baris, `23` inline `style={{}}`, re-fetch pada tiap klik fitur, tidak mengecek `.error` pada `Promise.all`, mencantumkan `universal_ai`).
- [`src/styles/admin-prompts.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/admin-prompts.css#L99) (`#ffffff` literal).

## Tindakan yang disarankan
1. Bersihkan `#hex` & perluas kelas token Cluv di `src/styles/admin-models.css` dan `src/styles/admin-prompts.css`.
2. Modularisasi `AdminModelsPage` menjadi `src/components/admin/models/{types,modelPresets,modelsService}.ts`, `src/hooks/useAdminModels.ts`, `src/components/admin/models/{ModelTestResultBanner,ModelConfigsTable,ModelConfigForm}.tsx`, dan `AdminModelsPage.tsx` (`<= 125` baris).
3. Modularisasi `AdminPromptsPage` menjadi `src/components/admin/prompts/{types,promptsService}.ts`, `src/hooks/useAdminPrompts.ts`, `src/components/admin/prompts/{PromptFeatureSidebar,PromptEditorPanel}.tsx`, dan `AdminPromptsPage.tsx` (`<= 105` baris).
4. Verifikasi seluruh 14 berkas `.ts`/`.tsx` Batch 6E-1 `<= 300` baris, `0` anti-pattern, `oxlint`, dan `npm run build`.

## Di luar cakupan
- Tidak menyentuh Batch 6E-2 (`AdminLogsPage`, `AdminAuditLogsPage`, `AdminSystemHealthPage`), Batch 6F, migrasi SQL, maupun Edge Functions.

## Kriteria selesai
1. Seluruh 14 berkas `.ts`/`.tsx` Batch 6E-1 berukuran `<= 300` baris dengan `0` `: any`/`as any`, `0` inline `style={{}}`, `0` `alert()`/`window.alert()`, `0` `<style>`, `0` standalone `animate-spin`, dan `0` `#hex` (termasuk `admin-models.css` & `admin-prompts.css`).
2. `npm run lint` mengembalikan `0 warnings, 0 errors` dan `npm run build` selesai kode `0`.
3. `git status --short` hanya berisi allowlist Batch 6E-1 dan dibiarkan uncommitted untuk review pengguna.

## Disetujui user
ya (persetujuan commit Batch 6D-2 & eksekusi Batch 6E-1)
