# Kontrak Spesifikasi API Edge Functions (Single Source of Truth)

- **Diperbarui:** 2026-12-14 (Fase 2 Batch 2A/2B, Fase 4A Batch 4A-2, Fase 6 Batch 6B/6E-2, & Fase 7 Batch 7A; Handoff `030`, `031`, `038`, `052`, & `061`)
- **Konfigurasi Gateway:** [`supabase/config.toml`](../../supabase/config.toml)
- **Adapter Shared:** `supabase/functions/_shared/` (`cors.ts`, `aiTypes.ts`, `aiPricing.ts`, `geminiProvider.ts`, `geminiStream.ts`, `aiProviders.ts`, `aiStreamProviders.ts`, `searchQuery.ts`, `searchProvider.ts`)

---

## 1. Kebijakan Global CORS, Timeout, & Deployment

| Aspek | Kontrak Resmi | Lokasi Implementasi |
| :--- | :--- | :--- |
| **CORS Allowlist** | Origin dibatasi ke `https://skincluv.com`, `https://www.skincluv.com`, `https://app.skincluv.com`, localhost dev (`5173`/`4173`), Capacitor (`capacitor://localhost`, `https://localhost`, `http://localhost`), `APP_BASE_URL`, & `ALLOWED_ORIGINS` env (+ `Vary: Origin`). | [`_shared/cors.ts`](../../supabase/functions/_shared/cors.ts) |
| **HTTP Methods** | Hanya `POST` dan preflight `OPTIONS` (selain itu `405 Method Not Allowed`). | Semua 6 Edge Functions |
| **Safe Web Redirect Origin** | `resolveSafeWebOrigin(req, allowLocalhost)` menolak scheme `capacitor://` dan origin asing; fallback ke `APP_BASE_URL` / `https://skincluv.com`. | [`_shared/cors.ts`](../../supabase/functions/_shared/cors.ts), `tripay-invoice` |
| **Timeouts Eksternal** | Tripay API: `15s` · Search (Tavily/Brave): `8s` · Gemini SLA: `18s` text / `35s` vision · Claude: `30s` · Groq: `25s`. | `tripay-*`, `_shared/geminiProvider.ts`, `_shared/aiProviders.ts`, `_shared/searchProvider.ts` |

---

## 2. Daftar Endpoints Aktif (`supabase/functions/*`)

### 2.1 `POST /functions/v1/tripay-invoice` (`verify_jwt = true`)
Membuat tagihan Tripay berdurasi 24 jam dan menyimpannya ke `public.tripay_invoices`.
- **Auth:** Bearer JWT user terautentikasi (`supabaseUser.auth.getUser()`).
- **Caller Frontend:** `src/pages/app/CheckoutPage.tsx`
- **Request JSON:**
  - `plan?: 'GLOW' | 'PREMIUM'` (default `'PREMIUM'`, case-insensitive)
  - `method?: string` (kode channel Tripay `^[A-Z0-9_]{2,30}$`, default `'BRIVA'`)
- **Aturan Bisnis & Invarian:**
  - Harga ditagihkan **murni** dari `subscription_tiers.price_idr` dengan filter `is_active = true` (Invarian #18; tanpa angka hardcoded). DB error -> `503`, paket nonaktif -> `404`.
  - Gagal menulis `tripay_invoices` setelah Tripay berhasil -> **`500 INVOICE_PERSISTENCE_FAILED`** (tidak pernah mengembalikan `checkout_url`).
- **Response `200`:** `{ success: true, checkout_url, reference, merchant_ref, pay_code, amount, total_amount }`
- **Error Responses:** `400` (`Invalid subscription plan` / `GATEWAY_REJECTED` / JSON invalid), `401`, `404`, `405`, `500` (`INVOICE_PERSISTENCE_FAILED`), `502` (`GATEWAY_UNREACHABLE` / `GATEWAY_BAD_RESPONSE`), `503` (`Payment gateway not configured`), `504` (`GATEWAY_TIMEOUT`).

### 2.2 `POST /functions/v1/tripay-webhook` (`verify_jwt = false`)
Menerima callback asinkron server-to-server dari Tripay.
- **Auth:** Constant-time HMAC-SHA256 (`crypto.subtle.verify`) antara `X-Callback-Signature` (64 hex chars) dan raw body menggunakan `TRIPAY_PRIVATE_KEY`, serta header wajib `X-Callback-Event: payment_status`.
- **Alur State & DB:**
  - Seluruh callback valid dicatat ke `tripay_callback_logs` (best-effort log warning bila gagal).
  - Status `EXPIRED` / `FAILED`: sinkron ke `tripay_invoices` **hanya** jika status saat ini `'UNPAID'`.
  - Status `REFUND`: sinkron ke `tripay_invoices` **hanya** jika status saat ini `'PAID'`.
  - Status `PAID`: mengeksekusi RPC atomik `process_tripay_payment(p_merchant_ref, p_tripay_reference, p_amount_received)`.
- **Response `200`:** `{ success: true, code }` (untuk `PAID`) atau `{ success: true, message: 'Status acknowledged' }` (non-`PAID`).
- **Error Responses:** `400` (`Invalid callback event` / `Invalid signature` / `PROCESSING_ERROR`), `405`, `500`, `503`.

### 2.3 `POST /functions/v1/tripay-check-status` (`verify_jwt = true`)
Memeriksa status transaksi ke Tripay API dan menjalankan fallback settlement atomik bila callback tertunda.
- **Auth:** Bearer JWT; pengguna non-bisnis hanya boleh memeriksa `tripay_invoices` milik `user_id = auth.uid()`, sedangkan inspeksi faktur lintas pengguna dibatasi via `supabaseUser.rpc('has_role', { p_role: 'business_lead' })` (`super_admin`, `admin`, `business_lead`).
- **Caller Frontend:** `CheckoutPage.tsx`, `PaymentSuccessPage.tsx`, `AdminTransactionsPage.tsx`
- **Request JSON:** `{ reference?: string, merchant_ref?: string }` (wajib minimal satu, cocok `^[A-Za-z0-9_-]{3,80}$`).
- **Aturan Kritis (`[BE-E02]`):**
  - `is_paid: true` dan `status: 'PAID'` hanya dikembalikan apabila `tripay_invoices.status === 'PAID'` di database sesudah `process_tripay_payment` sukses.
  - Jika Tripay melapor `PAID` namun RPC settlement gagal, endpoint mengembalikan `status: 'SETTLEMENT_PENDING'`, `is_paid: false`, `settlement_error: true`.
  - Sinkronisasi `EXPIRED` / `FAILED` otomatis dijalankan bila DB masih `UNPAID`.
  - `tripay_detail` diproyeksikan hanya pada field aman (`reference`, `payment_method`, `payment_name`, `pay_code`, `qr_url`, `qr_string`, `checkout_url`, `status`, `expired_time`, `total_fee`, `instructions`).
- **Response `200`:** `{ success: true, status, is_paid, settlement_error?, invoice, tripay_detail }`

### 2.4 `POST /functions/v1/admin-set-api-key` (`verify_jwt = true`)
Menguji koneksi model AI atau menyimpan kredensial API provider ke Supabase Vault.
- **Auth & RBAC:** Bearer JWT + wajib lolos `supabaseAuth.rpc('has_role', { p_role: 'tech_lead' })` (`tech_lead`, `super_admin`, `admin`). Role non-teknis (`business_lead`, `support_agent`) ditolak `403`.
- **Caller Frontend:** `src/pages/admin/AdminModelsPage.tsx`
- **Allowlist:**
  - `secret_name`: `gemini_api_key`, `google_api_key`, `anthropic_api_key`, `claude_api_key`, `openai_api_key`, `groq_api_key`, `tavily_api_key`, `brave_api_key`.
  - `provider` (untuk `test_connection`): `google`, `anthropic`, `groq`.
- **Mode A (`action: 'test_connection'`):** Menguji `callAiProvider(...)`, mencatat konsumsi token admin ke `ai_request_logs`, dan mengembalikan `{ success: true, latency_ms, output, tokens_used, provider, model_name }`.
- **Mode B (Default — Set Vault Secret):** Validasi panjang nilai `8..512`, memanggil RPC `set_vault_secret`, lalu wajib mencatat mutasi `SET_VAULT_SECRET` ke `admin_audit_logs` tanpa menulis nilai rahasia.

### 2.5 `POST /functions/v1/invoke-ai` (`verify_jwt = true`)
Router AI utama (`face_validation`, `face_analysis`, `ingredient_scan`, `chatbot`), dimodularisasi ke `≤ 300` baris/berkas di `supabase/functions/invoke-ai/`.
- **Auth:** Bearer JWT (`supabaseUser.auth.getUser()`), menggunakan `getCorsHeaders(req)` allowlist (tanpa wildcard CORS `*`).
- **Caller Frontend:** `src/hooks/useInvokeAI.ts` (JSON sinkron) & `src/hooks/useChatStream.ts` (opt-in SSE streaming khusus `chatbot`).
- **Request JSON (Tervalidasi Ketat via `validation.ts`):**
  - `feature_slug`: Wajib enum `'face_validation' | 'face_analysis' | 'ingredient_scan' | 'chatbot'` (`'universal_ai'` dan slug asing ditolak `400`).
  - `messages`: Array `1..50` item (`role` `'user'|'assistant'`, panjang teks `≤ 12.000` karakter; circuit breaker input `≤ 60.000` karakter).
  - `input_context?`: Whitelist eksklusif `image_base64` (`≤ 8.000.000` char, mendukung JPEG/PNG/WEBP) dan `ingredient_text` (`≤ 6.000` char). Tidak pernah disebarkan ke placeholder prompt DB.
  - `use_coins?`, `session_id?` (format UUID tervalidasi + dicek kepemilikan `chat_sessions.user_id` di backend), `message_count?`, `idempotency_key?` / `client_operation_id?`, `force_reanalysis?`, `stream?: boolean` (opt-in SSE khusus `chatbot`).
- **Idempotensi, Kuota, & Keamanan:**
  - Rate-limit atomik `10 req/menit/user/fitur` lewat `consume_rate_limit` (`429`).
  - `face_analysis` mempertahankan exact SHA-256 cache 48 jam (`deduct_mode: 'cache'`, 0 kredit, Invarian #7–9).
  - Deduplikasi kredit/kuota & tier PRO (`slug/name` `'premium'` atau `'pro'`): seluruh gate Auth (`401`), Validasi (`400`), RateLimit (`429`), Deduct (`402 QUOTA_EXCEEDED` / `402 INSUFFICIENT_CREDITS` / `409 AI_OPERATION_DUPLICATE`), dan Vault Key (`503`) dieksekusi **pre-stream** sebagai JSON standar sebelum stream SSE dibuka.
  - Kegagalan AI provider memanggil `rollbackDeduction` (`[BE-E03]`) — status `RELEASED` hanya jika RPC sukses, selain itu `PENDING`. Bila `face_analysis` / `ingredient_scan` mengembalikan penolakan validitas foto (`is_valid_face: false`, `is_valid_skincare: false`, atau `is_readable: false`), server otomatis melewati `record_mission_progress` dan menjalankan `rollbackDeduction` dengan flag `credit_refunded: true`. Pada pembatalan manual user (tombol *Stop* / abort stream), rollback kredit **hanya** dilakukan apabila belum ada satu pun token `delta` yang terkirim (kebijakan anti-abuse).
  - Privasi & Kepatuhan: memori alergi/percakapan & ringkasan sesi digerbang oleh `chatbot_memory_consent` (`Invarian #4`), label tahap `web_search` wajib menggunakan query ter-sanitasi `buildSearchQuery()` (`Invarian #5`), blok `thinking_delta` / `thought: true` tidak pernah dikirim ke user, teks user-facing & prompt bersih dari kosakata medis terlarang (`Invarian #19`), serta auto-enrichment `skincare_ingredients` memakai `ignoreDuplicates: true`.
- **Response `200` (Mode Default JSON — `stream !== true`):** `{ success: true, content, action, actions, metadata: { schema_version: 1, attachments }, sources, deduct_mode, credit_refunded, tokens_used, image_content_hash, analysis_version }` (atau payload cache RFC 011).
- **Response `200` (Mode Streaming SSE — `feature_slug: 'chatbot'` & `stream: true`):** `Content-Type: text/event-stream; charset=utf-8`, `Cache-Control: no-cache, no-transform`, `X-Accel-Buffering: no`:
  - `event: stage` → `{ step: 'context' | 'ingredients' | 'scan_history' | 'clinical_rules' | 'web_search' | 'generating', status: 'running' | 'done' | 'skipped', label, detail? }`
  - `event: delta` → `{ text }` (potongan jawaban bersih tanpa flickering tag `[ACTION:...]` / `[INTENT:...]`)
  - `event: done` → `{ success: true, content, action, actions, metadata: { schema_version: 1, attachments }, sources, deduct_mode, tokens_used, model_used }`
  - `event: error` → `AIErrorDTO` (setelah `rollbackDeduction` & log `ai_request_logs`)
- **Error Responses:** `400`, `401`, `402` (`QUOTA_EXCEEDED` / `INSUFFICIENT_CREDITS`), `404`, `405`, `409` (`AI_OPERATION_DUPLICATE`), `429`, `502`/`503`/`504` (`AIErrorDTO` tanpa bocoran detail vendor/exception internal).

### 2.6 `POST /functions/v1/admin-system-health` (`verify_jwt = true`)
Menjalankan diagnostik kesehatan infrastruktur nyata sisi server dan agregasi telemetri 24 jam tanpa mengunduh isi bucket biometrik atau mengekspos secret ke browser (dimodularisasi di `supabase/functions/admin-system-health/` dalam `index.ts`, `types.ts`, `infraProbes.ts`, `externalProbes.ts`).
- **Auth & RBAC:** Bearer JWT + wajib lolos `supabaseAuth.rpc('is_super_admin')` (`super_admin`, `admin`, selaras `App.tsx` `roleGroup="governance"`).
- **Caller Frontend:** [`src/pages/admin/AdminSystemHealthPage.tsx`](../../src/pages/admin/AdminSystemHealthPage.tsx) (`systemHealthService.ts`).
- **Request JSON (Opsional):** `{ service_id?: 'all' | 'supabase_db' | 'supabase_storage' | 'google_gemini' | 'tavily_search' | 'tripay_gateway' }` (default `'all'`; nilai di luar allowlist ditolak `400`).
- **Probe Layanan Nyata (Timeout 8s / Probe):**
  - `supabase_db`: `HEAD` query ke `public.ai_features` via `service_role`.
  - `supabase_storage`: `storage.getBucket('face-images')` dan `storage.getBucket('app-releases')` (memeriksa flag `public = false` tanpa `.list()` objek biometrik).
  - `google_gemini`: resolusi `api_key_secret` (`model_configs` / Vault) dan `GET https://generativelanguage.googleapis.com/v1beta/models?pageSize=1` dengan header `x-goog-api-key` + penandaan `degraded` jika tingkat error AI 24 jam > 50%.
  - `tavily_search`: cek provider aktif pada `search_providers` lalu `GET https://api.tavily.com/usage` dengan header `Authorization: Bearer ...` (menghapus OpenRouter seluruhnya).
  - `tripay_gateway`: `GET {api|api-sandbox}/merchant/payment-channel` memakai `TRIPAY_API_KEY`.
- **Response `200`:** `{ success: true, checked_at, services: ServiceProbeResult[], telemetry_24h: Telemetry24h }` (dari RPC `admin_get_health_telemetry_24h` dengan fallback teragregasi).
- **Error Responses:** `400`, `401`, `403`, `405`, `500`.
