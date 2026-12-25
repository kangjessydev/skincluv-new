# Laporan Audit Clean-Room Terpadu: P0–P1, Database (`001`–`100`), & Hygiene CSS/TS

- **Tanggal Audit:** 2026-12-15 (WIB)
- **Tim Audit (Read-Only):** Subagent Independen `role-inspektur`, `role-security`, `role-database`, dan `role-simplifier` (dikonfirmasi ulang terhadap berkas langsung oleh Lead Engineer)
- **Cakupan:**
  1. Kode Fase **P0-A, P0-B, P1-A, P1-B, & P1-C** (commit `842646d`, `7f3cd5a`, `bbf841c`)
  2. Seluruh **`100` migrasi SQL** (`supabase/migrations/20240001000001` s.d. `100`) & seluruh pemanggilan `.rpc()`/`.from()` di `src/` & `supabase/functions/`
  3. Kebersihan kode, duplikasi helper/selector, file yatim, dan bundel CSS (`src/styles/`, `src/components/`, `dist/`)
- **Acuan Standar:** `AGENTS.md` (Invarian 1–23 & §5.1–5.14), OWASP Top 10 / CWE, Google Gemini API REST Reference (`generateContent`, `ThinkingConfig`, `Part` schema), Supabase RLS/RBAC Best Practices
- **Verdict Akhir:** **NEEDS CRITICAL FIXES BEFORE RELEASE**
- **Catatan Kejujuran Cakupan:** Audit ini bersifat statis *read-only*; uji runtime langsung terhadap Gemini API, Cloudflare Turnstile `siteverify`, dan PostgreSQL/Supabase lokal (`supabase db reset`) belum dapat dijalankan karena kredensial API dan instance database belum diaktifkan oleh pemilik proyek.

---

## 1. Ringkasan Eksekutif

### Kabar Baik (Pondasi Tetap Kuat)
- **Replay 100 Migrasi Database (`001`–`100`):** **0 blocker crash.** Seluruh 100 file migrasi memiliki sintaks seimbang, membangun **43 tabel `public.*`**, **2 view**, dan **56 fungsi** secara urut, serta mematuhi **43/43 RLS aktif** (`ENABLE ROW LEVEL SECURITY`) dan `security_invoker = true` pada view.
- **Kesesuaian `.rpc()` & `.from()` Aplikasi ↔ SQL:** **0 referensi putus.** Seluruh **34** `.rpc()` dan **38** `.from()` di `src/` & `supabase/functions/` cocok dengan skema pasca-Migrasi `100`. Kontrak Dashboard `get_user_dashboard_summary()` (`095`) cocok **1:1 karakter-per-karakter** dengan `src/hooks/useDashboardData.ts` (`AGENTS.md §5.2`).
- **Disiplin Baris `.ts`/`.tsx`:** **100%** berkas produksi di `src/` & `supabase/functions/` tetap `<= 300` baris dengan `0` anotasi `any` di `src/`.

### Rekap Temuan yang Perlu Diperbaiki

| Tingkat Keparahan | Kode & Keamanan P0–P1 | Database & RLS (`001`–`100`) | CSS, Bundle & Duplikasi | Total |
| :--- | :---: | :---: | :---: | :---: |
| **CRITICAL** | **2** | 0 | 0 | **2** |
| **HIGH** | **6** | **3** | **4** | **13** |
| **MEDIUM** | **7** | **4** | **4** | **15** |
| **LOW** | **3** | **1** | **2** | **6** |

---

## 2. Temuan CRITICAL (2 Blocker Produksi)

### `[CRIT-01]` Non-Streaming Gemini Multimodal Crash (`Part.type` Ditolak HTTP 400)
- **Bukti:** [`supabase/functions/invoke-ai/promptBuilder.ts#L189-L199`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/promptBuilder.ts#L189-L199) · [`supabase/functions/_shared/geminiProvider.ts#L21-L31`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/_shared/geminiProvider.ts#L21-L31) (bandingkan dengan [`geminiStream.ts#L68-L90`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/_shared/geminiStream.ts#L68-L90))
- **Akar Masalah:** `promptBuilder.ts` menyusun konten gambar sebagai `{ type: 'text', text }` dan `{ type: 'inlineData', inlineData }`. Pada jalur streaming (`geminiStream.ts`), properti `type` disapu oleh `toGeminiPart()`, tetapi pada jalur non-streaming (`geminiProvider.ts:24`), objek dikirim mentah tanpa menghapus `type`. Skema resmi REST Gemini `:generateContent` menolak properti `type` dengan **HTTP 400 (`INVALID_ARGUMENT`)**, dan `geminiProvider.ts:135-143` menandainya `isTransient: false` tanpa failover.
- **Dampak:** **Melumpuhkan total** fitur `face_validation`, `face_analysis`, `ingredient_scan` berbasis foto, serta `chatbot` foto non-streaming saat API key dipasang.
- **Perbaikan:** Ekstrak `toGeminiPart()` ke utilitas bersama (mis. `aiPricing.ts` atau `geminiGrounding.ts`) lalu pakai di `geminiProvider.ts` maupun `geminiStream.ts`.

### `[CRIT-02]` `https://admin.skincluv.com` Absen dari Allowlist CORS Edge Functions
- **Bukti:** [`supabase/functions/_shared/cors.ts#L6-L16`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/_shared/cors.ts#L6-L16) · [`supabase/functions/admin-system-health/index.ts#L27`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/admin-system-health/index.ts#L27) · [`src/hooks/useAdminDashboardSummary.ts#L73`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useAdminDashboardSummary.ts#L73)
- **Akar Masalah:** `BUILTIN_ALLOWED_ORIGINS` hanya mendaftarkan `https://skincluv.com`, `https://www.skincluv.com`, `https://app.skincluv.com`, localhost, dan Capacitor — **`https://admin.skincluv.com` belum masuk**.
- **Dampak:** Saat Admin membuka `https://admin.skincluv.com/admin`, panggilan ke `admin-system-health`, `admin-set-api-key`, dan `tripay-check-status` akan ditolak browser oleh CORS kecuali env `ALLOWED_ORIGINS` diisi manual.
- **Perbaikan:** Tambahkan `'https://admin.skincluv.com'` ke `BUILTIN_ALLOWED_ORIGINS` di `cors.ts`.

---

## 3. Temuan HIGH (13 Masalah Serius: Logika AI, Privasi UU PDP, & Kebocoran Bundle)

### A. Kode & Keamanan P0–P1 (6 Temuan)
1. **`[CODE-H01]` Regresi Invarian 3 `face_analysis` + Kebocoran Part `thought` + Guard `thinkingConfig`:**
   - **Bukti:** [`supabase/migrations/20240001000100_upgrade_gemini_models_2026_q4.sql#L9`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000100_upgrade_gemini_models_2026_q4.sql#L9) · [`supabase/functions/_shared/geminiProvider.ts#L162-L166`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/_shared/geminiProvider.ts#L162-L166) · [`aiPricing.ts#L41-L54`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/_shared/aiPricing.ts#L41-L54)
   - **Detail:** `gemini-3.5-flash-lite` secara bawaan berjalan pada thinking level **`minimal`** bila `thinkingConfig` dikosongkan (berbeda dengan `gemini-4-hydrogen` yang default-nya `high`), sehingga *reasoning* klinis `face_analysis` diam-diam turun. Selain itu, `geminiProvider.ts:164` tidak menyaring `p?.thought !== true` saat menggabungkan teks (berisiko merusak JSON output), dan `buildGeminiThinkingConfig()` belum menjaga model `gemini-2.0*` atau budget negatif.
2. **`[CODE-H02]` Chatbot Non-Streaming Membuang Web Grounding & Sumber:**
   - **Bukti:** [`supabase/functions/invoke-ai/index.ts#L163-L174`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/index.ts#L163-L174) · [`execution.ts#L88-L95`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/execution.ts#L88-L95) · [`geminiProvider.ts#L69-L73`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/_shared/geminiProvider.ts#L69-L73)
   - **Detail:** Jalur non-streaming tidak mengoper `modelProvider` maupun `enableGoogleSearch`, tidak melampirkan `tools: [{ googleSearch: {} }]`, dan tidak mengembalikan `groundingSources`.
3. **`[CODE-H03]` Tombol CTA `[ACTION:FACE_SCAN]` & `[ACTION:INGREDIENT_SCAN]` Hilang di Frontend:**
   - **Bukti:** [`attachments.ts#L139-L140`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/attachments.ts#L139-L140) · [`chatStreamExecution.ts#L220-L223`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/chatStreamExecution.ts#L220-L223) · [`src/pages/app/chatbotTypes.ts#L167-L187`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/chatbotTypes.ts#L167-L187) · [`ChatMessageList.tsx#L98`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/ChatMessageList.tsx#L98)
   - **Detail:** Backend sudah menyapu tag `[ACTION:...]` ke field JSON `actions`, namun `extractBotReplyPayload()` di frontend mengabaikan `res.actions` dan `ChatMessageList` hanya mem-parsing teks bersih. Akibatnya, tombol pengalihan selfie → `/face-scan` dan CTA scan produk tidak pernah tampil.
4. **`[CODE-H04]` Cutoff `ControlTagStreamFilter` Membocorkan Sisa JSON `[ARTIFACT:...]` ke Layar User:**
   - **Bukti:** [`supabase/functions/invoke-ai/attachments.ts#L38-L47`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/attachments.ts#L38-L47)
   - **Detail:** Saat panjang JSON melebihi `MAX_ARTIFACT_BLOCK_CHARS` (`4500`), filter me-reset `this.insideArtifact = false`, sehingga chunk berikutnya justru mencetak potongan JSON mentah dan `[/ARTIFACT]` ke chat bubble. *(Selain itu, `max_tokens: 1200` pada Migration 100 berisiko memotong jawaban + jadwal JSON sebelum tag penutup muncul).*
5. **`[CODE-H05]` Celah Kepatuhan Invarian 5 (Sanitasi Web Search):**
   - **Bukti:** [`promptBuilder.ts#L123-L153`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/promptBuilder.ts#L123-L153), [`#L231-L246`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/promptBuilder.ts#L231-L246) · [`geminiStream.ts#L102-L107`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/_shared/geminiStream.ts#L102-L107)
   - **Detail:** Tool native `googleSearch` dipasang langsung ke sesi percakapan yang memuat `user_name`, memori klinis, dan riwayat scan user (hanya mengandalkan larangan prompt lunak, bukan pemisahan query deterministik via `buildSearchQuery()`). Risiko PII ikut terkirim bila user menyebut kota/nama/keluhan pribadi atau terkena prompt injection.
   - **Solusi Teknis Disarankan:** Jalankan sub-panggilan pencarian terisolasi (berisi **hanya** hasil `buildSearchQuery()` ter-sanitasi tanpa nama/memori/riwayat scan user) atau paksa jalur Tavily/Brave saat query bercampur konteks personal.
6. **`[CODE-H06]` Build Konsumen (`build:app`) Menghasilkan Link `/admin` Mati (404):**
   - **Bukti:** [`src/App.tsx#L18-L21`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/App.tsx#L18-L21) · [`AppTopbar.tsx#L276-L280`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/AppTopbar.tsx#L276-L280) · [`ProfileNavigationHub.tsx#L88-L96`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/profile/ProfileNavigationHub.tsx#L88-L96)
   - **Detail:** Di `VITE_APP_SURFACE=app`, router admin sudah dibuang sehingga `<Link to="/admin">` di Topbar dan Hub Profil mengarah ke `NotFoundPage` (404) alih-alih membuka `https://admin.skincluv.com/admin`.

### B. Database & Privasi UU PDP (`001`–`100`) (3 Temuan)
7. **`[DB-H01]` Bypass Consent Granular & Master pada `get_chatbot_scans_by_period()`:**
   - **Bukti:** [`20240001000069_fix_temporal_scan_period_timezone.sql#L6-L129`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000069_fix_temporal_scan_period_timezone.sql#L6-L129) · [`chatbotContext.ts#L117-L126`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/chatbotContext.ts#L117-L126)
   - **Detail:** Fungsi `SECURITY DEFINER` ini **tidak memeriksa** `chatbot_scan_master_consent`, `chatbot_face_scan_consent`, maupun `chatbot_product_scan_consent` (berbeda dengan `get_chatbot_user_context()`), dan dipanggil paralel di `Promise.all` sebelum izin diperiksa — memungkinkan user dengan izin wajah dimatikan (`false`) tetap disuntikkan data scan wajah historisnya ke prompt & attachment.
8. **`[DB-H02]` Tidak Ada Policy `INSERT` RLS di `public.profiles` untuk Self-Healing `upsert()`:**
   - **Bukti:** [`20240001000001_profiles_skin_profiles.sql#L75-L83`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000001_profiles_skin_profiles.sql#L75-L83) · [`src/hooks/useAuthInit.ts#L90-L96`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useAuthInit.ts#L90-L96)
   - **Detail:** `useAuthInit.ts` menjalankan `.from('profiles').upsert(...)` saat profil belum ada, tetapi seluruh 100 migrasi tidak memiliki policy `FOR INSERT TO authenticated WITH CHECK (auth.uid() = id)` sehingga recovery selalu gagal error `42501`.
9. **`[DB-H03]` Sisa Policy `is_admin()` Terlalu Luas pada Tulis `profiles` & `tripay_callback_logs`:**
   - **Bukti:** [`035_admin_billing_and_users_rls.sql#L26-L30`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000035_admin_billing_and_users_rls.sql#L26-L30) (`profiles_admin_update`) · [`062_tripay_resilience_and_quota_lifecycle.sql#L31-L33`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000062_tripay_resilience_and_quota_lifecycle.sql#L31-L33) (`tripay_callback_logs_admin`)
   - **Detail:** `tech_lead`/`business_lead` bisa mengubah kolom consent privasi `profiles` secara langsung atau menghapus/memodifikasi log forensik webhook Tripay karena dua policy lama ini tertinggal saat Migrasi `097`/`098`.

### C. CSS, Kebocoran Bundle, & Berkas Yatim (4 Temuan)
10. **`[CSS-H01]` `DesignSystemPage.tsx` (`90 KB` JS + `7.6 KB` CSS) & `AdminRoute` Bocor ke Bundle & Precache PWA Konsumen (`build:app`):**
    - **Bukti:** [`src/routes/ConsumerSubRouter.tsx#L6`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/routes/ConsumerSubRouter.tsx#L6), [`#L37`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/routes/ConsumerSubRouter.tsx#L37), [`#L65-L75`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/routes/ConsumerSubRouter.tsx#L65-L75) · [`vite.config.ts#L24-L50`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/vite.config.ts#L24-L50)
    - **Detail:** Meski di balik `<AdminRoute>`, branch produksi `else` di `ConsumerSubRouter` mengikutsertakan `DesignSystemPage.tsx` (`2.188` baris, berisi dokumen internal AI Council/SKILL.md) dan `AdminRoute` (daftar peran admin) ke `dist/assets/` sekaligus di-precache oleh Workbox (`dist/sw.js`) pada setiap perangkat pengguna aplikasi utama!
11. **`[CSS-H02]` ~91% `src/index.css` & 100% Direktori `src/styles/public/` Merupakan CSS Mati Global (~2.180+ Baris):**
    - **Bukti:** [`src/index.css#L161-L1592`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/index.css#L161-L1592) (376/414 aturan mati, termasuk 69 kelas `.v0-*` dan duplikasi modal `L584-764`) + [`src/index.css#L10`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/index.css#L10) → `src/styles/public/` (`10` file / `754` baris, **91/91 aturan 0 pemakai**, tidak dipakai `PublicLayout.tsx`). Semua dimuat secara global di setiap halaman (`235 KB` CSS awal). *(Catatan: `L1-160` di `index.css` masih terpakai karena `41` token `--color-*` dipakai oleh 5 file seperti `ui-components.css` & `scan-modals.css`).*
12. **`[CSS-H03]` Bentrokan Cascade CSS Aktif Lintas-File & Dalam-File:**
    - **Bukti:**
      - `src/styles/cluv/app/dashboard.css:448-641` vs `src/styles/cluv/components/cards.css:2989-3300`: **24 selector di-copy-paste** dengan **6 nilai berbeda** (`.cluv-avatar-ring` `32px` vs `38px`, `.cluv-mobile-name` `0.875rem` vs `0.9375rem`), menyebabkan tampilan header mobile berubah tergantung urutan buka rute `DashboardPage`.
      - `cards.css:1982-1985`: artefak tempelan salah `.cluv-filter-dropdown-menu.is-align-right` terselip di tengah blok `.cluv-simple-mission-*`; `.cluv-filter-dropdown-item` juga didefinisikan ganda (`L770` vs `L3821`).
      - `src/styles/scan-modals.css:1-621`: **85/128 aturan (467 baris aturan)** adalah aturan modal lama yang bertabrakan dengan `index.css` & `cards.css`; hanya `L622-900` yang dipakai `CoinConfirmModal.tsx`.
13. **`[CSS-H04]` Berkas Yatim 100% Tidak Terpakai (`968` Baris File + `155` Baris CSS Mati):**
    - [`src/styles/auth.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/auth.css) (`798` baris, 0 import).
    - [`src/components/ui/SkinRegionCropper.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/SkinRegionCropper.tsx) (`170` baris, 0 import) + CSS companion di `src/styles/ui-components.css:17-46, 245-369` (`155` baris mati).

---

## 4. Ringkasan Temuan MEDIUM (15) & LOW (6) + Triase

| ID | Ringkasan Temuan & Lokasi Utama | Prioritas Perbaikan |
| :--- | :--- | :--- |
| `[MED-01]` | [`invoke-ai/validation.ts#L156-L163`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/validation.ts#L156-L163) memaksa `image/jpeg` jika base64 tanpa prefix `data:` (abaikan `image_mime_type` untuk PNG/WebP); [`imageQualityValidator.ts#L284-L286`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/imageQualityValidator.ts#L284-L286) fallback baca mentah file korup s.d. 10MB. | **Batch B** |
| `[MED-02]` | Redirect pasca-login (`LoginPage.tsx:109`), pasca-reset (`ResetPasswordPage.tsx:90,139`), dan logo `AuthLayout.tsx:23,70` masih hardcode `'/dashboard'` / `'/'` pada `admin.skincluv.com`. | **Batch B** |
| `[MED-03]` | Turnstile single-use race saat double-submit cepat (tanpa lock `if (isLoading) return`), banner error lama tidak otomatis bersih saat token baru sukses, dan `expired-callback` belum auto-reset widget (`TurnstileWidget.tsx:145-149`). | **Batch B** |
| `[MED-04]` | `vercel.json` belum menyertakan header `Strict-Transport-Security` seperti `public/_headers`; `supabase/config.toml` belum memuat `https://admin.skincluv.com/auth/callback` & `[auth.captcha]` masih terkomentar. | **Batch B** |
| `[MED-05]` | `skincareArtifacts.ts:28` menyamakan `bakuchiol` sebagai alias `retinoid` (picu peringatan konflik keliru); label `"Katalog BPOM"` pada produk organik tanpa verifikasi kolom `bpom_number` di DB (`products` belum punya kolom tersebut). | **Batch B** |
| `[MED-06]` | Dashboard Admin menampilkan grid kosong untuk `clinical_reviewer`, hardcode teks `'11 modul lanjutan disembunyikan'` untuk `support_agent`, dan Workbox SW masih aktif di unified `npm run build` pada origin `admin.*`. | **Batch B** |
| `[MED-07]` | `ChatbotPage.tsx:104-135` memicu modal koin ganda (`CoinConfirmModal` pra-kirim + error 402 `useChatStream`), menghapus foto & menyimpan pesan walau user batal modal, serta race async kompresi di `useChatImageAttachment.ts`. | **Batch B** |
| `[DB-M01]` | 4 RPC yatim tanpa caller (`record_ai_feedback`, `record_market_correlation`, `record_formula_cache_hit`, `credit_coins`) membuat widget feedback & korelasi di Admin Market Intelligence selalu kosong/0. | **Tahan s.d. wiring Fase P2/feedback** |
| `[DB-M02]` | 14 `CREATE POLICY` tanpa `DROP POLICY IF EXISTS` & 2 seed `ON CONFLICT DO NOTHING` tanpa unique constraint di migrasi lama (`012, 032, 046, 047, 085, 092` — aman saat fresh reset, berisiko hanya jika file lama dijalankan ulang manual). | **Opsional / Catat Runbook** |
| `[DB-M03]` | Tipe TS usang di `database.types.ts` (`provider_topups`) & `database.ts` (`ChatMessage.sender`, `ai_request_logs.user_feedback`). | **Batch C (TS Hygiene)** |
| `[DB-M04]` | Streak mission (`streak_7_days` / `streak_30_days`) di-reset ulang `track_daily_login()` saat putus, tetapi idempotensi `claim_mission()` bersifat seumur hidup (`md5('claim_'||slug)` -> tombol klaim muncul namun ditolak `ALREADY_CLAIMED`). | **Batch B (`Migration 101`)** |
| `[CSS-M1..M4]` | `cards.css` (`4.051` baris CSS God-File, 58 aturan mati); 230 warna hex mentah di `src/styles/cluv/`; duplikasi helper TS: **7** URL sanitizer (incl. kolisi nama `isSafeHttpUrl` FE vs Edge), **4** extractor error Edge, `jsonResponse`/`jsonError` di-copy **6x**, **12** formatter `Rp` manual, **26** `toLocaleDateString` tanpa `Asia/Jakarta` WIB, serta dualisme `@/types/database` vs `database.types`. | **Batch C (Quick TS/CSS) + Tunda pecah `cards.css`** |
| `[LOW-01..03]` & `[CSS-L1..L2]` | Chain fallback model AI ikut menaikkan model gratis `face_validation` ke `gemini-4-hydrogen` + background enrichment ikut mewarisi model flagship chatbot; `BLENDED_FALLBACK_PER_1K` belum dipakai saat `in/out=0`; case-sensitivity parsing tag `[INTENT:]`; SSE `reader.cancel()`; Claude `inlineData` mapping; ekspor `EmptyIngredientScan`/`EmptyChatHistory`/`EmptyScanHistory` & `invalidateIngredientScanCache` tidak terpakai; lag dok `AGENTS.md` Invarian 2 (`gemini-3.5-flash` → `3.1/3.5-flash-lite`). | **Batch B / Batch C** |

---

## 5. Rencana Perbaikan Bertahap (Rekomendasi `/role-asisten`)

Agar setiap perbaikan terukur, tetap `<= 300` baris/berkas, dan lolos **Clean-Room Trust Boundary** dengan tes adversarial:

### Paket Batch A — Perbaikan Blocker Kritis, Keamanan DB, & Kebocoran Bundle (~10–12 File)
1. **AI Provider & Streaming Fixes (`[CRIT-01]`, `[CODE-H01..H05]`, `[LOW-01]` sebagian):**
   - Bagikan `toGeminiPart()` ke `geminiProvider.ts` (hapus `Part.type`), tambahkan `p?.thought !== true`, samakan Google Search Grounding (`tools: [{ googleSearch: {} }]` + `extractGeminiGrounding()`), dan pisahkan rantai fallback ringan (`face_validation`/`enrichment`) vs penalaran tinggi (`face_analysis`: `gemini-4-hydrogen` atau thinking level `medium`/`high` eksplisit + `chatbot` `max_tokens: 2048`).
   - Isolasi panggilan Google Search Grounding pada sub-query ter-sanitasi (`buildSearchQuery`) bebas PII/memori/riwayat scan user (**Invarian 5**).
   - Perbaiki `ControlTagStreamFilter` (`attachments.ts`) agar tidak membuka `insideArtifact = false` sebelum `[/ARTIFACT]` atau EOF; teruskan `actions` (`FACE_SCAN` / `INGREDIENT_SCAN`) hingga render di `chatbotTypes.ts` & `ChatMessageList.tsx`.
2. **Isolasi Subdomain Admin & Dev-Only Docs (`[CRIT-02]`, `[CODE-H06]`, `[CSS-H01]`):**
   - Tambahkan `'https://admin.skincluv.com'` ke `BUILTIN_ALLOWED_ORIGINS` (`_shared/cors.ts`).
   - Ganti `<Link to="/admin">` pada build konsumen (`AppTopbar.tsx`, `ProfileNavigationHub.tsx`) ke link eksternal `https://admin.skincluv.com/admin` saat `VITE_APP_SURFACE === 'app'`.
   - Kunci `DesignSystemPage` hanya untuk `import.meta.env.DEV` dan hapus import `AdminRoute` dari `ConsumerSubRouter.tsx` (**menghapus 90 KB JS + 7.6 KB CSS + precache admin guard dari bundle user**).
3. **Database Security & Consent Migration 101 (`[DB-H01..H03]`):**
   - Perketat `get_chatbot_scans_by_period()` agar wajib memeriksa `chatbot_scan_master_consent`, `chatbot_face_scan_consent`, dan `chatbot_product_scan_consent`, serta hentikan pemanggilan paralel di `chatbotContext.ts` bila izin tidak aktif.
   - Tambahkan `profiles_insert_own` (`FOR INSERT TO authenticated WITH CHECK (auth.uid() = id)`), cabut `profiles_admin_update`, dan ubah `tripay_callback_logs_admin` menjadi read-only (`FOR SELECT USING (public.has_business_role())`).
4. **Tes Adversarial `role-tester`:**
   - Tambahkan uji unit yang memverifikasi `callGemini` bebas field `Part.type` + filter `thought`, `ControlTagStreamFilter` pada blok >4500 char, `actions` propagation ke frontend, serta CORS allowlist `admin.skincluv.com`.

### Paket Batch B — UX Auth/Turnstile, Chatbot Modal, & Kepatuhan Klaim
- Tangani `[MED-01]` s.d. `[MED-07]` + `[DB-M04]` (`track_daily_login` vs `claim_mission` streak, MIME magic-bytes PNG/WebP di `validation.ts`, Turnstile double-submit lock & auto-reset, HSTS di `vercel.json`, penghapusan alias `bakuchiol→retinoid` & label "Katalog Kurasi", RBAC KPI dashboard admin, dan perbaikan modal koin ganda di `ChatbotPage.tsx`) + tes `role-tester`.

### Paket Batch C — Pembersihan CSS Mati & Duplikasi Kode Ringan
- Hapus 100% file yatim (`auth.css`, `SkinRegionCropper.tsx`, CSS mati `src/index.css:161-1592`, direktori `src/styles/public/*`, modal lama `scan-modals.css:1-621` — **memangkas >2.900 baris kode mati** dengan catatan wajib di `CHANGELOG.md`).
- Perbaiki konflik cascade `dashboard.css` vs `cards.css` & artefak `cards.css:1982`, rapikan `_shared/http.ts` (`jsonResponse`/`jsonError`), selaraskan `@/types/database`, dan tunda pemecahan `cards.css` (`4.051` baris) ke sesi khusus dengan verifikasi visual UI agar nol regresi tampilan.
