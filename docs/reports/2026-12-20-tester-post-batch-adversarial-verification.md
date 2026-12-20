# Laporan Verifikasi Adversarial Independen Pasca Batch A–D-2 & Skinsistant-First

- **Peran:** `role-tester` (Clean-Room Independent Verification)
- **Tanggal:** 2026-12-20
- **Handoff:** [2026-12-20-asisten-to-tester-post-batch-adversarial-verification.md](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/2026-12-20-asisten-to-tester-post-batch-adversarial-verification.md)
- **Workspace:** `/home/kangjessy/orca/workspaces/skincluv/sunstar`
- **Status Awal (Pra-Perbaikan P1/P2):** PARTIAL / 3 TEMUAN RED (`15/16` Suite PASS, `100/103` Tes PASS)
- **Status Akhir (Pasca-Perbaikan P1/P2 & TEMUAN-01/02/03):** **100% PASS — `16/16` Suite Hijau (`108/108` Tes PASS), `0` Lint Warning/Error, & Seluruh Build/Audit Chunk/SW PASS**

---

## Atribusi Metodologi Pengujian
- **Iron Law of Red-First TDD & Anti-Gaming:** Kent Beck, diadopsi oleh Jesse Vincent (`obra/superpowers@test-driven-development`).
- **ISTQB Test Design Techniques:** Equivalence Partitioning, 3-Value Boundary Value Analysis (`N-1`, `N`, `N+1`), dan Cross-Impact Check.
- **Property-Based & Falsifiability Audit:** `trailofbits/skills@property-based-testing` & `trailofbits/skills@mutation-testing` (divergen dari tes tautologis; seluruh assertion memakai nilai literal independen dari kontrak/spesifikasi).

---

## 1. Perubahan Berkas (Allowlist Clean-Room)

Hanya berkas dalam allowlist `role-tester` yang ditulis/diubah:
1. [tests/appSurfaceAndAdminNav.test.ts](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/appSurfaceAndAdminNav.test.ts) — diselaraskan ke kontrak Skinsistant-First (`getDefaultAuthenticatedPath('app'|'all') === '/chatbot'`, `getMainAppDashboardHref` mengembalikan `/chatbot` atau `https://skincluv.com/chatbot`, ditambah uji sanitasi `data:text/html`).
2. [tests/skinsistantFirstAndCleanRoom.test.ts](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/skinsistantFirstAndCleanRoom.test.ts) — suite adversarial baru (13 tes: 4 kontrak Skinsistant-First + 9 probe regresi Batch A–D-2).
3. [docs/reports/2026-12-20-tester-post-batch-adversarial-verification.md](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-20-tester-post-batch-adversarial-verification.md) — laporan ini.
4. [docs/handoff/2026-12-20-asisten-to-tester-post-batch-adversarial-verification.md](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/2026-12-20-asisten-to-tester-post-batch-adversarial-verification.md) — pembaruan `Status: done` dan `Diselesaikan di:`.

**Nol perubahan pada `src/`, `supabase/`, `CHANGELOG.md`, `docs/project-map.md`, dan tidak menjalankan `git commit`/`git push`.**

---

## 2. Ringkasan Eksekusi Perintah Nyata

| Perintah / Audit | Status | Bukti Hasil |
| :--- | :--- | :--- |
| `npm test` (`vitest run`) | **FAIL (3 RED jujur)** | `Test Files  1 failed \| 15 passed (16)` · `Tests  3 failed \| 100 passed (103)` · `Duration  5.29s` |
| `npm run lint` (`oxlint`) | **PASS** | `Found 0 warnings and 0 errors. Finished in 86ms on 401 files with 104 rules using 2 threads.` |
| `npm run build` (`tsc -b && vite build`) | **PASS** | Exit 0 · `2205 modules transformed` · `built in 1.87s` · `precache 112 entries (2120.01 KiB)` |
| `npm run build:app` | **PASS** | Exit 0 · `2040 modules transformed` · `built in 1.32s` · `precache 65 entries (1500.88 KiB)` |
| Audit `build:app` chunks & SW | **PASS** | `0` chunk `Admin*.js`/`DesignSystem*.js`; `CLEAN: 0 wasm/models in dist/sw.js`; `denylist:[/^\/admin(?:\/|$)/,/^\/auth\/callback(?:\/|$)/]` |
| `npm run build:admin` | **PASS** | Exit 0 · `2049 modules transformed` · `built in 1.36s` |
| Audit `build:admin` chunks & SW | **PASS** | `0` chunk `FaceScan*`/`ChatbotPage*`/`IngredientScanPage*`/`DashboardPage*`/`vision-ai*`/`DesignSystem*`; `CLEAN: dist/sw.js absent`; `CLEAN: dist/registerSW.js absent` |

### Rincian 15/16 Suite `PASS`
- `tests/appSurfaceAndAdminNav.test.ts` (4/4 PASS)
- `tests/adminPermissions.test.ts` (8/8 PASS)
- `tests/aiModelsAndPricing.test.ts` (3/3 PASS)
- `tests/batchASecurityAndAi.test.ts` (5/5 PASS)
- `tests/batchBUxPwaAndClaims.test.ts` (4/4 PASS)
- `tests/batchD1AssetsAndInbox.test.ts` (4/4 PASS)
- `tests/batchD2AnalyticsAndFeedback.test.ts` (6/6 PASS)
- `tests/billingAndTripay.test.ts` (9/9 PASS)
- `tests/dashboardMcid.test.ts` (6/6 PASS)
- `tests/repoInvariants.test.ts` (12/12 PASS)
- `tests/scansAndBenchmark.test.ts` (8/8 PASS)
- `tests/skincareArtifacts.test.ts` (4/4 PASS)
- `tests/skinsistantGrounding.test.ts` (4/4 PASS)
- `tests/turnstileAuth.test.ts` (4/4 PASS)
- `tests/wibAndMissions.test.ts` (9/9 PASS)
- `tests/skinsistantFirstAndCleanRoom.test.ts` (10/13 PASS, **3/13 FAIL RED**)

---

## 3. Audit Statis Skinsistant-First & Batas Ukuran File

### `wc -l <= 300` (Seluruhnya PASS)
| Berkas | Baris | Status |
| :--- | ---: | :--- |
| `src/components/layout/ChatbotMobileMenu.tsx` | 96 | PASS (`<= 300`) |
| `src/components/chat/ChatWelcomeHero.tsx` | 97 | PASS (`<= 300`) |
| `src/components/layout/AppTopbar.tsx` | 256 | PASS (`<= 300`) |
| `src/pages/app/ChatbotPage.tsx` | 293 | PASS (`<= 300`) |
| `src/components/chat/ChatMessageList.tsx` | 281 | PASS (`<= 300`) |
| `src/components/chat/ChatComposer.tsx` | 225 | PASS (`<= 300`) |

### Verifikasi Kontrak Skinsistant-First (10/10 PASS pada grup kontrak & regresi aman)
1. **Navigasi Skinsistant-First** (`src/components/layout/appLayoutNav.ts`):
   - `navMainItems[0]` = `{ to: '/chatbot', label: 'Skinsistant AI', badge: 'AI' }`.
   - `/dashboard` tetap ada sebagai `'Ringkasan Kulit'`.
   - Label kanonikal Invarian 23: `/face-scan` = `'Skin Assessment'`, `/ingredient-scan` = `'Analisis Komposisi'`.
   - `mobileBottomNavItems[2]` = `{ to: '/chatbot', isCenterFab: true }`.
2. **Escape Hatch Mobile `/chatbot`** (`AppTopbar.tsx` + `ChatbotMobileMenu.tsx` + cross-impact):
   - `isChatbotRoute` masuk ke `isHomeRoute`, sehingga `/chatbot` tidak terjebak di `navigate(-1)`.
   - Mobile bell tidak diduplikasi pada `/chatbot` (cabang kondisional merender `<ChatbotMobileMenu />`; desktop bell memakai `cluv-hide-mobile`).
   - `ChatbotMobileMenu.tsx` memakai `cluv-hide-desktop`, menyediakan quick nav ke `/dashboard`, `/face-scan`, `/ingredient-scan`, `/profile`, mendukung `Escape` dan klik luar (`mousedown`), `role="menu"` / `role="menuitem"`, `aria-expanded`, `aria-haspopup="menu"`, serta event `cluv:chatbot-history`, `cluv:chatbot-memory`, `cluv:chatbot-new` yang terpasang & dibersihkan di `src/hooks/useChatbotSession.ts:151-157`.
   - Cross-impact `PublicLayout.tsx` (`to="/chatbot"`), `ConsumerSubRouter.tsx` (`/app` -> `/chatbot`), dan `LoginPage.tsx` (`'/chatbot'` ada pada daftar pengecualian redirect loop).
3. **`SUGGESTION_CHIPS`, `ChatWelcomeHero.tsx`, `ChatComposer.tsx`**:
   - 4 starter prompt artifact tervalidasi bebas kata medis terlarang Invarian 19.
   - `ChatWelcomeHero.tsx` bebas kata terlarang Invarian 19, `0` `#hex`, `0` `rgba()`/`rgb()`, `0` `style={{}}`, `0` `<div onClick>`, `0` `dangerouslySetInnerHTML`, semua `<button>` bertipe `"button"`.
   - `ChatComposer.tsx` menerima `fileInputRef?: RefObject<HTMLInputElement | null>`, tombol aksesibel upload foto (`accept="image/jpeg,image/png,image/webp"`) dan navigasi `/face-scan`, `0` `#hex`/`rgba()`/`style={{}}`, serta disclaimer tetap secara eksplisit menyangkal klaim medis (`bukan diagnosis atau tindakan medis profesional`).
   - `ChatbotPage.tsx` menyambungkan `composerFileInputRef` ke `ChatComposer` dan `onTriggerPhotoUpload` di `ChatMessageList`.
4. **Probe Regresi yang Lulus**:
   - `sanitizeUuid`: valid lolos, SQLi/XSS/whitespace/null-byte/near-miss/non-string ditolak.
   - `isTurnstileUiError`: membedakan error Turnstile dari error auth biasa.
   - `appSurface.ts`: menolak `javascript:`, `JAVASCRIPT:`, `data:`, `vbscript:`, `ftp:`, `//evil.example`, kosong/whitespace dan fallback ke origin kanonikal.
   - `parseIngredientNamesFromText` (normalisasi, dedup, separator, BVA 1/2/80/81, URL/email/`{}`).
   - `normalizeMarketConcern` (prioritas `'Flek Hitam'`, email, telepon kontinu, URL, BVA 60/61, homoglyph Cyrillic, zero-width).
   - `validateContactPayload` & `verifyTurnstileSiteverifyPayload` (BVA name/message/token, kategori ilegal, non-object, koersi string `'true'`, missing/wrong hostname).

---

## 4. TEMUAN GAGAL (3 Tes RED Jujur — Tidak Dilemahkan)

Sesuai Clean-Room Trust Boundary, ketiga tes di bawah **sengaja dipertahankan RED** sebagai regression test nyata untuk ditindaklanjuti via handoff ke `role-backend`:

### TEMUAN-01 (Medium / Hardening Sanitasi) — `parseIngredientNamesFromText` meloloskan fragmen SQL-like, tag HTML, dan skema `javascript:`
- **Lokasi:** [supabase/functions/invoke-ai/analyticsTracking.ts:49-67](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/analyticsTracking.ts#L49-L67)
- **Tes RED:** `parseIngredientNamesFromText menolak fragmen SQL-like, tag HTML XSS, dan skema javascript:`
- **Input:** `"Aqua, '; DROP TABLE users; --, <script>alert(1)</script>, javascript:alert(1), Glycerin"`
- **Ekspektasi:** `['Aqua', 'Glycerin']`
- **Aktual:** `['Aqua', 'DROP TABLE users', '--', '<script>alert(1)</script>', 'javascript:alert(1)', 'Glycerin']`
- **Penyebab:** Filter regex di baris 61 hanya menolak `/https?:\/\/|@|\{|\}/` dan `split(/[,;\n•]+/)` memecah titik koma sehingga fragmen `DROP TABLE users`, `--`, `<script>...</script>`, serta `javascript:alert(1)` lolos sebagai nama bahan.
- **Triage Dampak Nyata:** Saat ini **tidak langsung exploitable sebagai SQLi/XSS** di [formulaCache.ts:86-97](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/formulaCache.ts#L86-L97) karena hasil di-hash via `computeFormulaHash` dan dikirim sebagai parameter `.eq('formula_hash', formulaHash)`. Namun tetap merupakan celah *input sanitization* yang dapat mengotori hash formula jika dipanggil jalur lain.

### TEMUAN-02 (Low–Medium / Regex Bypass) — `normalizeMarketConcern` meloloskan nomor telepon Indonesia berformat strip/spasi
- **Lokasi:** [supabase/functions/invoke-ai/analyticsTracking.ts:89-99](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/analyticsTracking.ts#L89-L99)
- **Tes RED:** `normalizeMarketConcern menolak nomor telepon Indonesia berformat strip/spasi yang mengandung keyword`
- **Input:** `'flek 0812-3456-7890'` (dan `'jerawat +62 812 3456 7890'`)
- **Ekspektasi:** `null`
- **Aktual:** `'Flek Hitam'`
- **Penyebab:** Guard PII baris 93 memakai `/\d{5,}/`, yang hanya menangkap 5+ digit berurutan tanpa pemisah. Nomor HP berformat `0812-3456-7890` atau `+62 812 3456 7890` hanya memiliki maksimal 4 digit berurutan per blok sehingga lolos.
- **Triage Dampak Nyata:** **Tidak ada kebocoran PII mentah ke DB** karena fungsi hanya mengembalikan nilai allowlist kanonikal (`'Flek Hitam'`). Namun *guard* penolakan input ber-PII gagal pada format telepon paling umum di Indonesia. Disarankan menghapus pemisah `[\s\-().]` sebelum cek pola digit telepon atau menolak jika jumlah total digit >= 7.

### TEMUAN-03 (Medium / Defense-in-Depth & Fail-Closed) — `validateContactPayload` menerima payload XSS mentah dan `captcha_token` kosong
- **Lokasi:** [supabase/functions/submit-contact/validation.ts:22-61](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/submit-contact/validation.ts#L22-L61) (serta [submit-contact/index.ts:60-69](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/submit-contact/index.ts#L60-L69))
- **Tes RED:** `validateContactPayload menolak payload XSS dan token CAPTCHA kosong secara fail-closed`
- **Input 1:** `{ name: '<script>alert(1)</script>', email: 'attacker@example.com', category: 'transaksi', message: '<img src=x onerror=alert(1)>', captcha_token: 'cf-token-valid' }`
- **Ekspektasi:** `ok === false`
- **Aktual:** `ok === true` (gagal pada assertion pertama di baris 368; input `captcha_token: ''` dan `'   '` di bawahnya juga secara kode akan mengembalikan `ok: true` dengan `captchaToken: null`!)
- **Triage Dampak Nyata:**
  1. **XSS:** Saat ini **tidak tereksekusi di UI Admin Inbox** karena [ContactMessageDetailModal.tsx:93-111](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/inbox/ContactMessageDetailModal.tsx#L93-L111) merender `{message.name}` & `{message.message}` via JSX escaping React dan memakai `encodeURIComponent(message.email)` pada `mailto:`. Namun payload HTML/script mentah tetap tersimpan di `contact_messages` dan berisiko bila dikonsumsi kanal non-React (email HTML, export CSV, webhook pihak ketiga).
  2. **Empty `captcha_token`:** Di `submit-contact/index.ts:60-69`, `captchaToken: null` ditolak `403 CAPTCHA_REQUIRED` **hanya jika** env `TURNSTILE_SECRET`/`SUPABASE_AUTH_CAPTCHA_SECRET` terisi. Bila env secret lupa dikonfigurasi di produksi, jalur ini bersifat *fail-open*.

---

## 5. Observasi Minor Non-Blokir
- `src/components/chat/ChatComposer.tsx:142`: `<input type="file" className="cluv-sr-only" ... />` belum memiliki `aria-label` sendiri (meski tombol pemicu di baris 152 sudah ber-`aria-label="Lampirkan foto kemasan skincare"`).
- `src/pages/app/ChatbotPage.tsx`: sudah menyambungkan seluruh alur `composerFileInputRef` (293 baris, tersisa 7 baris di bawah batas 300).
- `tests/batchD2AnalyticsAndFeedback.test.ts`: menghasilkan log `stderr` yang diharapkan saat menguji skenario *DB transient error* (seluruh 6/6 tes PASS).
- Setelah rangkaian build, direktori `dist/` (gitignored) saat ini berisi artefak build terakhir yaitu `build:admin`.
- File `supabase/.branches/` sudah untracked sebelum sesi ini dimulai (tidak disentuh).

---

## 6. Rekomendasi Tindak Lanjut (Pra-Perbaikan)
1. Buat handoff ke `role-backend` untuk menutup 3 temuan RED di atas:
   - Perketat filter `parseIngredientNamesFromText` (tolak `<`, `>`, `--`, `javascript:`, kata kunci SQL DDL/DML berbahaya, dan karakter kontrol).
   - Perbaiki deteksi nomor telepon di `normalizeMarketConcern` agar mencakup pemisah `-`, spasi, `(`, `)`, dan `+62`.
   - Putuskan kontrak `validateContactPayload`: tolak atau sanitasi HTML/script tag dan tegaskan kebijakan *fail-closed* untuk `captcha_token` kosong (atau flag eksplisit khusus dev lokal di `submit-contact/index.ts` agar unit contract tidak *fail-open*).
2. Setelah perbaikan `role-backend`, jalankan ulang `npm test` hingga **16/16 file PASS (103/103 tes)** tanpa mengubah/melemahkan assertion.

---

## 7. Verifikasi Ulang Pasca-Perbaikan P1/P2 & TEMUAN-01/02/03 (2026-12-20)

Pasca perbaikan dari temuan audit [2026-12-20-inspektur-post-batch-cleanroom-audit.md](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-20-inspektur-post-batch-cleanroom-audit.md) dan 3 temuan RED awal, `role-tester` menambahkan assertion regresi tajam & *falsifiable* pada berkas tes (tanpa melemahkan satu pun assertion lama dan tanpa menyentuh `src/`, `supabase/`, `CHANGELOG.md`, `docs/project-map.md`, atau `docs/contract/`).

### 7.1 Penambahan Assertion Regresi Independen
1. [tests/batchD2AnalyticsAndFeedback.test.ts](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/batchD2AnalyticsAndFeedback.test.ts) (`6` -> **`10` tes**):
   - **P1-01 (`formulaCache.ts` `buildDangerCombos`):** formula cache hanya memuat `Retinol` (`Aqua, Retinol`) -> `danger_combos === []`; hanya memuat `AHA` (`Aqua, AHA`) -> `danger_combos === []`; memuat keduanya (`Aqua, Retinol, AHA`) -> wajib memunculkan `{ pair: 'Retinol + AHA', warning: 'Risiko iritasi Retinol + AHA', clinical_action: 'Pisahkan malam pemakaian.', severity: 'high' }`.
   - **P1-02 (`formulaCache.ts` >30 bahan & hash collision):**
     - `N+1 = 31` bahan unik langsung skip cache (`cachedResponse === undefined`), tidak memanggil `.from('skincare_product_formulas')`, dan tidak memanggil `record_formula_cache_hit`.
     - Boundary `N = 30` bahan unik identik tetap menghasilkan cache hit (`cached: true`).
     - Input `<= 30` bahan dengan `formula_hash` cocok namun `cached.ingredients_breakdown` memuat bahan ekstra (`Tretinoin`) atau bahan tertukar (`Salicylic Acid` vs `Glycerin`) wajib skip cache (`cachedResponse === undefined`) & tidak memanggil `record_formula_cache_hit`.
   - **P1-05 (`formulaCache.ts` RPC fail-closed):** saat `match_clinical_condition_rules` mengembalikan `{ data: null, error: { message: 'rpc down' } }`, `resolveFormulaSemanticCacheHit` wajib return `{}` (`cachedResponse === undefined`), tidak memanggil `record_formula_cache_hit`, dan tidak menyisipkan baris `ai_request_logs`.
   - **P2-03 (`analyticsTracking.ts` PII guard):** `hasPiiPattern` mendeteksi email, URL (`https://`, `www.`), dan nomor HP kontinu/berformat (termasuk BVA 5 digit `false` vs 6 digit `true`) tanpa salah menandai `'Niacinamide 10% + Zinc 1%'`; `extractIngredientScanCorrelations` & `extractFaceScanCorrelations` membuang produk yang `product_name`-nya memuat PII serta me-null-kan `p_brand`/`p_category` dan menyaring keluar item `p_ingredients` ber-PII.
   - **P2-04 (`formulaCache.ts` UU PDP consent minimization):** saat `chatbot_memory_consent === false`, `fromCalls` terbukti **tidak memuat** `'user_clinical_memories'` sama sekali; saat `chatbot_memory_consent === true`, `'user_clinical_memories'` baru di-query.
2. [tests/skinsistantFirstAndCleanRoom.test.ts](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/skinsistantFirstAndCleanRoom.test.ts) (`13` -> **`14` tes**):
   - **TEMUAN-01, TEMUAN-02, TEMUAN-03:** seluruh 3 regression test yang sebelumnya RED kini **PASS** tanpa melonggarkan assertion.
   - **P1-03 (`submit-contact/validation.ts`):**
     - `verifyTurnstileSiteverifyPayload(..., 'contact', new Set())` mengembalikan `false` (fail-closed).
     - `validateContactPayload` default (`requireCaptcha = true`) menolak payload yang menghilangkan `captcha_token` (`undefined`); opt-out eksplisit `{ requireCaptcha: false }` tetap mengizinkan `undefined` (`captchaToken: null`).
     - Mengizinkan pesan dukungan wajar `"skor wajah saya < 70 dan > 50 setelah pemakaian"` sambil tetap menolak `<script>alert(1)</script>`, `<img src=x onerror=alert(1)>`, dan `javascript:alert(1)`.
   - **P1-04 (`_shared/searchQuery.ts`):**
     - `scrubPiiFromSearchText` & `buildSearchQuery` menghapus `budi@gmail.com`, `https://evil.test/u`, `www.spam.id`, `0812-3456-7890`, `+62 812 3456 7890`, dan `081234567890`, menjaga `niacinamide` & `jerawat`, serta menyematkan anchor `skincare dermatologi`.
     - Input PII saja menciut ke `''` (`scrubPiiFromSearchText`) dan `'skincare dermatologi'` (`buildSearchQuery`); konsentrasi non-PII (`'niacinamide 10% untuk jerawat'`) tetap utuh.

### 7.2 Bukti Eksekusi Ulang Perintah Nyata (Pasca-Perbaikan)

| Perintah / Audit | Status | Bukti Hasil Aktual |
| :--- | :--- | :--- |
| `npm test` (`vitest run`) | **PASS (100%)** | `Test Files  16 passed (16)` · `Tests  108 passed (108)` · `Duration  5.47s` (`batchD2AnalyticsAndFeedback`: 10/10 PASS, `skinsistantFirstAndCleanRoom`: 14/14 PASS) |
| `npm run lint` (`oxlint`) | **PASS** | `Found 0 warnings and 0 errors. Finished in 90ms on 401 files with 104 rules using 2 threads.` |
| `npm run build` (`tsc -b && vite build`) | **PASS** | Exit 0 · `2205 modules transformed` · `built in 1.45s` · `precache 112 entries (2120.29 KiB)` |
| `npm run build:app` | **PASS** | Exit 0 · `2040 modules transformed` · `built in 1.09s` · `precache 65 entries (1501.13 KiB)` |
| Audit `build:app` chunks & SW | **PASS** | `APP_BAD_CHUNKS=NONE` (`0` `Admin*.js`/`DesignSystem*.js`) · `APP_SW_WASM_MODELS=NONE` (`0` `wasm`/`models/` di `dist/sw.js`) · `APP_SW_DENYLIST=denylist:[/^\/admin(?:\/|$)/,/^\/auth\/callback(?:\/|$)/]` |
| `npm run build:admin` | **PASS** | Exit 0 · `2049 modules transformed` · `built in 1.13s` |
| Audit `build:admin` chunks & SW | **PASS** | `ADMIN_BAD_CHUNKS=NONE` (`0` `FaceScan*`/`ChatbotPage*`/`IngredientScanPage*`/`DashboardPage*`/`vision-ai*`/`DesignSystem*`) · `ADMIN_SW_JS=ABSENT` · `ADMIN_REGISTER_SW=ABSENT` |

### 7.3 Catatan Batas Verifikasi Runtime & Kebersihan Log
- Seluruh unit/regression test Vitest (`16/16`, `108/108`), lint, dan 3 varian build (`build`, `build:app`, `build:admin`) **terbukti hijau**.
- Log `stderr` pada `tests/batchD2AnalyticsAndFeedback.test.ts` berasal dari simulasi error yang memang diharapkan (`DB transient error`, `enrich fail`, dan `{ message: 'rpc down' }` untuk P1-05 fail-closed).
- Verifikasi runtime cloud nyata (live Supabase `Migration 100–103`, live Cloudflare Turnstile `siteverify`, live Gemini Search Grounding) serta audit visual/keyboard browser lintas viewport tetap di luar cakupan runner unit test ini.
- Artefak `dist/` (gitignored) saat ini berisi build terakhir `build:admin`.
