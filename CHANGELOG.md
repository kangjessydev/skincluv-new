# Changelog

Semua perubahan tercatat, keputusan, dan penanganan insiden/kesalahan pada proyek Skincluv dicatat di sini untuk mencegah amnesia AI dan regresi.

Format mengacu pada [Keep a Changelog](https://keepachangelog.com/id/1.0.0/).

---

## [Unreleased] - 2026-12-12

### Ditambahkan & Diperbaiki
- **Pembaruan Sistem Tim Peran KruAI (`v0.2.1` → `v0.3.0`)**:
  - Memperbarui [`.agents/`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/.agents/.kruai-meta.json) via `npx kruai update --force --full --with-hooks` sehingga seluruh 13 peran spesialis aktif (menambah `role-security`, `role-tester`, `role-simplifier`, `role-research`) serta memasang standalone skill [`strict-qa-reviewer`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/.agents/skills/strict-qa-reviewer/SKILL.md).
  - Mempertahankan aset kustom Skincluv (`AGENTS.md`, `diskusikan`, `skincluv-frontend`, `role-mobile`, `.agents/rules/design.md`) dan mendaftarkan ulang `role-mobile` pada bagian *Custom Project Tools* di [`.agents/roster.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/.agents/roster.md).
  - Memasang [`.agents/hooks.json`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/.agents/hooks.json) dengan guard `kruai-destructive-command-guard` dan `kruai-readonly-trust-boundary` diaktifkan (`enabled: true`) untuk sesi audit.
- **Audit & Hardening Database Fase 1 — Batch 1A & 1B (`Brief 028`)**:
  - **`supabase/migrations/20240001000093_phase1_security_and_integrity_hardening.sql`**:
    - Memperbaiki crash runtime `admin_adjust_user_coins` (`DB-01`: kolom aktual `coin_transactions` + cek eksistensi user) dan `track_profile_completion` (`DB-02`: membaca `skin_type` dari `skin_profiles`).
    - Menambahkan policy RLS `DELETE` pemilik pada `user_clinical_memories` (`SEC-01`, UU PDP / Invarian 4) dan `ingredient_scans` (`DB-07`).
    - Memperketat state transition (`UNPAID -> PAID`), NULL `user_id` guard (Invarian 20), dan kalkulasi prorata dinamis dari `subscription_tiers` pada `process_tripay_payment` (`SEC-02`), serta memperluas `CHECK` status `tripay_invoices` (`UNPAID|PAID|FAILED|REFUND|EXPIRED`).
    - Memperbaiki kompatibilitas replay `chat_sessions` (`updated_at`, `last_activity`) dan membatasi RLS `chat_messages` terhadap kepemilikan `chat_sessions` (`DB-03`).
    - Mencegah eskalasi `super_admin` di `admin_set_user_role` (`SEC-04`), mengamankan `deduct_quota` (`SET search_path`, owner/expiry check, blokir limit `0` pada `SEC-06`), menyelaraskan fail-closed consent di `get_face_scan_chat_context` (`SEC-07`), menambah `ON DELETE SET NULL` pada `tripay_invoices.settled_by` + audit log pada manual settlement (`DB-04`), menormalkan timezone misi ke WIB (`Asia/Jakarta`) & copy Invarian 19/23 pada `claim_mission`, `record_mission_progress`, `track_daily_login`, `get_user_dashboard_summary`, dan `skincluv_handbook` (`DB-06`, `DB-11`), serta menambah 11 indeks FK prioritas (`DB-10`).
  - **Kontrak & Tipe TypeScript (`Batch 1B`)**:
    - Membuat [`docs/contract/database-schema.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/contract/database-schema.md) sebagai sumber kebenaran tunggal skema database (43 tabel, 2 views, 34 non-trigger RPC).
    - Menyelaraskan [`src/types/database.types.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/types/database.types.ts) (menambah 6 tabel, 6 RPC, 8 kolom drift, `tripay_invoices.user_id` nullable, & `record_mission_progress` 4-argumen) serta [`src/types/database.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/types/database.ts) (`AiProvider`, `FeatureSlug`, 7 interface terdampak, & 8 interface tabel/view baru).
- **Hardening Edge Functions & Modularisasi Shared Fase 2 Batch 2A (`Brief 030`)**:
  - **[`supabase/config.toml`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/config.toml)**: Mendeklarasikan 5 fungsi aktif (`invoke-ai`, `tripay-invoice`, `tripay-check-status`, `admin-set-api-key` dengan `verify_jwt = true`, serta `tripay-webhook` dengan `verify_jwt = false`).
  - **[`supabase/functions/_shared/cors.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/_shared/cors.ts)**: Menambahkan allowlist origin dinamis `getCorsHeaders(req)` + `Vary: Origin` serta `resolveSafeWebOrigin(req, allowLocalhost)` anti open-redirect (mempertahankan `corsHeaders` bertanda deprecated sementara khusus untuk `invoke-ai` hingga Batch 2B).
  - **[`tripay-invoice`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/tripay-invoice/index.ts), [`tripay-webhook`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/tripay-webhook/index.ts), & [`tripay-check-status`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/tripay-check-status/index.ts)**: Memeriksa error `upsert` `tripay_invoices` (`[BE-E01]`), mencegah false-positive `PAID`/`is_paid=true` saat fallback settlement gagal (`SETTLEMENT_PENDING`, `[BE-E02]`), menghapus fallback harga hardcoded & memfilter `is_active = true`, verifikasi HMAC-SHA256 constant-time (`crypto.subtle.verify`) + cek `X-Callback-Event: payment_status`, sinkronisasi status `EXPIRED`/`FAILED`/`REFUND`, timeout 15 detik, serta proyeksi DTO `tripay_detail`.
  - **[`admin-set-api-key`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/admin-set-api-key/index.ts)**: Memperketat otorisasi ke `has_role('tech_lead')`, allowlist `secret_name` & `provider`, sanitasi pesan error, dan audit log wajib ke `admin_audit_logs`.
  - **Modularisasi `_shared/aiProviders` & `_shared/searchProvider` (`≤ 240` baris/berkas)**: Memecah menjadi [`aiTypes.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/_shared/aiTypes.ts), [`aiPricing.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/_shared/aiPricing.ts), [`geminiProvider.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/_shared/geminiProvider.ts) (key lewat header `x-goog-api-key`, status `504` saat timeout), [`aiProviders.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/_shared/aiProviders.ts) (timeout & `AiProviderError` untuk Claude/Groq), [`searchQuery.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/_shared/searchQuery.ts), dan [`searchProvider.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/_shared/searchProvider.ts) (SHA-256 `hashQuery`, timeout 8 detik, dan `saveToCache` dalam `EdgeRuntime.waitUntil`).
  - **Kontrak API (`Single Source of Truth`)**: Membuat [`docs/contract/api-specs.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/contract/api-specs.md).
- **Hardening & Modularisasi `invoke-ai` + Migration 094 Fase 2 Batch 2B (`Brief 031`)**:
  - **[`supabase/migrations/20240001000094_phase2b_ai_idempotency_and_rate_limit.sql`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000094_phase2b_ai_idempotency_and_rate_limit.sql)**: Memasang unique partial index `uq_coin_transactions_user_ref_ai_usage`, memperkeras `deduct_coins` agar mengunci baris saldo lalu menolak replay `reference_id` dengan SQLSTATE `23505 DUPLICATE_OPERATION_REF` (`[SEC-E01]`), memvalidasi eksistensi potongan `ai_usage` pada `rollback_deduction`, serta menambahkan RPC atomik `consume_rate_limit` berbasis `pg_advisory_xact_lock` (`[BE-E10]`).
  - **Modularisasi `invoke-ai` (`2.169` baris monolith → 16 modul terfokus `88–297` baris)**: Memecah [`supabase/functions/invoke-ai/index.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/index.ts) (`205` baris) beserta [`types.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/types.ts), [`validation.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/validation.ts), [`billing.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/billing.ts), [`faceCache.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/faceCache.ts), [`promptBuilder.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/promptBuilder.ts), [`execution.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/execution.ts), [`temporalParser.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/temporalParser.ts), [`chatbotContext.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/chatbotContext.ts), [`clinicalRules.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/clinicalRules.ts), [`productMatcher.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/productMatcher.ts), [`facePostProcess.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/facePostProcess.ts), [`ingredientPostProcess.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/ingredientPostProcess.ts), [`attachments.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/attachments.ts), [`ingredientEnrichment.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/ingredientEnrichment.ts), dan [`backgroundJobs.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/backgroundJobs.ts) — sekaligus mengenolkan `10` error TypeScript (`[BE-E09]`).
  - **Penutupan Celah Keamanan & Kepatuhan (`[SEC-E01]`–`[BE-E13]`)**: Menutup replay `idempotency_key` (`409 AI_OPERATION_DUPLICATE`) & `402 INSUFFICIENT_CREDITS`; memverifikasi kepemilikan `chat_sessions` + jumlah pesan sisi server pada `generateSessionSummary` (`[SEC-E02]`); melempar error di `rollbackDeduction` (`[BE-E03]`); membatasi `feature_slug` & `input_context` ketat tanpa crash `.slice()` multimodal (`[SEC-E04]`); menjaga `skincare_ingredients.is_verified` via lookup case-insensitive + `ignoreDuplicates: true` (`[BE-E05]`); mencegah salah kirim kunci API lintas-provider (`[BE-E06]`); menyelaraskan Invarian #4 (`hasMemoryConsent`) & Invarian #19 (hapus diksi terlarang `diagnosis`/`medis`/`klinis`/`dermatologis`) (`[COMP-E01]`); serta memperbaiki bug string kosong `productMatcher`, filter `danger_combos` fail-closed (`[BE-E10]`), precedence `ALWAYS_SAFE_NEUTRAL` (`[BE-E13]`), dan edge case attachment (`[BE-E11]`).
  - **Sinkronisasi Tipe & Kontrak**: Menambahkan signature RPC `consume_rate_limit` ke [`src/types/database.types.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/types/database.types.ts) serta memperbarui [`docs/contract/database-schema.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/contract/database-schema.md) dan [`docs/contract/api-specs.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/contract/api-specs.md).
- **Hardening Frontend Infra, Auth/PKCE, Privacy Cache/Logout & Core Hooks Fase 3 Batch 3A (`Brief 033`)**:
  - **[`AuthCallbackPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/auth/AuthCallbackPage.tsx), [`LoginPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/auth/LoginPage.tsx), & [`RegisterPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/auth/RegisterPage.tsx) (`[FE-01]`)**: Menangkap parameter callback (`code`, `token_hash`, `type`, `next`) via `useRef`, menyelesaikan `getSession()` / `exchangeCodeForSession(code)` / `verifyOtp(...)`, lalu mengeksekusi `history.replaceState` di blok `finally` dan mewajibkan `activeSession !== null` sebelum status sukses, serta menyatukan callback OAuth & signup ke `/auth/callback` (Invarian 21) dengan sanitasi `next` anti open-redirect.
  - **[`vite.config.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/vite.config.ts), [`authStore.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/store/authStore.ts), & [`AppLayout.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/AppLayout.tsx) (`[FE-02]`, `[FE-19]`)**: Mengaktifkan `cleanupOutdatedCaches: true`, menambahkan `clearClientSessionArtifacts()` + `useAuthStore.persist.clearStorage()` untuk menyapu sisa `supabase-cache`, `skincluv-auth`, dan key `skincluv_read_notifs_*` saat logout maupun event `SIGNED_OUT`.
  - **[`tsconfig.node.json`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tsconfig.node.json) (`[FE-14]`)**: Mengganti `"composite"` + `"emitDeclarationOnly"` ke `"noEmit": true` sehingga `npm run build` tidak lagi mengeluarkan berkas untracked `vite.config.d.ts`.
  - **[`useAuthInit.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useAuthInit.ts) (`[FE-06]`)**: Memusatkan inisialisasi pada listener tunggal `onAuthStateChange`, menahan loading screen & `track_daily_login` agar tidak berulang saat `TOKEN_REFRESHED` atau hidrasi paralel, memakai `Promise.allSettled` dengan sequence guard, serta mencegah *Zombie Pass* via filter `expires_at > now()`.
  - **[`useInvokeAI.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useInvokeAI.ts) & [`invokeAiHelpers.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/invokeAiHelpers.ts) (`[FE-03]`, `[FE-15]`)**: Memperbaiki crash `TypeError` (`.toLowerCase()` pada objek `AIErrorDTO.error` RFC 021), menyatukan `humanizeAiErrorMessage()`, memodularisasi helper DTO & JSON (`339` → `212` + `176` baris), serta menambah error handler pada refresh saldo Credits.
  - **[`useNotifications.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useNotifications.ts) & [`notificationBuilders.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/notificationBuilders.ts) (`[FE-04]`, `[FE-15]`)**: Menyelaraskan reset misi harian ke zona waktu server WIB (`Asia/Jakarta`), memparalelkan 4 query DB, dan memecah builder ke modul terpisah (`415` → `148` + `287` baris).
- **Hardening Core UI, Cropper P0, RBAC Admin Granular, Halaman Auth, Markdown & Vision Utils Fase 3 Batch 3B-1 (`Brief 034`)**:
  - **[`SkinRegionCropper.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/SkinRegionCropper.tsx) & [`ui-components.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/ui-components.css) (`[FE-05]` P0)**: Mengatasi ref deadlock `<canvas ref={canvasRef}>` dengan me-mount canvas selalu saat `sanitized` valid memakai `.crop-canvas.is-hidden`, mereset `cropSuccess` di awal `useEffect`, serta menambah dukungan keyboard `Enter`/`Space` bila `onClick` aktif.
  - **[`ErrorBoundary.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/ErrorBoundary.tsx), [`CoinConfirmModal.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/CoinConfirmModal.tsx), [`scan-modals.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/scan-modals.css), & [`Toast.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/Toast.tsx) (`[FE-11]`, `[FE-12]`, `[FE-20]`)**: Membatasi `<pre className="error-details">` ke `import.meta.env.DEV`, memigrasikan tombol `.btn*` ke `.cluv-btn`, mengarahkan rute upgrade dari `/pricing` ke `/paket`, serta mengandalkan `setTimeout` di `useEffect` `Toast.tsx` agar auto-dismiss tetap berjalan di mode `prefers-reduced-motion: reduce`.
  - **[`AdminRoute.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/AdminRoute.tsx), [`App.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/App.tsx), [`AdminLayout.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/AdminLayout.tsx), & [`admin-responsive.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/admin-responsive.css) (`[FE-07]`, `[FE-16]`)**: Menerapkan RBAC granular (`roleGroup`: `business`, `users`, `config`, `ai_hub`, `governance`) pada seluruh sub-rute `/admin/*`, melindungi `/design-system` & `/docs` pada build produksi (`!DEV`), mengarahkan link kembali admin ke `/dashboard`, dan menghapus inline style tata letak di `AdminLayout.tsx`.
  - **[`ResetPasswordPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/auth/ResetPasswordPage.tsx), [`ForgotPasswordPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/auth/ForgotPasswordPage.tsx), [`RegisterPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/auth/RegisterPage.tsx), & [`LoginPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/auth/LoginPage.tsx) (`[FE-08]`)**: Menutup form reset password saat sesi recovery invalid, membersihkan timer saat unmount, menormalkan pendaftaran duplikat anti-*user enumeration*, serta melengkapi pasangan `htmlFor`/`id` dan `autoComplete`.
  - **[`FormattedMarkdown.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/FormattedMarkdown.tsx), [`imageQualityValidator.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/imageQualityValidator.ts), & [`faceLandmarkDetector.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/faceLandmarkDetector.ts) (`[FE-09]`, `[FE-10]`)**: Mendukung rendering aman tautan `[label](url)` (hanya path internal atau `https://`, anti-`javascript:`/`data:`), menutup kebocoran `URL.createObjectURL` dengan `URL.revokeObjectURL`, dan mereset `initPromise = null` saat inisialisasi MediaPipe gagal.

### Dihapus & Alasan
- **Pemaparan detail `error.toString()` di produksi ([`ErrorBoundary.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/ErrorBoundary.tsx)), form aktif tanpa sesi recovery ([`ResetPasswordPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/auth/ResetPasswordPage.tsx)), ketergantungan tunggal `onAnimationEnd` ([`Toast.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/Toast.tsx)), & akses publik `/design-system` di produksi ([`App.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/App.tsx)):** Dibatasi/dihapus agar error stack internal tidak bocor di produksi (`[FE-11]`), user tidak menginput sandi pada sesi invalid (`[FE-08]`), notifikasi toast tidak macet pada `prefers-reduced-motion: reduce` (`[FE-12]`), dan portal design system terlindungi guard `config` di build produksi (`[FE-07]`).
- **Aturan caching Workbox `supabase-cache` ([`vite.config.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/vite.config.ts)):** Dihapus total untuk mencegah Cache Storage Service Worker menyimpan respons REST/RPC/auth Supabase terautentikasi selama 1 jam (`[FE-02]`, kepatuhan UU PDP No. 27/2022 & isolasi perangkat bersama).
- **6 notifikasi dummy hardcoded `sampleFeedList` ([`src/hooks/useNotifications.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useNotifications.ts)):** Dihapus seluruhnya karena melanggar Standar Produksi #7 (*zero dummy mock*), menyisipkan klaim palsu (*"kuota scan tak terbatas"*), serta melanggar Invarian 19 (*"Dermatologi"*, *"klinis"*) (`[FE-04]`).
- **Emisi deklarasi Node build (`composite` & `emitDeclarationOnly` di [`tsconfig.node.json`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tsconfig.node.json)) dan panggilan ganda `getSession()` di [`useAuthInit.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useAuthInit.ts):** Dihapus agar `npm run build` bebas berkas sampah `vite.config.d.ts` (`[FE-14]`) dan menghindari *double hydration* paralel (`[FE-06]`).
- **Konstanta CORS wildcard statis `corsHeaders` ([`supabase/functions/_shared/cors.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/_shared/cors.ts)):** Dihapus karena seluruh 5 Edge Function aktif kini memakai `getCorsHeaders(req)` / `handleCors(req)` berbasis allowlist origin (`[SEC-E08]`).
- **Spread `input_context` mentah ke template prompt & pembiaran replay No-Op di `deduct_coins` (`invoke-ai` & `Migration 094`):** Dihapus karena membuka celah prompt injection atas field terpercaya DB (`[SEC-E04]`) serta eksploitasi AI gratis + refund ganda lewat replay `idempotency_key` (`[SEC-E01]`).
- **Blok konfigurasi mati `[functions.xendit-invoice]` (`supabase/config.toml`):** Dihapus karena endpoint `xendit-invoice` sudah lama pensiun dan keberadaannya menggantikan deklarasi wajib 5 Edge Function aktif (termasuk `tripay-webhook` dengan `verify_jwt = false`).
- **Ekstraktor kata berhuruf kapital bebas di `extractSkincareEntities` (`_shared/searchQuery.ts`):** Dihapus demi kepatuhan UU PDP & Invarian #5 karena pola regex `/\b[A-Z][a-zA-Z0-9-]{2,}\b/g` berisiko membocorkan nama pengguna, dokter, klinik, atau kota dari riwayat chat ke API pencarian pihak ketiga; diganti murni dengan whitelist terkurasi `KNOWN_SKINCARE_ENTITIES`.
- **`dashboard-asisten-perawatan-kulit.zip` (root repo):** Dihapus via `git rm` karena merupakan arsip mockup awal yang sudah usang dan melanggar aturan `.gitignore` (`*.zip`).
- **`kerja hari ini/` (root repo):** Dipindahkan ke [`docs/archive/legacy-notes/`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/archive/legacy-notes) untuk merapikan root repositori tanpa menghilangkan catatan kerja historis.
- **Trigger & Overload Redundan serta Policy RLS Berisiko (`Migration 093`):**
  - Menghapus trigger duplikat pra-`090` (`prompt_versions_single_active`, `model_configs_single_active`, `enforce_single_active_prompt()`, `enforce_single_active_model()`) untuk mencegah eksekusi ganda `BEFORE INSERT/UPDATE`.
  - Menghapus overload lama `record_mission_progress(uuid, text, integer)` (dari `023`) yang tidak lagi dipakai dan berpotensi membypass idempotency 4-argumen (`054`).
  - Menghapus policy `ai_logs_update_feedback` (`ai_request_logs` — digantikan tabel `ai_feedback` & RPC `record_ai_feedback`), `market_corr_select` (`market_skin_product_correlations` — bypass guard `is_admin()`), `prompt_versions_select_all`, dan `model_configs_select_all` (diganti akses baca khusus `is_admin()` karena 0 halaman non-admin mengaksesnya).

## [Unreleased] - 2026-12-07

### Ditambahkan & Diperbaiki
- **Query Guard Anti-OOM & Dukungan Keyboard `Escape` Modal Panel Admin (`Brief 016` / Fase 1A)**:
  - **`src/pages/admin/AdminFinancialsPage.tsx`**: Menambahkan jendela tanggal adaptif `queryWindow` (mencakup periode aktif, periode pembanding MoM, serta buffer burn rate 30 hari & tanggal pembayaran invoice) plus *safety cap* `.limit(2000)` pada `ai_request_logs` dan `.limit(1000)` pada `tripay_invoices`, disertai banner peringatan `.cluv-alert.is-warning.is-compact` jika batas tercapai tanpa mengubah kalkulasi WAC (`provider_balances` & `provider_deposits`). Menambahkan listener `Escape` untuk modal Topup, Vendor, dan Hapus Deposit.
  - **`src/pages/admin/AdminUsersPage.tsx`**: Menambahkan paginasi `.limit(200)` + muat bertahap pada `profiles`, membatasi pengambilan `active_subscriptions`, `coin_balances`, dan `user_roles` per chunk `user_id` (`.in('user_id', ids)` dengan ukuran chunk 100), footer kontrol Cluv, dan listener `Escape` untuk modal Adjust Credit, Role, serta CS Summary.
  - **`src/pages/admin/AdminTransactionsPage.tsx`**: Menambahkan paginasi `.limit(200)` + muat bertahap pada `tripay_invoices` dengan footer kontrol Cluv dan listener `Escape` untuk modal Detail Invoice, konfirmasi Settle, serta Create Manual Pass.
- **Istilah Kanonikal AI Credits & Aksesibilitas Modal (`Brief 017` / Fase 1B — menutup `Handoff 014`)**:
  - **`src/pages/app/DashboardPage.tsx`**: Memperbarui label deskripsi menu riwayat kredit menjadi `"Mutasi saldo AI Credits masuk & terpakai"` sesuai Invarian 23.
  - **`src/pages/app/AppFaqPage.tsx`**: Membersihkan istilah `"Koin"` / `"saldo koin permanen"` pada pertanyaan dan jawaban FAQ item `cred-1` menjadi `"AI Credits"` sambil mempertahankan keyword pencarian `'koin'` pada metadata `tags`.
  - **`src/components/ui/CoinConfirmModal.tsx`**: Menambahkan listener keyboard `Escape` (`onCancel`) serta atribut aksesibilitas `role="dialog"` dan `aria-modal="true"`.
- **Konsistensi SDK Edge Function & Proteksi `EdgeRuntime.waitUntil` (`Brief 018` / Fase 2 — menutup `Handoff 015`)**:
  - **`src/pages/admin/AdminModelsPage.tsx`**: Merefaktor 2 pemanggilan raw `fetch` ke `admin-set-api-key` (`test_connection` dan simpan Vault secret) menjadi SDK resmi `supabase.functions.invoke('admin-set-api-key', { body: ... })` dengan helper `extractFunctionErrorMessage` untuk membaca detail error JSON.
  - **`supabase/functions/invoke-ai/index.ts`**: Menambahkan helper `scheduleBackground()` berbasis `EdgeRuntime.waitUntil` dan membungkus seluruh operasi background *fire-and-forget* (`rate_limit_log` insert + cleanup delete, RPC `record_mission_progress`, dan RPC `ingest_ingredient_scan_knowledge`), serta menyelaraskan 3 pemanggilan `waitUntil` eksisting (`enrichPromise`, `memPromise`, `summaryPromise`).
- **Proteksi `EdgeRuntime.waitUntil` Cache Search (`Brief 021` / Fase A — menutup `Handoff 020`)**:
  - **`supabase/functions/_shared/searchProvider.ts`**: Membungkus pembaruan `hit_count` tabel `skincluv_knowledge_cache` pada `fetchFromCache` dengan `EdgeRuntime.waitUntil` serta logging `console.warn` untuk error PostgREST maupun promise rejection.
- **Istilah Kanonikal Publik & Aksesibilitas Drawer Chatbot (`Brief 022` / Fase B)**:
  - **`src/pages/public/DownloadPage.tsx`** & **`src/pages/public/TermsPage.tsx`**: Mengganti 2 sisa istilah `"koin"` / `"saldo koin"` di halaman publik menjadi `"AI Credits"` / `"saldo AI Credits"` sesuai Invarian 23.
  - **`src/pages/app/ChatbotPage.tsx`**: Menambahkan listener keyboard `Escape` serta atribut aksesibilitas `role="dialog"`, `aria-modal="true"`, dan `aria-label` pada kedua drawer (`Memori Percakapan & Hak Privasi` dan `Riwayat Percakapan`).
- **Akurasi KPI Exact Count Admin (`Brief 023` / Fase C)**:
  - **`src/pages/admin/AdminUsersPage.tsx`** & **`src/pages/admin/AdminTransactionsPage.tsx`**: Menghubungkan KPI total (`Total Pengguna` & `Total Invoice`) ke exact count database (`totalUsersCount` & `totalInvoicesCount`), memisahkan pembagi kalkulasi sampel (`loadedUsers` & `loadedTotal`), menerapkan `.cluv-tabular-nums`, dan menampilkan keterangan sampel transparan saat data melebihi batas paginasi.
- **Aksesibilitas Modal Admin Batch 1 (`Brief 024` / Fase D)**:
  - **`src/pages/admin/AdminAuditLogsPage.tsx`**, **`src/pages/admin/AdminHandbookPage.tsx`**, & **`src/pages/admin/AdminKnowledgeBasePage.tsx`**: Menambahkan listener keyboard `Escape` (dengan guard `isSaving` dan urutan prioritas modal hapus sebelum edit pada `AdminHandbookPage`) serta atribut `role="dialog"`, `aria-modal="true"`, dan `aria-label`.
- **Aksesibilitas Modal Admin Batch 2 (`Brief 025` / Fase E)**:
  - **`src/pages/admin/AdminLogsPage.tsx`**, **`src/pages/admin/AdminPricingPage.tsx`**, & **`src/pages/admin/AdminProductFormulasPage.tsx`**: Menambahkan listener keyboard `Escape` (dengan guard `!isSavingBullets` pada `AdminPricingPage`), atribut `role="dialog"`, `aria-modal="true"`, dan `aria-label` pada seluruh kotak modal, serta `aria-label="Tutup modal"` pada tombol tutup modal `AdminPricingPage`.
- **Aksesibilitas Modal Admin Batch 3 (`Brief 026` / Fase F — menutup `Handoff 019`)**:
  - **`src/pages/admin/AdminTrainingDatasetsPage.tsx`**: Menambahkan listener keyboard `Escape` untuk menutup modal detail/kurasi dataset (`selectedDataset`) serta atribut `role="dialog"`, `aria-modal="true"`, dan `aria-label="Detail Sampel Data Training AI"` pada kotak modal.

## [Unreleased] - 2026-11-10

### Ditambahkan
- **Eksklusivitas Model & Prompt di Level Database (`supabase/migrations/20240001000090_enforce_atomic_single_active_model_and_prompt.sql`)**:
  - Menambahkan trigger PostgreSQL atomik `trg_enforce_single_active_model_config` dan `trg_enforce_single_active_prompt_version` yang secara otomatis menonaktifkan konfigurasi lama saat model/prompt baru diaktifkan per fitur. Mencegah kondisi multi-aktif / split-brain.
  - Menambahkan fail-safe `.order('created_at', { ascending: false }).limit(1).maybeSingle()` pada `supabase/functions/invoke-ai/index.ts`.
- **Aktivasi Ground Truth 98 Kamus Bahan Kosmetik (`supabase/migrations/20240001000091_verify_catalog_skincare_ingredients.sql`)**:
  - Mengaktifkan status `is_verified = true` pada seluruh 98 entri bahan kosmetik terkurasi di `public.skincare_ingredients` pada database DEV dan PROD, sehingga RAG Chatbot dan pengayaan Scan Komposisi langsung menggunakan data parameter ilmiah resmi (rating keamanan, indeks komedogenik, kontraindikasi).
- **Katalog Produk Rekomendasi Terverifikasi (`supabase/migrations/20240001000092_seed_initial_recommended_products.sql`)**:
  - Memasukkan 8 produk skincare populer Indonesia (Somethinc, Skintific, Avoskin, Wardah, True to Skin, Glad2Glow, Azarine) dengan pemetaan bahan aktif dan tipe kulit ke dalam tabel `public.products` untuk mendukung pencocokan produk hasil Scan Wajah AI dan inventori di `/admin/products`.
- **Injeksi Universal Handbook & Pemisahan Konteks Publik AI (`supabase/functions/invoke-ai/index.ts`)**:
  - Menambahkan pendeteksi kata kunci aplikasi (`isAppRelevant`: `skincluv`, `paket`, `langganan`, `misi`, `kredit`, dll) dan melepaskan injeksi buku panduan resmi (`skincluv_handbook`) dari penjepit consent data biometrik privat. Handbook resmi admin kini selalu diinjeksikan untuk membasmi halusinasi fitur.
- **Rute Alias Navigasi Admin (`src/App.tsx`)**:
  - Menambahkan redirect otomatis untuk rute `/admin/handbook`, `/admin/knowledge-base`, dan `/admin/product-formulas` ke rute kanonikal `/admin/knowledge/*`.

## [Unreleased] - 2026-11-09

### Ditambahkan
- **Perbaikan Styling Halaman `/admin/logs` & Primitif Cluv Admin (`AdminLogsPage.tsx`, `admin-logs.css`, `stats.css`, `badges.css`, `modals.css`, `admin-responsive.css`, `tokens.css`)**:
  - Menambahkan definisi CSS yang hilang untuk `.cluv-stat-icon-wrap`, `.cluv-stat-value`, `.cluv-badge` status (`is-success`, `is-warning`, `is-danger`, `is-neutral`, `is-blue`), serta modal dialog (`.cluv-modal-content`, `.cluv-modal-subtitle`, `.cluv-modal-close-btn`).
  - Memperbaiki spesifisitas `.cluv-card.alogs-filter-card` (`flex-direction: row`) dan `.cluv-card.alogs-table-card` (`padding: 0`) serta jarak vertikal antar blok di `.admin-page-container` (`gap: 20px`).
- **Hardening Keamanan & Routing SPA Cloudflare Pages (`public/_headers`, `public/_redirects`)**:
  - Menambahkan `public/_headers` (CSP ketat, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, HSTS, Permissions-Policy kamera, dan cache immutable aset) serta `public/_redirects` (`/* /index.html 200`) untuk menjamin paritas keamanan 100% antara hosting Production di **Cloudflare Pages** dan hosting Development di **Vercel** (`vercel.json`).
- **Sinkronisasi 98 Kamus Bahan Kosmetik (`skincare_ingredients`) DEV → PROD (`supabase/migrations/20240001000089_sync_skincare_ingredients_catalog.sql`)**:
  - Menyalin seluruh 98 entri kamus bahan kosmetik hasil scan & pengayaan dari database DEV (`gapctakvmorjafqxaqjk`) ke database PROD (`vxyyediuoyxbozbizswi`) secara idempoten (`ON CONFLICT (canonical_name) DO UPDATE`).
- **Penyatuan Seluruh Fitur AI ke Google Gemini Free Tier (`gemini-3.5-flash`) & Reset Seed Riset Pasar (`supabase/migrations/20240001000088_switch_all_models_to_gemini_and_clear_seed_correlations.sql`)**:
  - Mengalihkan konfigurasi model aktif untuk seluruh 4 fitur AI (`chatbot`, `face_analysis`, `face_validation`, `ingredient_scan`) ke `google` (`gemini-3.5-flash` dengan `gemini_api_key`) untuk memudahkan verifikasi pemakaian token tunggal di Google AI Studio Dashboard.
  - Menyimpan tetap baris konfigurasi model Groq (`qwen/qwen3.8-27b`) dengan status `is_active = false` (tidak dihapus) agar dapat diaktifkan kembali kapan saja lewat `/admin/models`.
- **Akuntansi Token Penuh Google AI Studio & Logging Background Gemini (`_shared/aiProviders.ts`, `invoke-ai/index.ts`, `admin-set-api-key/index.ts`)**:
  - Mengikutsertakan `thoughtsTokenCount` (token penalaran/thinking Gemini) ke dalam `outputTokens` dan `tokensUsed` (`totalTokenCount`) serta mengembalikan `modelUsed` aktual saat terjadi failover model.
  - Menyelaraskan tarif `MODEL_TOKEN_RATES` keluarga Gemini Flash ke tarif resmi Google AI Studio Paid Tier 1 (`$0.30 / 1M input`, `$2.50 / 1M output + thinking`).
  - Mencatat seluruh panggilan Gemini background (`enrichMissingIngredientsWithGemini`, `extractMemoryWithAi`, `generateSessionSummary`, dan `admin-set-api-key` `test_connection`) ke dalam tabel `public.ai_request_logs`.
- **Hardening Keamanan Zero-Trust RPC, View `security_invoker`, & Tabel Kontak (`supabase/migrations/20240001000087_rpc_security_and_provider_balance_hardening.sql`)**:
  - Mencabut izin eksekusi `PUBLIC`, `anon`, dan `authenticated` pada 7 prosedur `SECURITY DEFINER` internal (`process_tripay_payment`, `rollback_deduction`, `deduct_coins`, `deduct_quota`, `ingest_ingredient_scan_knowledge`, `record_formula_cache_hit`, `record_market_correlation`) sehingga hanya dapat dieksekusi oleh `service_role`.
  - Mencabut izin `anon` pada seluruh RPC `SECURITY DEFINER` khusus pengguna terautentikasi dan menambahkan pengecekan `public.is_admin()` pada `get_market_correlations`.
  - Mengaktifkan `security_invoker = true` pada view `public.provider_balances` dan `public.active_subscriptions` serta membatasi perhitungan biaya `provider_balances` hanya pada log `status = 'success'` sejak tanggal deposit pertama (`created_at >= first_deposited_at`).
  - Menambahkan tabel `public.contact_messages` ber-RLS untuk menyimpan pesan dari halaman publik `/contact`.
- **Pembersihan Data Dummy Statis di App, Admin, & Halaman Kontak (`DashboardPage.tsx`, `MissionsPage.tsx`, `ContactPage.tsx`, `AdminFinancialsPage.tsx`)**:
  - Mengganti suhu/UV palsu di `DashboardPage.tsx` dengan *Panduan Ritme Kulit Harian* berbasis waktu nyata.
  - Menghapus fallback dummy `387 Credits` dan streak harian hardcoded (`H1/H2`) di `MissionsPage.tsx`, menggantinya dengan perhitungan streak klaim `daily_login` berurutan dari database.
  - Menghubungkan formulir `ContactPage.tsx` ke tabel `public.contact_messages` di Supabase.
  - Menyelaraskan simulator harga Pro Club (`Rp 49.000`) dan label efisiensi biaya per credit di `AdminFinancialsPage.tsx`.

### Dihapus & Alasan
- **Pemaparan detail `error.toString()` di produksi ([`ErrorBoundary.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/ErrorBoundary.tsx)), form aktif tanpa sesi recovery ([`ResetPasswordPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/auth/ResetPasswordPage.tsx)), ketergantungan tunggal `onAnimationEnd` ([`Toast.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/Toast.tsx)), & akses publik `/design-system` di produksi ([`App.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/App.tsx)):** Dibatasi/dihapus agar error stack internal tidak bocor di produksi (`[FE-11]`), user tidak menginput sandi pada sesi invalid (`[FE-08]`), notifikasi toast tidak macet pada `prefers-reduced-motion: reduce` (`[FE-12]`), dan portal design system terlindungi guard `config` di build produksi (`[FE-07]`).
- **Aturan caching Workbox `supabase-cache` ([`vite.config.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/vite.config.ts)):** Dihapus total untuk mencegah Cache Storage Service Worker menyimpan respons REST/RPC/auth Supabase terautentikasi selama 1 jam (`[FE-02]`, kepatuhan UU PDP No. 27/2022 & isolasi perangkat bersama).
- **6 notifikasi dummy hardcoded `sampleFeedList` ([`src/hooks/useNotifications.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useNotifications.ts)):** Dihapus seluruhnya karena melanggar Standar Produksi #7 (*zero dummy mock*), menyisipkan klaim palsu (*"kuota scan tak terbatas"*), serta melanggar Invarian 19 (*"Dermatologi"*, *"klinis"*) (`[FE-04]`).
- **Emisi deklarasi Node build (`composite` & `emitDeclarationOnly` di [`tsconfig.node.json`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tsconfig.node.json)) dan panggilan ganda `getSession()` di [`useAuthInit.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useAuthInit.ts):** Dihapus agar `npm run build` bebas berkas sampah `vite.config.d.ts` (`[FE-14]`) dan menghindari *double hydration* paralel (`[FE-06]`).
- **Data Seed Awal Tabel `public.market_skin_product_correlations` (Migrasi 088)**:
  - *Alasan*: Menghapus 8 baris seed contoh awal dari Migrasi 038 (Somethinc, Skintific, Axis-Y, Avoskin, COSRX, The Ordinary) atas permintaan pengguna agar halaman `/admin/market-intelligence` mulai dari `0` dan murni menampilkan hasil korelasi dari scan pengguna asli.
- **Rute Preview Mock `/v2/admin/*` di `src/App.tsx`**:
  - *Alasan*: Seluruh 17 halaman konsol admin utama di `/admin/*` telah dimodernisasi dengan data live produksi, sehingga rute prototipe `/v2/admin/*` yang berisi data dummy statis (`Toby Belhome`, `Jackson Lee`) diarahkan ulang (`<Navigate to="/admin" replace />`) agar tidak mengekspos halaman mock di produksi.

- **Modernisasi Menyeluruh Seluruh Halaman Panel Admin Skincluv (Cluv Framework Standardized)**:
  - **Modernisasi Berurutan 17 Rute Admin**: Menstandarkan 100% halaman admin agar selaras dengan estetika Cluv Framework aplikasi pengguna (`var(--cluv-*)` tokens, `.cluv-stat-grid`, `.cluv-stat-card`, `.cluv-badge`, `.admin-table`, `.cluv-modal-*`):
    1. **Overview / Beranda (`/admin`)**: Bento grid metrik, rasio margin kotor, sparklines, dan navigasi cepat.
    2. **Tren & Riset Pasar (`/admin/market-intelligence`)**: Distribusi tipe kulit, radar isu dominan, matriks bahan aktif populer, dan demand tracking.
    3. **Riwayat Transaksi (`/admin/transactions`)**: Audit feed Tripay, filter status pembayaran, inspeksi raw invoice modal, dan rekonsiliasi kas.
    4. **Unit Economics AI (`/admin/financials`)**: Akuntansi dual-track (prepaid cash deposit vs accrual token cost), valuasi WAC, margin kotor per fitur, dan simulasi margin.
    5. **Paket & Kuota (`/admin/pricing`)**: Editor parameter kuota bulanan, proteksi invariant `universal_ai` via DB CHECK constraint, dan harga IDR defensible.
    6. **Manajemen Pengguna (`/admin/users`)**: Stat pengguna, filter peran staf/konsumen, audit mutasi saldo credits atomik, dan modal penyesuaian hak akses.
    7. **Misi Glow (`/admin/missions`)**: Manajemen kartu misi harian, reward credit, toggle aktif/nonaktif, dan urutan tampilan pengguna.
    8. **Produk Rekomendasi (`/admin/products`)**: Katalog inventori kurasi dermatologi, pemetaan bahan aktif, dan target isu kulit.
    9. **Prompt & Fitur AI (`/admin/prompts`)**: Tata kelola system prompt berversi, proteksi register non-terapeutik (RFC 016/017), dan uji coba live playground prompt.
    10. **Model & API Key (`/admin/models`)**: Konfigurasi multi-provider (Google DeepMind, OpenRouter, Groq), failover matrix redundan, dan pengujian latensi provider real-time.
    11. **Handbook Produk (`/admin/handbook`)**: Knowledge engine terverifikasi, hierarki otoritas (Invarian 15: DB/Transaksi > Handbook > LLM), dan proteksi halusinasi scope `what_it_is_not`.
    12. **Knowledge Base (`/admin/knowledge-base`)**: Ensiklopedia kamus bahan kosmetik (INCI), rating komedogenik, filter keamanan, dan kalibrasi parameter ilmiah.
    13. **Kamus Bahan & Formula (`/admin/product-formulas`)**: Database formula produk skincare, semantic cache hash, dan kalkulasi penghematan token AI.
    14. **Logging AI Provider (`/admin/logs`)**: Observabilitas RTT latensi, pemecahan token in/out, isolasi privasi percakapan/biometrik (UU PDP No. 27/2022).
    15. **Dataset Pelatihan AI (`/admin/training-datasets`)**: Kurasi pasangan instruksi-jawaban (Gold/Silver/Candidate), penandaan few-shot exemplars, dan 1-click exporter JSONL.
    16. **Tata Kelola & Audit Logs (`/admin/audit-logs`)**: Rekam jejak mutasi hak akses, penyesuaian kredit, pagination server, dan inspeksi payload JSON.
    17. **Observabilitas & Kesehatan Sistem (`/admin/system-health`)**: Ping diagnostik mandiri ke 6 dependensi kritis (Supabase DB, Storage, Gemini Vision, OpenRouter, Tavily, Tripay), banner status real-time, dan telemetri 24 jam.
  - **Zero Bottom Navigation pada Mobile Admin**: Seluruh halaman admin di mobile (<768px) tidak menampilkan bottom navigation bar pengguna, melainkan menggunakan header sticky dengan hamburger button yang memicu drawer sidebar slide-over dari sisi kiri, menjamin visibilitas data tabel dan metrik 100% penuh.
  - **Zero Raw Hex Colors & Zero Inline Layout Styles**: Seluruh 17 berkas halaman dan CSS admin telah dimurnikan dari kode hex manual dan menggunakan variabel CSS kanonikal resmi (`var(--cluv-teal)`, `var(--cluv-surface)`, `var(--cluv-border)`, `var(--cluv-radius)`, dll).

- **Modernisasi Shell & Drawer Sidebar Mobile Admin (`AdminLayout.tsx`, `admin-responsive.css`)**:
  - **Mobile Off-Canvas Drawer (Zero Bottom Nav)**: Menggantikan navigasi kaku dengan mobile topbar modern (sticky, backdrop blur) + hamburger toggle yang membuka sidebar drawer dari sisi kiri (*slide-over*) dengan backdrop overlay gelap dan tombol tutup. Tidak menggunakan bottom navigation bar sama sekali di mobile agar ruang kerja grafik metrik, log audit, dan tabel manajemen data di ponsel tetap maksimal 100%.
  - **Adopsi Cluv Framework & Eliminasi Hardcoded Hex**: Menghilangkan seluruh warna hex statis (`#111827`, `#6366f1`) dan objek inline style di `AdminLayout.tsx`. Mengadopsi CSS variables kanonikal (`var(--cluv-*)`) dan menyelaraskan badge peran staf dengan komponen `.cluv-badge.is-sm` (`.is-purple`, `.is-teal`, `.is-gold`, `.is-blue`, `.is-neutral`).
  - **Item Navigasi Ergonomis (`.admin-nav-item`)**: Menstandarkan link menu navigasi dengan gaya pill lembut, state hover halus, indikator aktif berwarna tema teal lembut (`var(--cluv-teal-soft)` & `var(--cluv-teal-dark)`), serta judul seksi kategori humanist.
- **Isolasi Rilis Produksi Netlify Khusus Git Tag (`netlify.toml`)**:
  - Mengonfigurasi `build.ignore` di `netlify.toml` dengan evaluasi tag ganda `(test -n "$TAG" || git describe --tags --exact-match > /dev/null 2>&1) && exit 1 || exit 0` agar Netlify (Production) hanya melakukan build & deploy saat ada Git Tag rilis resmi (`v*`), mengabaikan seluruh push commit eksperimen di branch `dev` dan menghemat 100% menit build cloud.
- **Otomasi Supabase Keep-Alive Latar Belakang (`.github/workflows/supabase-keepalive.yml`)**:
  - Menambahkan workflow GitHub Actions terjadwal dengan cron `0 4 */3 * *` (setiap 3 hari sekali pada 11:00 WIB) yang mem-ping REST API tabel `ai_features` pada kedua project Supabase (Development `gapctakvmorjafqxaqjk` dan Production `vxyyediuoyxbozbizswi`) secara simultan untuk mereset penghitung inaktivitas 7 hari Free Tier tanpa perlu login manual.
- **Redesain Loading Skeleton Bersih (Tanpa Logo & Spinner) (`LoadingScreen.tsx`, `PageLoader.tsx`, `ui-components.css`)**:
  - **Zero-Logo Refresh Placeholder**: Menghilangkan logo mengambang (`✦`), teks branding, dan spinner berputar saat refresh / inisialisasi aplikasi. Menggantikannya dengan layout wireframe skeleton lengkap (`.app-skeleton-shell`, `.app-skeleton-topbar`, `.app-skeleton-body`, `.app-skeleton-grid`) dengan efek shimmer lembut (`.skincluv-skeleton`) yang mencerminkan struktur nyata aplikasi, mencegah layout shift dan kesan lambat.
  - **Suspense Route Skeleton**: Menggantikan spinner berputar pada `PageLoader` dengan konten skeleton bertingkat (`.page-skeleton-shell`) untuk transisi antar halaman yang mulus dan bebas kedip (*flicker-free*).
- **Stabilisasi Build Vercel & Netlify (`package.json`, `netlify.toml`, `vercel.json`)**:
  - Menetapkan `"engines": { "node": ">=22.0.0" }` di `package.json` dan `[build.environment] NODE_VERSION = "22"` di `netlify.toml` untuk menjamin kompatibilitas runtime Vite 8.
  - Memperbarui Content Security Policy (CSP) di `vercel.json` dengan izin `'unsafe-inline'`, `'wasm-unsafe-eval'`, dan CDN sumber daya wasm pihak ketiga guna mencegah runtime block saat aplikasi dimuat di cloud.
- **Perintah Manajemen Database Supabase Dev vs Prod (`package.json`)**:
  - Menambahkan script khusus `npm run db:link:dev` (target dev `gapctakvmorjafqxaqjk`), `npm run db:link:prod` (target prod `vxyyediuoyxbozbizswi`), dan `npm run db:push` untuk memisahkan siklus pengujian migrasi secara aman tanpa risiko merusak database produksi.
- **Aset Logo & Splash Screen Eksklusif APK Android**:
  - Menghasilkan aset visual splash screen portrait mewah berbasis lambang kristal radiance teal Skincluv dengan latar bersih (`skincluv_splash_screen`) untuk persiapan rilis Capacitor Android.
- **Modernisasi Halaman Paket Langganan & Kuota AI (`ProfileBillingPage.tsx`)**:
  - **Kotak Status Paket Aktif & Kredit Bulan Ini**: Merampingkan tampilan kartu atas dengan menghapus elemen profil redundan, tombol perpanjang, divider, subteks panjang, jadwal reset, dan rasio angka (2/100). Mengganti judul menjadi *"Kredit Bulan Ini"*, memposisikan badge status `Aktif` (`.cluv-badge.is-sm.is-teal`) tepat di bawah judul paket (`tierLabel`) dengan warna tema primer Cluv, serta memposisikan indikator persentase tersisa secara proporsional dan ringkas di bawah progress bar sejajar dengan masa aktif paket ([`.cluv-card`](file:///home/kangjessy/Documents/projects/skinscan/skincluv/src/styles/cluv/components/cards.css#L10-L25)).
  - **Menu Grup Finansial Inset (Adopsi Menu Profil)**: Mengubah tautan riwayat transaksi menjadi menu inset iOS/Linear terpadu ([`.cluv-menu-group`](file:///home/kangjessy/Documents/projects/skinscan/skincluv/src/styles/cluv/components/cards.css#L3228-L3236), [`.cluv-menu-row`](file:///home/kangjessy/Documents/projects/skinscan/skincluv/src/styles/cluv/components/cards.css#L3238-L3253)) untuk *Faktur & Tagihan Tripay* (`/transactions`) dan *Riwayat Mutasi AI Credits* (`/coin-history`).
  - **Keuntungan Akses Akun Bernomor (Adopsi Panduan Scan Wajah)**: Menampilkan 3 pilar keuntungan paket menggunakan komponen panduan bernomor ([`.cluv-guide-item`](file:///home/kangjessy/Documents/projects/skinscan/skincluv/src/styles/cluv/components/cards.css#L2903-L2915), `.cluv-guide-num`) yang elegan dan mudah dipindai mata pengguna.
  - **Pertanyaan Umum (FAQ) Langganan & Transaksi**: Menambahkan seksi kartu FAQ bernomor (`.cluv-card.cluv-guide-card`) di bagian bawah halaman yang memuat jawaban jelas mengenai: 1) Kebijakan non-refundable digital service, 2) Kepastian transaksi non auto-debit (manual checkout Tripay tanpa tagihan berulang terselubung), dan 3) Kelanjutan akses via AI Credits gratis harian Misi Glow saat kuota bulanan habis.
- **Harmonisasi & Modernisasi Mobile FAQ Dashboard (`AppFaqPage.tsx`, `utilities.css`, `cards.css`)**:
  - **Header Responsif Mobile (`.cluv-hide-mobile`)**: Menyembunyikan header desktop besar di mobile agar layar HP langsung menyajikan input pencarian dan filter tanpa scrolling kosong.
  - **Filter BottomSheet Mobile (`<BottomSheet>`)**: Menggantikan popover dropdown desktop dengan BottomSheet kanonikal Skincluv yang ramah jempol untuk memilih kategori bantuan lengkap dengan ikon, label, badge kuantitas, dan centang aktif.
  - **Penyelarasan Spacing Search Bar & Quick Chips (`.cluv-mt-3`, `.cluv-gap-1.5`)**: Mendaftarkan `.cluv-mt-2.5` dan `.cluv-gap-1.5` ke `utilities.css` sehingga chip topik hangat tidak lagi menempel rapat di bawah input pencarian dan ikon-teks chip memiliki jarak terukur 6px.
  - **Separasi Badge Topik Populer & Kategori (`.cluv-gap-2`)**: Memperbaiki jarak antar-badge di header kartu FAQ sehingga `[Topik Populer]` dan `[Paket & Tagihan]` tidak lagi berhimpitan tanpa celah.
  - **Hirarki Tipografi Jawaban FAQ (`.cluv-faq-answer`)**: Menstandarkan teks jawaban dengan kontras tinggi untuk punchline (`strong` teks deep ink `#1a2d42`, font-weight 700), paragraf pendukung bernapas (`#475569`, font-size 0.875rem, line-height 1.6), dan jarak antar-paragraf lega 12px.
  - **Pencegahan Tombol Meluber di Kartu Bantuan Mobile (`.cluv-flex-col-mobile`, `.cluv-w-full-mobile`)**: Menumpuk tombol aksi (*Tanya Skinsistant AI* & *Email Support*) secara vertikal 100% lebar kartu pada layar ponsel (&le;768px), membasmi bug tombol kanan yang terpotong/meluber keluar bingkai kartu.
- **Harmonisasi Tab Chips Desktop & Restorasi Dropdown Mobile (`CoinHistoryPage.tsx`, `cards.css`, `buttons.css`)**:
  - **Pencegahan Border Tab Terpotong di Desktop (`.cluv-desktop-filter-chips`)**: Memperbaiki masalah pemotongan border/ring pada tab chip aktif (`box-shadow: 0 0 0 1px var(--cluv-teal)`) yang sebelumnya terpotong oleh kontainer pembungkus `overflow-x: auto` tanpa padding atas/samping. Menggunakan kontainer desktop `overflow: visible; padding: 4px 2px;`.
  - **Restorasi Dropdown Filter Mobile Tanpa Search Bar**: Mengembalikan antarmuka dropdown filter popover (`.cluv-filter-dropdown-wrap`, `.cluv-filter-trigger-btn`, `.cluv-filter-dropdown-menu`) pada mobile tepat di sisi kanan dengan indikator badge aktif, dan menghapus input pencarian sesuai permintaan.
  - **Subheader "Riwayat Kredit" di Mobile**: Menambahkan judul seksi `"Riwayat Kredit"` di sisi kiri sejajar dengan tombol filter dropdown di sisi kanan (`.cluv-flex-between .cluv-items-center`) agar area atas feed mutasi di mobile seimbang dan tidak kosong.
  - **Pagination Mutasi Feed ("Muat Lebih Banyak")**: Menerapkan batas tampilan awal 15 transaksi dengan tombol *"Muat Lebih Banyak"* dinamis agar halaman tetap ringan saat riwayat mutasi pengguna bertambah hingga ratusan atau ribuan baris.
  - **Peningkatan Kontras Badge Tab Aktif (`.cluv-chip.is-active .cluv-tab-badge`)**: Menambahkan styling latar teal halus (`#bceae7`) dan teks teal gelap (`#127a75`) pada badge jumlah di dalam chip aktif.
- **Numbered Guide List Kanonikal (`cards.css`, `.cluv-guide-item`, `.cluv-guide-num`)**:
  - Menambahkan styling kanonikal untuk panduan bernomor di dalam kartu terpadu (`.cluv-guide-item`, `.cluv-guide-num` dengan varian warna `.is-teal`, `.is-gold`, `.is-rose`).
  - Menghemat 40% ruang vertikal pada bottom sheet mobile dibandingkan penggunaan kartu bertumpuk terpisah.
- **Passport Metadata Row & Full-Width Focus Block (`cards.css`, `.cluv-passport-meta-row`, `.cluv-bento-wallet-focus-block`)**:
  - Menambahkan baris metadata preferensi proporsional (`.cluv-passport-meta-row`, `.cluv-passport-meta-item`) dengan ikon dan label halus.
  - Menambahkan blok fokus perhatian membentang penuh (`.cluv-bento-wallet-focus-block`) di atas garis putus-putus (*dashed line*).
- **Kartu Bento "Cara Kerja Analisis AI" / "Cara Kerja Analisis Formula" (`FaceScanPage.tsx`, `IngredientScanPage.tsx`)**:
  - Menambahkan kartu Bento edukatif 3-langkah bernomor (`.cluv-guide-item`) tepat di bawah kartu upload utama untuk mengisi kekosongan layar mobile dan membangun ekspektasi pengguna secara transparan:
    - **Scan Wajah**: 1) Unggah Foto Selfie, 2) Observasi 6 Zona Wajah (privat tanpa biometrik), 3) Skor & Rencana Rutinitas.
    - **Scan Komposisi**: 1) Foto Label Komposisi, 2) Pencocokan Profil Kulit, 3) Status Kompatibilitas Produk.
- **Komponen Scan Trust Strip Kanonikal (`cards.css`, `.cluv-scan-trust-strip`, `.cluv-scan-trust-badge`, `.cluv-scan-trust-text`)**:
  - Menggantikan `.cluv-alert.is-info` yang kaku dan terkesan seperti peringatan sistem dengan strip penenang berdesain trust badge yang elegan (badge pill kredit AI + teks edukasi mandiri & privasi).
- **Popover Dropdown Notifikasi Desktop Topbar (`AppLayout.tsx`, `shell.css`)**:
  - Mengubah aksi tombol lonceng (*Bell*) di Topbar desktop dari navigasi langsung menjadi **Popover Dropdown** mengambang (380px, radius 20px, animasi pop lembut).
  - Menampilkan ringkasan maksimal 4 notifikasi terbaru dengan kategori, waktu, cuplikan isi, dan status unread (dot teal).
  - Aksi cepat *"Tandai Dibaca"* dan tautan footer *"Lihat Semua Notifikasi"* menuju halaman penuh `/notifications`.
  - Otomatis tertutup saat klik di luar popover (*outside click*) atau saat navigasi halaman.

- **2-Kolom Split Configurator Profil Kulit Desktop (`ProfileSkinPage.tsx`, `cards.css`)**:
  - **2-Column Split Configurator (`.cluv-skin-config-layout`, `320px 1fr`)**: Mengubah halaman konfigurasi profil kulit di desktop dari satu form panjang membentang menjadi layout split interaktif 2-kolom (gaya Apple / Linear Settings).
  - **Live Skin Passport Sticky Card (`.cluv-skin-passport-card`)**: Kartu paspor di kolom kiri desktop yang bersifat *sticky* (`top: 24px`) dan bereaksi *real-time* menampilkan tipe kulit aktif beserta ringkasan klinisnya (`SKIN_TYPE_DESCRIPTIONS`), chip dinamis target perawatan yang dicentang, dan chip pantangan bahan berbahaya.
  - **Harmonisasi Radius & Spacing Paspor Kulit (`.cluv-skin-passport-active-box`, `.cluv-skin-passport-section`, `.cluv-skin-passport-divider`)**:
    - Memperbaiki kotak tipe kulit aktif yang sebelumnya tajam/kotak karena class Tailwind `cluv-rounded-lg` tidak terdefinisi di Cluv Framework. Kini menggunakan class kanonikal `.cluv-skin-passport-active-box` dengan `border-radius: var(--cluv-radius-md, 12px)` seragam dan `padding: 12px 14px`.
    - Menyeragamkan margin dan padding antar-seksi paspor dengan wrapper `.cluv-skin-passport-section` (gap 8px terukur) dan pemisah halus `.cluv-skin-passport-divider`.
  - **Card Wrapper Edukasi Klinis Ramah & Elegan (`.cluv-skin-passport-note`, `.cluv-skin-passport-note-text`)**:
    - Membungkus catatan edukasi filter bahan berbahaya ke dalam kontainer berbingkai lembut (`background: #f8fafc`, `border-radius: 12px`, padding 12px 14px).
    - Menghilangkan tag `<strong>` tebal agresif dan menggantinya dengan typography berbobot normal/medium (`font-weight: 500`, `line-height: 1.45`) agar terkesan sebagai catatan edukasi yang bersahabat, bukan peringatan bahaya yang menakut-nakuti pengguna.
  - **Pemberian Ruang Nafas Tombol Simpan Profil (`.cluv-profile-action-hint`)**:
    - Memberikan margin-top 18px (`.cluv-profile-action-hint`) di bawah tombol *"Simpan Profil Kulit"*, menyelesaikan masalah teks helper yang sebelumnya terlalu mepet dan bertabrakan dengan bayangan tombol (`cluv-mt-2.5` / 10px).
  - **Penghapusan Navigasi Kembali Teks di Desktop (Desktop Back-Link Prohibition)**:
    - Menghapus tautan teks kembali (`← Kembali ke Profil & Pengaturan`, `← Kembali ke ...`) di seluruh subpage desktop (`/profile/skin`, `/profile/billing`, `/privacy-center`, `/coins/history`, `/billing/transactions`).
    - Menjaga kebersihan kanvas desktop di mana navigasi utama telah tersentralisasi penuh pada Sidebar Kiri dan Topbar. Tombol kembali kini secara eksklusif hanya muncul di antarmuka mobile via Topbar.
  - **Perbaikan Glitch Layout Filter & Pencarian Transaksi Desktop (`TransactionHistoryPage.tsx`, `cards.css`)**:
    - Memperbaiki tabrakan layout antara kotak pencarian dan chip filter pada desktop (`.cluv-tx-desktop-filter-bar`, `.cluv-tx-search-box`, `.cluv-tx-chips-row`).
    - Sebelumnya, container chip filter membawa `width: 100%` sehingga dalam flex row menekan kotak input pencarian hingga menciut menjadi bulatan 38px dan menimpa chip "Semua".
    - Kini kotak pencarian terkunci pada `width: 250px; flex-shrink: 0;` dan barisan filter rapi berada di sisi kanan tanpa ada tumpang tindih.
  - **Penyelarasan Kartu Saldo, Penghapusan Search, & Pagination Load More (`CoinHistoryPage.tsx`)**:
    - Menyesuaikan ukuran kartu saldo Bento Wallet di desktop menjadi `max-width: 480px; width: 100%;`, identik dan proporsional persis seperti pada halaman Misi Glow (`MissionsPage.tsx`), menghilangkan kesan melar kosong 760px.
    - **Penghapusan Total Input Pencarian**: Menghapus fitur pencarian teks yang tidak esensial baik di desktop maupun mobile, menghemat ~2.6 kB ukuran bundle JavaScript dan menghilangkan visual clutter.
    - **Filter Chip Universal**: Chip filter (*Semua*, *Pemasukan (+)*, *Pengeluaran (-)*) kini tampil langsung tanpa dropdown, dapat diakses dengan 1-tap di mobile dan berjejer rapi di desktop.
    - **Pagination Load More**: Membatasi tampilan transaksi awal maksimal 15 item untuk mencegah DOM lag ketika riwayat pengguna mencapai ratusan/ribuan transaksi, dilengkapi tombol *"Muat Lebih Banyak"* yang mulus.
  - **Zero Mobile Regression**: Di mobile (`<= 879px`), kolom paspor kiri otomatis disembunyikan (`.cluv-hide-mobile`) dan formulir inset grouped row tetap tampil utuh 100% tanpa perubahan struktur.

- **Asymmetric Split Hub Halaman Profil Desktop (`ProfilePage.tsx`, `cards.css`, `buttons.css`)**:
  - **Asymmetric 2-Column Split Grid (`.cluv-profile-layout`, `340px 1fr`)**: Menggantikan layout 2-kolom lama yang timpang dengan tata letak asimetris profesional (gaya Supabase / Raycast / Stripe).
  - **Header Halaman Hanya Desktop (`.cluv-hide-mobile`)**: Header teks "Profil & Pengaturan" disembunyikan di mobile agar menghemat ruang vertikal layar ponsel dan langsung menampilkan kartu profil utama.
  - **Kartu Identitas Desktop Minimalis & Non-Redundan (`.cluv-profile-desktop-card`, sticky)**: Menampilkan nama lengkap dan email akun secara bersih tanpa foto avatar/badge VIP yang redundan dengan Topbar. Tombol keluar akun desktop dihapus karena fungsi logout sudah tersentralisasi di avatar menu Topbar. Mempertahankan row saldo AI Credits dengan tombol Top Up serta bar kuota Universal AI & masa aktif.
  - **Bento Hub Pengaturan Kanan**: Menampilkan 3 kartu pengaturan yang lega dan kaya informasi (*Profil & Preferensi Kulit* dengan preview tipe kulit dan target, *Pusat Privasi & Perlindungan Data* dengan badge UU PDP, dan *Riwayat Aktivitas & Tagihan* dengan interactive card strips).
  - **Zero Mobile Regression**: Di mobile (`<= 879px`), kartu mobile ringkas beserta menu rows iOS-style tetap dipertahankan 100% utuh tanpa perubahan struktur.

- **Gamifikasi Desktop Kelas Enterprise & Ergonomi Tombol Misi (`MissionsPage.tsx`, `cards.css`)**:
  - **7 Day Quest Tiles Desktop (`.cluv-quest-tiles-grid`, `.cluv-quest-tile`)**: Mengadaptasi pola gamifikasi web desktop terbukti (seperti HoYoLAB Web Check-In & Duolingo Web). Menggantikan bulatan kecil mengambang di desktop dengan 7 kartu reward kotak mandiri yang kokoh: memuat label hari, ikon koin/kado timbul, dan badge status interaktif (*Klaim ✓*, *Hari Ini ⚡*, atau *Bonus H-7 🎁*).
  - **Penempatan Tombol Aksi Inline Header di Desktop**: Tombol *"Check-in Sekarang"* di desktop tidak lagi melar canggung di bawah kartu, melainkan ditempatkan di sisi kanan atas sejajar dengan judul kartu (*inline header CTA*).
  - **Zero Regression Mobile & Relokasi Badge Streak**: Di layar ponsel (`<= 879px`), tampilan check-in secara otomatis mempertahankan format timeline lingkaran dan tombol jempol di bawah yang ringkas dan hemat ruang. Badge *"Streak Aktif 🔥"* di mobile dipindahkan tepat di bawah judul agar judul tidak patah dua baris (*unwrapped*).
  - **Tombol Seragam Arrow Chevron di Mobile (`.cluv-simple-mission-btn`, `ChevronRight`)**: Tombol aksi navigasi misi di mobile diubah menjadi tombol lingkaran ergonomis 36x36px dengan ikon panah chevron `>` saja. Menghilangkan tombol teks panjang ("Tanya Skinsistant →") yang sebelumnya memakan 45% lebar kartu dan membuat teks judul/deskripsi terhimpit di layar ponsel. Di desktop tetap mempertahankan tombol penuh deskriptif ("Mulai Scan", "Pindai Produk", dll.).
  - **Micro Progress Bar Misi Gamifikasi (`.cluv-simple-mission-progress`)**: Menggantikan angka telanjang `0/3` yang kaku di samping koin reward dengan bar progres visual mini (track 5px abu-abu halus, fill gradien teal-cyan dinamis, dan counter tabular rapi) yang ditempatkan secara terstruktur di bawah deskripsi misi untuk misi dengan target bertahap (`target > 1`).

- **Penyempurnaan Antarmuka Desktop Riwayat Scan (`ScanHistoryPage.tsx`, `tabs.css`, `cards.css`, `modals.css`)**:
  - **Tab Navigasi Sesuai Isi (`.cluv-tabs.is-responsive`)**: Di mobile tetap 50:50 membentang penuh (*full-width*) agar simetris, sedangkan di desktop (`min-width: 880px`) otomatis beralih menjadi `width: fit-content; max-width: max-content;` dan rata kiri, rapi mengikuti panjang teks tanpa membentang kosong melintasi layar.
  - **Filter Popover Melayang Desktop (`.cluv-filter-dropdown`)**: Tombol filter di desktop tidak lagi memicu modal/bottomsheet, melainkan memunculkan menu dropdown mengambang (280px, radius 16px, animasi pop lembut, checkmark aktif) dengan penutupan otomatis saat klik di luar (*outside-click*). Mobile tetap mempertahankan *Bottom Sheet*.
  - **Modal Detail Riwayat Lebih Lebar (`.cluv-sheet-panel.is-report-modal`)**: Modal laporan riwayat scan wajah & komposisi di desktop diperlebar dari `640px` menjadi `820px` (`max-width: 820px`), memberikan ruang ekstra 180px yang lega untuk metrik, skor, dan evaluasi zona tanpa memenuhi seluruh layar.
- **Reverse Styling Kolom Kanan Desktop Scan Wajah (`FaceScanPage.tsx`)**:
  - Mengganti kartu profil kulit lama (highlight biru kaku) dan checklist terpisah menjadi **Bento Paspor Emas (`.cluv-bento-wallet`)** dengan tabel metadata 2 kolom (*Tipe Kulit, Pantangan, Target*) dan blok *Fokus Perhatian*.
  - Mengganti checklist panduan foto lama menjadi **1 Kartu Panduan Berpenomoran Terpadu (Numbered Guide)** dengan nomor lingkaran beraksen warna (`.cluv-guide-item`, `.cluv-guide-num`).
  - Menciptakan keseragaman estetika 100% (Mobile-to-Desktop Parity) antara antarmuka mobile dan desktop.
- **Reverse Styling Kolom Kanan Desktop Scan Ingredient (`IngredientScanPage.tsx`)**:
  - Menerapkan arsitektur layout Bento Hero (`.cluv-bento-grid.is-hero`) pada Stage 1 upload, menghapus wrapper usang `.cluv-scan-layout` dan `.cluv-scan-aside`.
  - Menggantikan sidebar kanan desktop lama dengan **Bento Paspor Emas (`.cluv-bento-wallet`)** dan **3 Prinsip Membaca Label (`.cluv-guide-item`, `.cluv-guide-num`)** yang identik dengan versi mobile.
  - Menghapus kartu tips fotografi kemasan lama yang sebelumnya menempel kaku di dalam kartu upload dropzone sehingga kotak dropzone menjadi lapang dan rapi.
  - Menjamin Stage 2 (HUD Scanner) dan Stage 3 (Hasil Analisis Komposisi) memiliki kanvas penuh (*full-width*) tanpa terhimpit sidebar samping.
- **Penyembunyian Tombol Panduan Dropzone pada Desktop (`FaceScanPage.tsx`, `IngredientScanPage.tsx`, `cards.css`)**:
  - Tombol info bundar `(i)` di sudut kanan atas kotak upload dropzone kini disembunyikan secara eksklusif pada desktop (`.cluv-hide-desktop` / `@media (min-width: 880px) { display: none !important; }`).
  - Mengeliminasi redundansi visual di desktop karena kartu panduan kualitas foto dan Bento Paspor Kulit sudah terpampang langsung di kolom kanan layar, namun tetap mempertahankan tombol tersebut di mobile untuk membuka bottom sheet panduan hemat ruang.
- **Perbaikan Scroll Mobile & Full-Width Canvas Halaman Notifikasi (`NotificationsPage.tsx`, `layout.css`)**:
  - Menerapkan `flex-shrink: 0`, `min-height: min-content`, dan `touch-action: pan-y` pada `.cluv-canvas-grid` (dengan padding bawah 96px di mobile) sehingga seluruh daftar notifikasi dapat di-scroll lancar hingga tuntas tanpa terpotong (*flex collapse fix*).
  - Di desktop, kanvas tetap membentang penuh 1240px (*full-width*) tanpa ruang kosong terpotong di sebelah kanan.
- **Penyempurnaan Hirarki Teks Dropzone & Trust Notice (`cards.css`, `FaceScanPage.tsx`, `IngredientScanPage.tsx`)**:
  - Mengganti teks reguler `.cluv-body` di dalam dropzone dengan class kanonikal `.cluv-dropzone-title` (1.0625rem / 17px, font-weight 700, letter-spacing -0.01em) dan `.cluv-dropzone-subtitle` (0.8125rem) sehingga judul upload terlihat lebih berwibawa, tegas, dan tidak tenggelam di layar smartphone.
- **Penyempurnaan Hirarki Teks & Padding Panduan Label (`cards.css`, `IngredientScanPage.tsx`)**:
  - **Hirarki Judul vs Deskripsi**: Mempertegas ukuran judul poin (`.cluv-guide-title` 0.90625rem / 14.5px, font-weight 700) dan mengecilkan deskripsi (`.cluv-guide-desc` 0.78125rem / 12.5px, regular muted) agar perbedaan hirarki jelas dan tidak terbalik.
  - **Konsistensi Spacing**: Menyelaraskan padding header kartu dan item list menjadi konsisten 16px kiri-kanan serta gap 12px ke nomor lingkaran.
- **Redesign Bottom Sheet Profil Kulit Paspor (`IngredientScanPage.tsx`, `cards.css`)**:
  - **Penghapusan Badge Tersinkronisasi, Pencocokan AI, & Ikon**: Menghapus badge statis, kolom pencocokan AI, serta ikon-ikon kecil pada baris metadata untuk tampilan minimalis yang bersih.
  - **Tabel Metadata 2 Kolom Presisi (`.cluv-passport-meta-grid`)**: Menyusun metadata profil kulit (*Tipe Kulit, Pantangan, Target*) dalam format grid 2 kolom (`80px 1fr`, gap 14px) mirip tabel spesifikasi produk:
    - **Tanpa Huruf Kapital Semua**: Label menggunakan Title Case normal (*Tipe Kulit, Pantangan, Target*).
    - **Jarak Seragam & Rapi**: Sisi kiri (judul) dan sisi kanan (isi) sejajar vertikal lurus (*column-aligned*) tanpa jarak titik dua yang mengambang atau berbeda-beda.
  - **Penyelarasan Hirarki Fokus Perhatian**: Mengganti label kapital `FOKUS PERHATIAN` menjadi Title Case normal `Fokus Perhatian` (`font-size: 0.8125rem`, font-weight: 500) dan teks isi keluhan menjadi `0.8125rem` (font-weight: 600, warna teal lembut) agar ukuran font harmonis dan seimbang dengan metadata di atasnya.
- **Penyembunyian Header Halaman di Mobile (`FaceScanPage.tsx`, `IngredientScanPage.tsx`)**:
  - Menggunakan class kanonikal `.cluv-hide-mobile` pada blok judul dan deskripsi (*Face Scanner* & *Ingredient Scanner*) agar disembunyikan di layar smartphone.
  - Memaksimalkan area pandang (*vertical viewport*) perangkat mobile sebesar ~80px sehingga ruang kamera / dropzone upload foto langsung muncul di atas layar tanpa terdorong ke bawah.
  - Tampilan desktop tetap mempertahankan judul, deskripsi lengkap, dan tombol *Riwayat Scan* secara utuh.
- **Redesign Bottom Sheet Panduan Kualitas Foto & Profil Kulit Scan Wajah (`FaceScanPage.tsx`)**:
  - Mengadopsi 100% sistem visual kanonikal dari Scan Komposisi:
    - **Kartu Profil Kulit Bento Paspor**: Menggantikan alert highlight kaku dengan kartu Bento bernuansa kertas emas (`.cluv-bento-wallet`), memuat tabel metadata 2 kolom presisi (*Tipe Kulit, Pantangan, Target*) tanpa icon dan Title Case normal, serta blok Fokus Perhatian membentang penuh 100%.
    - **3 Panduan Kualitas Foto Terpadu**: Menggantikan 3 baris checklist terpisah dengan **1 Kartu Panduan Berpenomoran (Numbered Guide)** dengan badge nomor lingkaran (1: Cahaya Alami, 2: Wajah Bersih, 3: Jarak Tegak Lurus), judul tegas 14.5px, dan deskripsi proporsional 12.5px.

## [Unreleased] - 2026-10-29

### Ditambahkan
- **Pusat Notifikasi Mobile & Desktop (`/notifications`, `NotificationsPage.tsx`, `AppLayout.tsx`, `cards.css`)**:
  - Membangun halaman mandiri **Pusat Notifikasi** (`/notifications`) dengan kanvas focused yang responsif dan standar mobile-first (mirip Gojek / Tokopedia).
  - Feed notifikasi kontekstual yang otomatis memetakan status akun pengguna:
    - **Transaksi & Tagihan**: Notifikasi invoice `UNPAID` (dengan direct link bayar) dan bukti pembayaran `PAID` (langganan aktif).
    - **Misi & Credits**: Notifikasi hadiah misi siap klaim (`+X Credits`) dan pengingat streak check-in harian yang belum diambil.
    - **Skin Journey**: Pengingat observasi foto wajah mingguan (siklus 7 hari) dan pembaruan hasil skor kulit terkini.
    - **Wawasan AI**: Tips cerdas personal dari Skinsistant AI berdasarkan tipe kulit (`skin_type`) dan target perawatan (`skin_concerns`).
  - Fitur interaktif: status *unread* dengan dot teal lembut & border aksen kiri, aksi cepat *"Tandai Semua Dibaca"*, dan deep navigation saat baris notifikasi di-tap.
  - Integrasi ikon lonceng (`Bell`) di Topbar desktop dan mobile dengan navigasi instan ke `/notifications` dan titik merah/teal penanda unread.

### Diubah
- **Perbaikan Mobile Touch Scroll Shell & Line Clamping (`shell.css`, `cards.css`, `layout.css`)**:
  - Mengatasi konflik *nested scrolling* di mobile: Menghilangkan `overflow-y: auto` pada parent `.cluv-shell-main` dan menetapkan `.cluv-shell-page-content` sebagai kontainer scroll utama tunggal dengan `-webkit-overflow-scrolling: touch` dan `overscroll-behavior-y: contain`.
  - Menerapkan pembatasan teks deskripsi notifikasi (`.cluv-notif-body`) menjadi maksimal 2 baris dengan pemotongan elipsis otomatis (`-webkit-line-clamp: 2; text-overflow: ellipsis`) agar tinggi setiap kartu notifikasi seragam.
  - Menyesuaikan padding bawah `.cluv-canvas-focused` di mobile menjadi 40px agar kartu terakhir memiliki ruang batas yang nyaman dan tidak mepet.
- **Badge Notifikasi Topbar Dinamis & Hook Terpusat (`AppLayout.tsx`, `useNotifications.ts`, `shell.css`)**:
  - Mengekstrak logika fetch dan perhitungan status baca notifikasi ke dalam custom hook terpusat `useNotifications`.
  - Mengganti dot merah statis di ikon lonceng (*Bell*) Topbar mobile dan desktop menjadi badge angka unread dinamis (`.cluv-topbar-bell-badge`).
  - Menampilkan angka pesan yang belum dibaca (`unreadCount`), dan **menyembunyikan angka/badge secara otomatis (*hidden*)** saat semua notifikasi sudah dibaca (`unreadCount === 0`).
- **Refactoring Layout Kartu Notifikasi (`cards.css`, `NotificationsPage.tsx`)**:
  - Menyusun baris header terstruktur (`.cluv-notif-header-row`): Judul + badge status di kiri, waktu relatif + dot teal unread di pojok kanan atas.
  - Paragraf deskripsi (`.cluv-notif-body`) kini membentang penuh 100% tanpa terhimpit oleh elemen chevron atau bulatan yang melayang di tengah.
  - Tombol *"Tandai Dibaca"* di mobile menggunakan styling tombol `.cluv-notif-mark-btn` dengan border lembut tanpa outline ganda.

### Dihapus & Alasan
- **Pemaparan detail `error.toString()` di produksi ([`ErrorBoundary.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/ErrorBoundary.tsx)), form aktif tanpa sesi recovery ([`ResetPasswordPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/auth/ResetPasswordPage.tsx)), ketergantungan tunggal `onAnimationEnd` ([`Toast.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/Toast.tsx)), & akses publik `/design-system` di produksi ([`App.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/App.tsx)):** Dibatasi/dihapus agar error stack internal tidak bocor di produksi (`[FE-11]`), user tidak menginput sandi pada sesi invalid (`[FE-08]`), notifikasi toast tidak macet pada `prefers-reduced-motion: reduce` (`[FE-12]`), dan portal design system terlindungi guard `config` di build produksi (`[FE-07]`).
- **Aturan caching Workbox `supabase-cache` ([`vite.config.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/vite.config.ts)):** Dihapus total untuk mencegah Cache Storage Service Worker menyimpan respons REST/RPC/auth Supabase terautentikasi selama 1 jam (`[FE-02]`, kepatuhan UU PDP No. 27/2022 & isolasi perangkat bersama).
- **6 notifikasi dummy hardcoded `sampleFeedList` ([`src/hooks/useNotifications.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useNotifications.ts)):** Dihapus seluruhnya karena melanggar Standar Produksi #7 (*zero dummy mock*), menyisipkan klaim palsu (*"kuota scan tak terbatas"*), serta melanggar Invarian 19 (*"Dermatologi"*, *"klinis"*) (`[FE-04]`).
- **Emisi deklarasi Node build (`composite` & `emitDeclarationOnly` di [`tsconfig.node.json`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tsconfig.node.json)) dan panggilan ganda `getSession()` di [`useAuthInit.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useAuthInit.ts):** Dihapus agar `npm run build` bebas berkas sampah `vite.config.d.ts` (`[FE-14]`) dan menghindari *double hydration* paralel (`[FE-06]`).
- **Tab Kategori Notifikasi (`NotificationsPage.tsx`)**:
  - **Dihapus**: Filter tab horizontal (*Semua, Transaksi, Misi & Credits, Aktivitas & AI*).
  - **Alasan**: Tab horizontal terpotong di layar mobile, memakan ruang vertikal secara sia-sia, dan pembagian kategori diputuskan tidak diperlukan oleh pengguna karena notifikasi lebih nyaman dibaca dalam satu alur terpadu (*single stream*) yang mengalir secara kronologis.

- **Redesign Mobile Gamifikasi Misi Glow V2: Bento Wallet Kanonikal, Gamified 7-Day Check-in Streak, Dropdown Filter, & Simple Task Cards (`MissionsPage.tsx`, `cards.css`, `AppLayout.tsx`)**:
  - **Bento Wallet Card Kanonikal (`.cluv-bento-wallet`)**: Mengadopsi format kartu saldo dari Riwayat Koin (Gambar 1), menampilkan total saldo AI Credits di atas serta 2 kolom metrik di bawah: *Total Diperoleh* di kiri (`+X Credits` teal) dan *Progres Misi Hari Ini* di kanan (`X/Y Selesai (Z%)`).
  - **Kapsul Kredit Topbar Mobile (Gambar 3)**: Mengaktifkan kapsul interaktif `⚡ 1.387 | +` di Topbar kanan pada rute `/missions`, dengan aksi tap `+` langsung mengarah ke `/pricing` (Beli AI Credits).
  - **Filter Dropdown Popover Kompak (Gambar 4)**: Menggantikan deretan chip horizontal dengan tombol pemicu filter dan menu dropdown popover (*Semua, Harian, Mingguan, Prestasi*), menghemat ~44px ruang vertikal.
  - **Gamified 7-Day Check-in Streak Timeline**: Memisahkan misi login harian menjadi kartu gamifikasi mandiri di bagian paling atas feed dengan 7 node horizontal (Hari 1 hingga Hari 7 dengan centang hijau hari lalu, status aktif hari ini, dan peti kado spesial akhir pekan).
  - **Simple Mission Task Cards (Gambar 5)**: Menyederhanakan kartu misi reguler menjadi baris tugas minimalis (nama misi, reward `+X Credits` emas tabular, dan tombol aksi langsung), menyingkirkan icon squircle besar, badge kategori berulang, dan progress bar tebal.


- **Penyempurnaan Ergonomi Privacy Center: Native Bottom Sheet, Hirarki Tipografi Konsisten, & Tombol Destruktif (`PrivacyCenterPage.tsx`, `modals.css`)**:
  - Mengubah modal dialog konfirmasi menjadi **Pure Bottom Sheet Panel** (`.cluv-sheet-panel`) yang menempel di bagian bawah layar ponsel dengan drag handle bar abu-abu dan breakpoint mobile 880px.
  - Memperbaiki hirarki tipografi teks konfirmasi: judul 16px tegas, deskripsi ringkas 13.5px (`line-height: 1.5`), dan micro-disclaimer 12px yang terstruktur tanpa teks ganda yang berulang.
  - Menyelaraskan warna tombol aksi destruktif menjadi **Rose/Merah Bahaya** (`variant="danger"` untuk tombol hapus foto wajah dan hapus akun) serta tombol batalkan berwarna **Netral Outline**, menghilangkan penggunaan warna primary teal yang keliru untuk aksi penghapusan permanen.
  - Menyembunyikan ikon panah chevron `›` di sisi kanan seluruh baris menu privasi mobile, menjaga area baris tetap bersih dan lapang.



- **Standarisasi Seluruh Sub-Halaman Mobile: Eliminasi Judul Duplikat & Penyelarasan Kanvas Focused (`ProfileBillingPage.tsx`, `PrivacyCenterPage.tsx`, `TransactionHistoryPage.tsx`, `CoinHistoryPage.tsx`, `CheckoutPage.tsx`)**:
  - Menyembunyikan tombol navigasi kembali in-page dan header judul/subtitle in-page pada perangkat mobile (`.cluv-hide-mobile`) di seluruh sub-halaman profil dan transaksi, karena Topbar mobile sudah menyediakan tombol panah kembali dan judul halaman yang presisi.
  - Menstandarisasi kontainer halaman ke `.cluv-canvas-focused`, menjamin jarak batas bawah layar mobile konsisten tepat **24px** tanpa ruang kosong berlebih.
  - Tampilan desktop tetap normal 100% dengan link navigasi kembali in-page dan judul halaman lengkap.

- **Penyelarasan Spasi Bawah & Pembersihan Mikro-Teks Mobile (`ProfileSkinPage.tsx`, `layout.css`, `buttons.css`)**:
  - Memangkas ruang kosong bawah pada layar mobile sub-halaman fokus (`.cluv-canvas-focused` dan `.cluv-focused-ledger`) dari 80px menjadi tepat **24px** (`padding: 16px 16px 24px;`), menyisakan ruang ideal 20–30px di bawah tombol aksi sesuai kenyamanan visual ponsel.
  - Menghilangkan `margin-bottom: 32px` pada baris tombol aksi (`.cluv-profile-action-bar` menjadi `margin-bottom: 0`).
  - Menyembunyikan mikro-teks keterangan di bawah tombol simpan (*"Preferensi tersimpan otomatis tersinkronisasi..."*) pada tampilan mobile (`.cluv-hide-mobile`) demi tampilan akhir yang bersih dan bebas distraksi, sembari tetap menampilkannya di layar desktop.

- **Gaya Desain Native Mobile App: Inset Selection List & Penempatan Tombol Alami (`ProfileSkinPage.tsx`, `forms.css`, `buttons.css`)**:
  - Mengubah opsi pemilihan menjadi standar aplikasi mobile native (*iOS Settings / Health Inset Grouped List*):
    - **Single Select (Tipe Kulit Utama)**: Menggunakan baris bergaris halus dengan indikator **Custom Radio Teal** (lingkaran 20px beraksen dot teal).
    - **Multiple Select (Target Perawatan & Bahan Sensitivitas)**: Menggunakan baris grup dengan indikator **Custom Checkbox Squircle** (kotak membulat 20px berlatar teal dan centang putih).
  - Menyederhanakan header tiap seksi menjadi format judul ramping (*13px bold*) dengan petunjuk mikro di sisi kanan (`Pilih 1`, `Bisa pilih > 1`, `Opsional`), menghilangkan kotak ikon tebal yang memakan ruang.
  - Menghilangkan tombol melayang/sticky yang janggal, mengembalikannya ke posisi alami di bagian paling bawah halaman (`.cluv-profile-action-bar`) dengan ukuran standar kompak (44px) yang nyaman dijangkau jempol.
- **Standar Navigasi Mobile Native: Sembunyikan Bottom Navbar di Sub-Halaman & Grid Form 2 Kolom (`AppLayout.tsx`, `ProfileSkinPage.tsx`, `buttons.css`)**:
  - Menerapkan standar arsitektur navigasi mobile (*hidesBottomBarWhenPushed*): Bottom Navigation Bar otomatis disembunyikan saat pengguna masuk ke sub-halaman formulir/transaksi (`/profile/skin`, `/profile/billing`, `/privacy-center`, `/transactions`, `/coin-history`, `/checkout`), mencegah salah klik menu dan membebaskan 68px ruang vertikal bawah.
  - Memperbarui daftar pilihan opsi formulir (*Tipe Kulit Utama*, *Target Perawatan*, dan *Bahan yang Dihindari*) menjadi **Grid 2 Kolom Rapi** (`.cluv-chip-grid`), memangkas tinggi scroll vertikal hingga lebih dari 50% dan menghilangkan tumpukan chip acak-acakan.
  - Memasang **Sticky Bottom Action Bar** (`.cluv-profile-sticky-action`) untuk tombol *Simpan Profil Kulit*, sehingga tombol aksi selalu siap dijangkau dengan jempol di bawah layar tanpa perlu scroll ke ujung bawah halaman.
  - Tampilan desktop tetap normal 100% tanpa sticky bar dan dengan chip grid proporsional.
- **Optimasi Ergonomi Layar Mobile Profil Kulit (`ProfileSkinPage.tsx`, `cards.css`)**:
  - Menyembunyikan judul dan subtitle in-page di mobile (`.cluv-hide-mobile`) karena informasi halaman sudah terpampang jelas di Topbar mobile, menghemat ruang vertikal.
  - Membuka pembungkus kartu putih kaku di mobile (`.cluv-card.is-mobile-flat`) menjadi layout *flat/unboxed* (tanpa border luar ganda dan padding tebal), sehingga form pilihan tipe kulit dan target perawatan bernapas lega dan terasa seperti form mobile app modern.
  - Menjadikan kotak notifikasi edukatif (`.cluv-card-note.is-dismissible`) lebih ramping di ponsel dengan font 11–12px dan menyediakan tombol **Tutup (`X`)**, sehingga pengguna dapat menutup notifikasi kapan saja untuk langsung melihat form.
  - Tampilan desktop tetap normal 100% dengan judul in-page, kartu putih ber-padding penuh, dan layout 2 kolom.
- **Penyederhanaan Alur Navigasi Mobile Sub-Halaman Profil (`ProfileSkinPage.tsx`, `PrivacyCenterPage.tsx`, `TransactionHistoryPage.tsx`, `CoinHistoryPage.tsx`)**:
  - Menghilangkan tombol in-page "Kembali ke Profil" ganda di perangkat mobile (`.cluv-hide-mobile`) karena topbar aplikasi di mobile sudah menyediakan tombol panah kembali yang intuitif (`← [Judul Halaman]`).
  - Meniadakan tab/tombol navigasi horizontal tambahan di sub-halaman agar alur pengguna tetap bersih, terarah, dan fokus pada formulir/konten yang sedang dibuka.
  - Pengguna cukup menekan tombol kembali pada topbar untuk kembali ke menu profil utama (`/profile`) dan memilih sub-navigasi lainnya.
  - Tampilan desktop tetap normal dengan tautan kembali in-page yang jelas.
- **Gaya Navigasi Mobile-First: Grouped Menu Rows pada Halaman Profil (`ProfilePage.tsx`, `cards.css`)**:
  - Menggantikan 3 kartu konten panjang di tampilan mobile dengan tombol-tombol navigasi *Inset Grouped Menu Rows* (standar aplikasi mobile iOS/Material 3: `.cluv-menu-group` dan `.cluv-menu-row`).
  - Menghemat scroll vertikal hingga lebih dari 65% di layar ponsel kecil, menghindarkan user dari kelelahan navigasi (*scroll fatigue*).
  - Tampilan desktop tetap mempertahankan kartu informatif lengkap berkat pemisahan responsif kanonikal `.cluv-hide-desktop` dan `.cluv-hide-mobile`.
  - Tombol-tombol dilengkapi ikon squircle tematik warna-warni (`.cluv-menu-row-icon`), label judul tegas, indikator status ringkas (`{skinTypeLabel}`, `UU PDP`), dan ikon *trailing chevron* `›`.
  - Aksi **Keluar dari Akun** dialokasikan di baris terbawah menu mobile (`.cluv-menu-row.is-danger`) dengan nuansa bahaya yang jelas dan rapi.
- **Penyempurnaan Ergonomis Kartu Profil Terpadu Mobile (`ProfilePage.tsx`, `cards.css`)**:
  - Penyesuaian ukuran avatar ring menjadi 38px (inner initial 13px) sehingga inisial nama lega dan tidak tercekik oleh badge mahkota mengambang.
  - Penegasan hirarki tipografi: judul `Halo, Jessy` berukuran 15px (800 bold), label `Kuota Universal AI` dan `100% Tersisa` berukuran 12px (600 semi-bold), dan `Masa aktif` berukuran 11px subtle.
  - Perataan ritme spasi vertikal kartu (`padding: 15px 16px 14px`, margin-bottom header 12px, margin vertikal bilah bar 8px) menghilangkan ruang kosong berlebih di bagian bawah kartu.
  - Badge keanggotaan melayang di bagian tengah bawah avatar foto profil (`.cluv-avatar-badge-icon`) dalam wujud ikon minimalis tanpa teks (`👑` untuk VIP Pro, `⚡` untuk Glow Club).
  - Penghapusan badge jenis kulit (`Combination`) yang redundan dari kartu profil.
  - Kuota Universal AI disajikan dalam bentuk bilah garis (*progress bar*) horizontal bersih di bawah garis pembatas yang interaktif (*clickable*) menuju `/profile/billing`.
  - Penghapusan tombol "Keluar" dari kartu profil untuk diposisikan pada area navigasi khusus selanjutnya.
- **Standarisasi Tipografi Header Halaman Profil & Pengaturan (`ProfilePage.tsx`, `typography.css`)**:
  - Penambahan class kanonikal `.cluv-title-page` di `src/styles/cluv/typography.css` (selaras dengan `.cluv-title-section` ukuran `clamp(1.5rem, 2.8vw + 0.5rem, 2.25rem)` dan font-weight 800) untuk mencegah rendering default `<h1>` peramban yang terlalu besar di perangkat mobile.
  - Penyelarasan ritme header `ProfilePage.tsx` menggunakan `.cluv-title-section.cluv-m-0` dan subtitle `.cluv-subtitle.cluv-mt-1.cluv-m-0` dalam wrapper `.cluv-mb-4`, identik dengan gaya header ringkas dan rapi pada *Ingredient Scanner*.
- **Penyempurnaan Ergonomi Mobile Skinsistant AI (`AppLayout.tsx`, `ChatbotPage.tsx`, `shell.css`, `chat.css`)**:
  - Tombol **Chat Baru** diposisikan sebagai aksi utama di kiri dengan warna **Primary Teal Skincluv** (`.cluv-topbar-action-btn.is-primary`), kontras tinggi dan mudah dijangkau.
  - Tombol **Riwayat** dan **Memori** dikelompokkan ke dalam popover menu titik tiga vertikal (`MoreVertical`) mengambang (`.cluv-topbar-more-dropdown`), menghemat ruang horizontal topbar.
  - Teks disclaimer di bawah input chat disembunyikan di layar ponsel (`display: none !important`), memaksimalkan ruang chat.
  - Placeholder input diubah menjadi ringkas 1 baris (`"Tanyakan seputar kulit Anda..."`), menghilangkan cacat teks placeholder terpotong vertikal.
  - Tombol Enter keyboard virtual pada ponsel disesuaikan agar membuat baris baru (*newline*), mencegah pengiriman pesan prematur sebelum user menekan tombol Send.
- **Paritas Antarmuka Riwayat Scan Komposisi (`IngredientScanDetailModal.tsx`)**:
  - Mode Kanonikal **Detail** vs **Ringkas** pada *Komposisi Lengkap*: Mode Detail menampilkan fungsi bahan kosmetik, kecocokan tipe kulit (`Cocok untuk:`), panduan interaksi bahan (`Interaksi:`), skor komedogenik/pori, dan regulasi BPOM.
  - Mode Ringkas menyajikan tag cloud chips interaktif dengan titik status warna (`.cluv-dot`).
  - Penambahan modifier `.cluv-chip.is-danger`, `.cluv-chip.is-gold`, dan class `.cluv-summary-box` dengan padding lega `14px 16px`.
- **Standarisasi Badge Evaluasi Area Wajah (Opsi A Terpadu)**:
  - Format terpadu `[Optimal • 85]` atau `[Perlu Perhatian • 80]` pada [FaceScanDetailModal.tsx](file:///home/kangjessy/Documents/projects/skinscan/skincluv/src/components/scans/FaceScanDetailModal.tsx) tanpa redundansi kata "Skor".
  - Subheader area `.cluv-area-card-header` dengan pembatas `border-bottom` dan bantalan 12px.
- **Penyelarasan Header & Notice Kuota Pemindai Wajah & Komposisi**:
  - Banner kuota dinamis yang ramah mobile di `FaceScanPage.tsx` dan `IngredientScanPage.tsx`.
  - Filter BottomSheet di `ScanHistoryPage.tsx` dengan pemindahan tombol aksi ke bodi `children` dan indikator filter aktif warna gold kontras tinggi.
- **Peran Baru KruAI (`/role-mobile`)**: Spesifikasi peran di `.agents/skills/role-mobile/SKILL.md` untuk mengelola Capacitor, Android platform, konfigurasi native Gradle, hardware permissions, dan build APK cloud tanpa membebani mesin lokal.
- **Kerangka Uji Akurasi Scan Wajah (RFC 022)**:
  - Dokumen arsitektur `docs/architecture/RFC_022_FACE_SCAN_ACCURACY_BENCHMARK.md`.
  - Migration `20240001000085_seed_face_scan_golden_benchmarks.sql` (5 profil tolok ukur emas).
  - Skrip validator `src/lib/faceScanBenchmarkValidator.ts`.
- **Integrasi Cloud CI/CD Android APK**:
  - Konfigurasi Capacitor `capacitor.config.ts` dan platform native `android/`.
  - Workflow GitHub Actions `.github/workflows/build-apk.yml` dengan Java 21 Temurin dan Node.js 22.
- **Database Hardening Invariant**:
  - Migration `20240001000084_prevent_deleting_core_ai_features.sql` (BEFORE DELETE trigger untuk `universal_ai` dan `face_validation`).
- **Penyelarasan Dashboard & Admin UI**:
  - Refactoring 4 halaman admin ke doktrin kanonikal Cluv Micro-Framework.
  - Perbaikan transisi CSS anti-jank 60fps di `admin-users.css` dan `admin-transactions.css`.
  - Penerapan `.cluv-tabular-nums` dan audit a11y (0 warning Oxlint).
- **Halaman Khusus Unduh APK Android (`/download`)**:
  - Rilis halaman `src/pages/public/DownloadPage.tsx` dengan panduan instalasi 3 langkah dan FAQ.
  - Bucket Supabase Storage publik `app-releases` (migration 086).
  - Tautan navigasi desktop navbar, mobile drawer, dan footer di `PublicLayout.tsx`.
  - Tombol aksi sekunder di Hero dan Bottom CTA `LandingPage.tsx`.
  - Alert banner ramah Android di `DashboardPage.tsx`.

### Diubah & Diperbaiki
- **Isolasi Java Extension Lokal**: Menonaktifkan Language Server Red Hat Java di `.vscode/settings.json` dan mengecualikan folder `android/` agar laptop developer bebas dari download background.
- **Pemulihan Versi Gradle**: Mengembalikan `gradle-wrapper.properties` ke Gradle 8.14.3 (kompatibel dengan AGP 8.13).
- **Target Android SDK**: Menyetel `compileSdkVersion = 35` dan `targetSdkVersion = 35` (Android 15 resmi) di `variables.gradle`.

### Log Kesalahan & Pembelajaran (Incident Log & Root Cause Analysis)
1. **Insiden Red Hat Java Extension Local Drain**:
   - *Gejala*: Popup `Upgrading Gradle wrapper...` muncul otomatis di IDE, mengubah wrapper ke Gradle 9.7 yang tidak kompatibel.
   - *Penyebab*: Ekstensi editor mendeteksi file Gradle dan memicu auto-build lokal.
   - *Solusi & Pencegahan*: Ditambahkan aturan `java.enabled: false`, `java.autobuild.enabled: false`, dan `watcherExclude` di `.vscode/settings.json`.
2. **Insiden CI Cloud Runner 3rd Party Action Conflict**:
   - *Gejala*: Job gagal dalam 19s pada commit awal `6c4610a`.
   - *Penyebab*: Action `android-actions/setup-android@v3` konflik dengan Android SDK bawaan runner Ubuntu modern.
   - *Solusi & Pencegahan*: Dihapus action pihak ketiga, menggunakan Android SDK bawaan runner secara langsung dengan Java 21 resmi.
3. **Insiden checkDebugAarMetadata FAILED (Durasi 1m 10s)**:
   - *Gejala*: Kompilasi Gradle gagal pada task `:app:checkDebugAarMetadata` dengan exit code 1.
   - *Penyebab*: Library Capacitor 8 (`@capacitor/android: 8.5.3`) menetapkan `minCompileSdk = 36` di dalam metadata `.aar`-nya. Saat `compileSdkVersion` diturunkan ke 35, validator AAR Gradle menolak karena versi SDK aplikasi lebih rendah dari syarat library.
   - *Solusi & Pencegahan*: Mengembalikan `compileSdkVersion = 36` dan `targetSdkVersion = 36` di `variables.gradle`, serta menambahkan instalasi resmi `platforms;android-36` melalui `sdkmanager` pada runner GitHub Actions.
4. **Pelajaran UX Mobile App vs Desktop (Bento Grid Parity)**:
   - *Gejala*: Setelah APK berhasil diuji coba, antarmuka halaman selain Dashboard (`FaceScanPage`, `IngredientScanPage`, dll.) terasa kaku, tidak ergonomis untuk disentuh jempol di HP, dan terasa hambar di desktop.
   - *Penyebab*: Halaman-halaman selain Dashboard masih menggunakan template lama (dropzone desktop, tampilan hasil vertikal padat teks tanpa progressive disclosure).
   - *Solusi & Pencegahan*: Menetapkan Konsensus Tripartit (BE x Inspektur x FE) untuk merombak halaman scanner menjadi arsitektur Bento Grid Human Scale dengan standar mobile-first, tanpa menghilangkan satu pun dari 14 data analitik klinis backend.
5. **Pelajaran Arsitektur UI: Distraksi Micro-Framework Kustom & Paradigma Mobile-First (28 Okt 2026)**:
   - *Gejala*: Upaya refactoring scanner sempat menghasilkan "Card Soup" (border kartu bertumpuk), regresi tipografi (`.cluv-micro` 11px kekecilan), dan AI terbebani ribuan aturan token kustom. Halaman terasa panjang dan melelahkan di smartphone.
   - *Penyebab*: Terlalu fokus pada abstraksi micro-framework daripada fondasi antarmuka mobile nyata, serta pendekatan desktop-first yang hanya sekadar menumpuk kolom ke bawah (`flex-direction: column`).
   - *Solusi & Pencegahan*: Mengesampingkan doktrin micro-framework yang kaku. Menetapkan standar **Adaptive Presentation Branching** (mengadopsi pola sukses `DashboardPage.tsx`: 1 data hook, 2 cabang visual terpisah untuk desktop vs mobile, penggunaan Bottom Sheet, Inset Grouped List, dan Thumb Zone).

---

## [Unreleased] - 2026-10-28

### Ditambahkan
- **Laporan Audit Inspeksi Halaman App Mandiri (`docs/reports/2026-10-28-asisten-audit-arsitektur-mobile-first-dan-inspeksi-halaman.md`)**:
  - Audit page-by-page terhadap seluruh 15 halaman aplikasi di `src/pages/app/` dan `src/pages/profile/`.
  - Pemetaan kanvas (`cluv-canvas-grid`, `cluv-canvas-focused`, `cluv-canvas-bleed`), inkonsistensi layout, dan antipattern modal desktop di perangkat seluler.
  - Roadmap 4 fase pengerjaan (Fase 1: Core Scanning Workflows, Fase 2: Riwayat & Drawer/Sheet, Fase 3: Gamifikasi Misi, Fase 4: Pengaturan & Kanvas).

