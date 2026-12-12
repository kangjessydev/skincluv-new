# Kontrak Spesifikasi API Edge Functions (Single Source of Truth)

- **Diperbarui:** 2026-12-12 (Fase 2 Batch 2A; Handoff `030`)
- **Konfigurasi Gateway:** [`supabase/config.toml`](../../supabase/config.toml)
- **Adapter Shared:** `supabase/functions/_shared/` (`cors.ts`, `aiTypes.ts`, `aiPricing.ts`, `geminiProvider.ts`, `aiProviders.ts`, `searchQuery.ts`, `searchProvider.ts`)

---

## 1. Kebijakan Global CORS, Timeout, & Deployment

| Aspek | Kontrak Resmi | Lokasi Implementasi |
| :--- | :--- | :--- |
| **CORS Allowlist** | Origin dibatasi ke `https://skincluv.com`, `https://www.skincluv.com`, `https://app.skincluv.com`, localhost dev (`5173`/`4173`), Capacitor (`capacitor://localhost`, `https://localhost`, `http://localhost`), `APP_BASE_URL`, & `ALLOWED_ORIGINS` env (+ `Vary: Origin`). | [`_shared/cors.ts`](../../supabase/functions/_shared/cors.ts) |
| **HTTP Methods** | Hanya `POST` dan preflight `OPTIONS` (selain itu `405 Method Not Allowed`). | Semua 5 Edge Functions |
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
- **Auth:** Bearer JWT; non-admin hanya boleh memeriksa `tripay_invoices` milik `user_id = auth.uid()`.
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

### 2.5 `POST /functions/v1/invoke-ai` (`verify_jwt = true`) — *Menunggu Hardening Batch 2B*
Router AI utama (`face_validation`, `face_analysis`, `ingredient_scan`, `chatbot`).
- **Auth:** Bearer JWT + check `auth.getUser()`.
- **Caller Frontend:** `src/hooks/useInvokeAI.ts`
- **Request JSON:** `{ feature_slug, messages, input_context?, use_coins?, session_id?, message_count?, idempotency_key?, client_operation_id?, force_reanalysis? }`
- **Catatan Batch 2B (Audit Fase 2):** Endpoint ini belum diubah pada Batch 2A dan dijadwalkan untuk hardening menyeluruh + pemecahan monolith `2.169` baris menjadi modul `≤ 300` baris pada Batch 2B (menutup `[SEC-E01]` replay idempotency, `[SEC-E02]` `session_id` IDOR, `[BE-E03]` `rollback()`, `[SEC-E04]` prompt injection, `[BE-E05]` overwrite `is_verified`, `[COMP-E01]` Invarian 19, dan `[BE-E09]` 10 error TS).
