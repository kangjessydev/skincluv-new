# Laporan Audit Fase 2 (Mode Audit-Only): Supabase Edge Functions & Shared Modules

- **Tanggal:** 2026-12-12
- **Peran Auditor:** `role-backend` + `role-security` (Mode Audit-Only / Read-Only)
- **Handoff Terkait:** [`docs/handoff/029-asisten-to-backend-security-phase2-edge-audit.md`](../handoff/029-asisten-to-backend-security-phase2-edge-audit.md)
- **Baseline Commit:** `737146b` (Fase 1 Batch 1A + 1B committed)
- **Profil Risiko:** `ketat` (ekosistem AI berbayar, transaksi Tripay, Vault API keys, dan data biometrik/pribadi UU PDP No. 27/2022)
- **Kunci Read-Only:** `.agents/.readonly-session` **AKTIF** sepanjang audit (`0` baris kode/migrasi diubah)

---

## 1. Ringkasan Eksekutif & Inventaris Cakupan

Audit baris-demi-baris dilakukan pada seluruh 5 Edge Functions, 3 shared utilities, konfigurasi deployment, caller frontend terkait, dan RPC database yang dipanggil:

| Berkas | Baris | Peran Utama | Status Kesehatan Awal |
| :--- | :---: | :--- | :--- |
| `supabase/functions/invoke-ai/index.ts` | 2.169 | Router AI (`face_validation`, `face_analysis`, `ingredient_scan`, `chatbot`), kuota/kredit, RAG, memory | **Kritis** (`10` error TS + 3 P0 + 10 P1) |
| `supabase/functions/tripay-invoice/index.ts` | 168 | Pembuatan invoice Tripay & penyimpanan `tripay_invoices` | **Kritis** (1 P0 + 3 P1) |
| `supabase/functions/tripay-check-status/index.ts` | 147 | Sinkronisasi status Tripay + fallback settlement | **Kritis** (1 P0 + 3 P1) |
| `supabase/functions/tripay-webhook/index.ts` | 81 | Receiver callback HMAC-SHA256 Tripay & `process_tripay_payment` | **Perlu Perbaikan** (2 P1) |
| `supabase/functions/admin-set-api-key/index.ts` | 183 | Penulisan Supabase Vault secret & ping koneksi AI | **Perlu Perbaikan** (2 P1) |
| `supabase/functions/_shared/aiProviders.ts` | 482 | Router Google Gemini, Anthropic Claude, Groq & kalkulasi USD | **Perlu Perbaikan** (1 P1) |
| `supabase/functions/_shared/searchProvider.ts` | 435 | Search Tavily/Brave + cache DB + sanitasi query | **Perlu Perbaikan** (2 P1 + 1 P2) |
| `supabase/functions/_shared/cors.ts` | 15 | Header CORS global | **Hygiene** (1 P2) |
| `supabase/config.toml` | 425 | Konfigurasi fungsi Edge runtime & `verify_jwt` | **Kritis** (1 P0) |

**Rekap Temuan:** **23 Temuan Terverifikasi — 6 P0 (Blocker MVP), 13 P1 (Tinggi), 4 P2 (Sedang/Hygiene)**, ditambah **10 error kompilasi TypeScript** di `invoke-ai/index.ts` yang selama ini tersembunyi karena `npm run build` frontend tidak memeriksa folder `supabase/functions/`.

---

## 2. Bukti Verifikasi Statis & Batasan Kejujuran (Epistemic Discipline)

### Perintah yang Dijalankan pada Commit `737146b` (Read-Only):
1. **`which deno`** -> `deno: not found`
2. **`npx oxlint supabase/functions/`** -> Exit `0` (`Found 0 warnings and 0 errors. Finished in 16ms on 9 files with 104 rules`).
3. **`npx tsc -p supabase/functions/tsconfig.json --noEmit`** -> **GAGAL (Exit 2) dengan 10 error di `supabase/functions/invoke-ai/index.ts`:**
   - `L209:7` — `TS2322`: `string` tidak assignable ke template literal UUID `${string}-${string}-${string}-${string}-${string}`.
   - `L679:76` — `TS18047`: `'requestedDatePeriod' is possibly 'null'`.
   - `L1203:44`, `L1209:36`, `L1214:13`, `L1251:46` — `TS18046`: `'parsed.recommended_ingredients' is of type 'unknown'`.
   - `L1329:92`, `L1330:42`, `L1330:89` — `TS2339`: `Property 'danger_combos' does not exist on type '{}'`.
   - `L1341:15` — `TS18046`: `'parsedForEnrich.personal_contraindications' is of type 'unknown'`.

### Belum Terverifikasi (Perlu Runtime / CLI Deno & `.env.local` Dev):
- Bundle & type-check aktual runtime Deno v2 (`deno check`), karena biner `deno` tidak terpasang di lingkungan kerja saat ini dan `supabase/functions/deno.d.ts` memakai deklarasi longgar (`declare module 'https://*'`).
- Eksekusi live atas Vault RPC (`get_decrypted_secret`, `set_vault_secret`), Tripay sandbox webhook, dan API eksternal Google/Anthropic/Tavily/Brave (**belum terverifikasi** karena `.env*` dan CLI `supabase` tidak ada di worktree ini).

---

## 3. Temuan P0 — Kritis / Blocker MVP (6 Temuan)

### `[SEC-E01]` Celah Eksploitasi AI Gratis Tanpa Batas + Refund Ganda via Replay `idempotency_key`
- **Lokasi:**
  - `supabase/functions/invoke-ai/index.ts:206-210, 345-355, 995-998, 1030`
  - Kontrak RPC terkait: `supabase/migrations/20240001000049_financial_concurrency_hardening.sql:52-65`
  - Caller FE terkait: `src/hooks/useInvokeAI.ts:104-112`
- **Referensi Standar:** OWASP API4 / A04:2021 (Insecure Design) · CWE-840 (Business Logic Errors) · Standar Produksi #2 (Atomic Credits)
- **Akar Masalah:**
  RPC `deduct_coins(p_user_id, p_amount, p_reference_id)` mengembalikan `true` (No-Op sukses) apabila `reference_id` sudah ada di `coin_transactions` dengan `-p_amount` yang sama (`L57-60` di Migration 049). Di sisi `invoke-ai/index.ts:206-210`, klien bebas mengirim `client_operation_id` / `idempotency_key` berupa UUID apa saja tanpa verifikasi apakah operasi tersebut sudah pernah selesai.
- **Skenario Eksploitasi Nyata:**
  1. Penyerang memanggil `invoke-ai` (misal `face_analysis` 5 kredit) dengan `client_operation_id: K`. Saldo berkurang 5 kredit, Gemini dijalankan, hasil dikembalikan.
  2. Penyerang kemudian memanggil `invoke-ai` berulang kali menggunakan `client_operation_id: K` yang sama namun dengan foto wajah dan prompt yang berbeda-beda — `deduct_coins` selalu mengembalikan `true` tanpa memotong kredit lagi (`AI gratis tanpa batas`).
  3. Lebih fatal: penyerang memanggil `invoke-ai` dengan `client_operation_id: K` yang sama **dan** `messages`/`input` > 60.000 karakter untuk memicu circuit breaker `L995-998`, yang mengeksekusi `rollback()` dengan `p_coin_ref = K` (`L996`) sehingga 5 kredit awal ikut dikembalikan meski panggilan #1 sudah sukses!
- **Catatan Kompatibilitas FE:** `src/hooks/useInvokeAI.ts:104-115, 181` mengirim `clientOperationId` yang sama saat mencoba ulang `402 QUOTA_EXCEEDED -> use_coins: true`. Karena respons `402` di `L330-342` dikembalikan **sebelum** `deduct_coins` dipanggil, menolak `operationRef` yang sudah ada di `coin_transactions` **tidak** mematahkan alur konfirmasi kredit di frontend.
- **Rekomendasi Perbaikan:**
  - Cek lebih dulu di `invoke-ai` apakah `operationRef` sudah pernah tercatat di `coin_transactions` (atau tabel idempotency `ai_operations` khusus yang menyimpan `request_hash` dan `status`); jika sudah pernah dieksekusi, tolak dengan `409 Conflict` (`AI_OPERATION_DUPLICATE`) alih-alih menjalankan AI ulang atau mengizinkan `rollback()`.

---

### `[SEC-E02]` IDOR Lintas-Pengguna: Baca Riwayat Chat & Bajak `chat_session_summaries` via `session_id`
- **Lokasi:** `supabase/functions/invoke-ai/index.ts:100, 1465-1472, 2065-2086, 2150-2159`
- **Referensi Standar:** OWASP A01:2021 (Broken Access Control / IDOR) · CWE-639 · UU PDP No. 27 Tahun 2022
- **Akar Masalah:**
  `generateSessionSummary(supabaseService, session_id, user.id, ...)` (`L2055-2169`) menggunakan `supabaseService` (`service_role`, melewati RLS!) untuk membaca `chat_messages` hanya dengan filter `.eq('session_id', sessionId)` tanpa memeriksa apakah `chat_sessions` milik `sessionId` tersebut benar milik `user.id`. Selanjutnya di `L2150-2159`, fungsi melakukan `upsert({ session_id, user_id: userId, summary_text }, { onConflict: 'session_id' })` tanpa memfilter kepemilikan.
- **Skenario Eksploitasi Nyata:**
  Jika penyerang menebak/mendapat UUID `session_id` korban (misal lewat log/link/observasi), penyerang mengirim request `feature_slug: 'chatbot'`, `session_id: '<victim_uuid>'`, `message_count: 5` dengan akun penyerang sendiri (yang memiliki `chatbot_memory_consent = true`). Backend akan membaca hingga 40 pesan privat korban (`L2065-2070`), meringkasnya dengan AI, lalu menimpa kolom `user_id` di `chat_session_summaries` menjadi `user_id` penyerang (`L2153`) — membocorkan seluruh ringkasan keluhan kulit privat korban ke prompt sesi chat penyerang berikutnya (`L405-413`).
- **Rekomendasi Perbaikan:**
  - Validasi format UUID `session_id` di awal request.
  - Di `generateSessionSummary` maupun sebelum membaca/menulis apa pun terkait `session_id`, wajib verifikasi `chat_sessions` memiliki `.eq('id', sessionId).eq('user_id', userId)`, atau query `chat_messages` memakai `supabaseUser` (RLS-enforced).
  - Jangan pernah melakukan `upsert` yang dapat mengubah kepemilikan `user_id` baris eksisting.

---

### `[BE-E01]` Error DB `upsert` `tripay_invoices` Diabaikan Setelah Charge Tripay Berhasil
- **Lokasi:** `supabase/functions/tripay-invoice/index.ts:131-143`
- **Referensi Standar:** CWE-252 (Unchecked Return Value) · Integritas Pembayaran
- **Akar Masalah:**
  Setelah memanggil Tripay `/transaction/create` yang menciptakan tagihan nyata di payment gateway (`L104-121`), baris `L131-143` menjalankan `await supabaseService.from('tripay_invoices').upsert(...)` **tanpa mendestrukturisasi dan mengecek `{ error }`**.
- **Skenario Kegagalan:**
  Jika penulisan ke `tripay_invoices` gagal (misal constraint/timeout DB sementara), fungsi tetap merespons `200 OK` lengkap dengan `checkout_url` ke frontend (`L145-156`). User membayar uang sungguhan ke Tripay, lalu webhook gagal dengan `INVOICE_NOT_FOUND` dan user tidak pernah mendapat paket GLOW/PRO.
- **Rekomendasi Perbaikan:**
  - Tangkap `const { error: upsertErr } = await supabaseService.from('tripay_invoices').upsert(...)`. Jika `upsertErr` ada, log struktur `{ merchant_ref, reference: transaction.reference, user_id: user.id, error: upsertErr }` secara kritis di server dan kembalikan `500` agar user **tidak** diarahkan membayar tagihan yang tidak tercatat di DB (atau simpan draft `PENDING_INIT` sebelum call Tripay jika alur diubah).

---

### `[BE-E02]` False-Positive `PAID` ke Klien Saat Fallback Settlement Gagal (`tripay-check-status`)
- **Lokasi:** `supabase/functions/tripay-check-status/index.ts:94-135` (berdampak ke `src/pages/app/CheckoutPage.tsx:94` & `src/pages/admin/AdminTransactionsPage.tsx:159`)
- **Referensi Standar:** Business Logic Integrity · Standar Produksi #2
- **Akar Masalah:**
  Saat Tripay API mengembalikan `tripayStatus === 'PAID'` dan `invoice.status !== 'PAID'`, fungsi memanggil `supabaseService.rpc('process_tripay_payment', ...)` (`L102-106`). Jika RPC tersebut gagal (`rpcErr || !rpcResult?.success`), blok `L108-110` hanya memanggil `console.warn` dan membiarkan eksekusi berlanjut ke `L121`:
  `const currentStatus = (tripayStatus === 'PAID' || invoice.status === 'PAID') ? 'PAID' : invoice.status`
  lalu mengembalikan `{ success: true, status: 'PAID', is_paid: true }` (`L125-127`).
- **Skenario Kegagalan:**
  Jika `process_tripay_payment` menolak settlement (misal `AMOUNT_MISMATCH` atau error DB sementara), `CheckoutPage.tsx:94` langsung mengalihkan user ke `/payment-success` dengan lencana **LUNAS / PRO Aktif**, dan `AdminTransactionsPage.tsx:159` menampilkan pesan sukses *"Pass 30 hari pengguna telah aktif"*, padahal baris di `subscriptions` sama sekali belum terbuat!
- **Rekomendasi Perbaikan:**
  - Status `is_paid: true` dan `status: 'PAID'` ke frontend **hanya** boleh berasal dari `invoice.status === 'PAID'` yang sudah terkonfirmasi settle di DB. Jika `tripayStatus === 'PAID'` tetapi `process_tripay_payment` gagal, kembalikan `{ success: true, status: 'SETTLEMENT_PENDING', is_paid: false, settlement_error: true }` (atau HTTP error terstruktur) dan log alert untuk rekonsiliasi admin.

---

### `[BE-E03]` `rollback()` Mengabaikan `{ error }` PostgREST -> Selalu Klaim `credit_status: 'RELEASED'`
- **Lokasi:** `supabase/functions/invoke-ai/index.ts:1028-1035, 1614-1636`
- **Referensi Standar:** RFC 021 Invariant `INV-AI-ERR-03` · CWE-390 (Detection of Error Condition Without Action)
- **Akar Masalah:**
  Di Supabase JS v2, `await supabase.rpc(...)` tidak melempar exception ketika database menolak RPC — error dikembalikan di field `{ error }`. Fungsi `rollback()` (`L1614-1636`) tidak mengambil `{ error }` dari `await supabase.rpc('rollback_deduction', ...)` (`L1625`), bahkan menelan exception di `L1633-1635`. Akibatnya, blok `try { await rollback(...); creditStatus = 'RELEASED' }` (`L1029-1031`) **selalu** menghasilkan `creditStatus = 'RELEASED'` meskipun `rollback_deduction` gagal di PostgreSQL!
- **Dampak:** Mengkhianati invarian RFC 021 `INV-AI-ERR-03` dan membuat sistem salah mengabarkan ke pengguna bahwa AI Credits mereka sudah aman dikembalikan padahal belum kembali.
- **Rekomendasi Perbaikan:**
  - Periksa `const { error } = await supabase.rpc('rollback_deduction', ...)`; jika `error` ada, `throw error`, dan pastikan `catch` di `rollback()` me-rethrow (atau kembalikan boolean sukses) agar caller `L1032-1035` secara jujur mengisi `creditStatus = 'PENDING'` jika refund gagal.

---

### `[BE-E04]` `supabase/config.toml` Kehilangan `[functions.tripay-webhook]` (`verify_jwt = false`) & Menyimpan Fungsi Mati `xendit-invoice`
- **Lokasi:** `supabase/config.toml:416-425`
- **Referensi Standar:** Deployment & Payment Infrastructure Integrity
- **Akar Masalah:**
  `supabase/config.toml` hanya mendeklarasikan `[functions.xendit-invoice]` (yang foldernya sudah tidak ada di `supabase/functions/`), sementara kelima fungsi aktif — khususnya `[functions.tripay-webhook]` — tidak dideklarasikan di `config.toml`.
- **Dampak Produksi:**
  Pada Supabase Edge Functions, nilai default `verify_jwt` adalah `true`. Tripay callback server eksternal tidak memiliki Supabase user JWT (autentikasinya mengandalkan HMAC `X-Callback-Signature`). Jika suatu saat fungsi di-deploy via `supabase functions deploy` standar tanpa flag manual `--no-verify-jwt`, seluruh webhook pembayaran Tripay akan ditolak oleh gateway Supabase dengan `401 Missing authorization header`!
- **Rekomendasi Perbaikan:**
  - Hapus blok mati `[functions.xendit-invoice]` dan daftarkan secara eksplisit seluruh 5 fungsi aktif (`invoke-ai`, `tripay-invoice`, `tripay-check-status`, `admin-set-api-key` dengan `verify_jwt = true`, serta `tripay-webhook` dengan `verify_jwt = false` yang dilindungi verifikasi signature HMAC).

---

## 4. Temuan P1 — Risiko Tinggi (13 Temuan)

### `[SEC-E03]` Open Redirect / Injection via Header `Origin` Tidak Terpercaya (`tripay-invoice`)
- **Lokasi:** `supabase/functions/tripay-invoice/index.ts:79, 95-99`
- **Referensi:** OWASP A01:2021 · CWE-601 (URL Redirection to Untrusted Site)
- **Detail:** `const origin = req.headers.get('origin') ?? 'http://localhost:5173'` langsung disuntikkan ke `return_url`, `product_url`, dan `image_url` yang dikirim ke Tripay. Header HTTP `Origin` dapat dipalsukan dari curl/klien non-browser ke domain phishing (`https://evil.example`), sekaligus merusak `return_url` ketika aplikasi Capacitor mobile mengirim `origin: capacitor://localhost`.
- **Rekomendasi:** Validasi `origin` terhadap allowlist domain resmi Skincluv atau gunakan `Deno.env.get('APP_BASE_URL')` sebagai canonical web return URL.

---

### `[SEC-E04]` Prompt Injection via Spread `input_context` & Kurangnya Validasi Input Ketat (`invoke-ai`)
- **Lokasi:** `supabase/functions/invoke-ai/index.ts:99-114, 121-131, 421-429, 927-942, 1078, 1121`
- **Referensi:** OWASP LLM01:2025 (Prompt Injection) · CWE-20 (Improper Input Validation)
- **Detail:**
  1. `L421-427`: `...(input_context ?? {})` di-spread **sesudah** field terpercaya (`user_name`, `skin_type`, `skin_concerns`, `analysis_notes`), sehingga klien jahat dapat menimpa variabel template DB seperti `{{skin_type}}` atau `{{analysis_notes}}` dengan instruksi injection ke dalam `systemPrompt`!
  2. `L112-132`: Tidak ada allowlist `feature_slug` (`['face_validation', 'face_analysis', 'ingredient_scan', 'chatbot']`). Karena `universal_ai` aktif di `ai_features` (`is_active = true`, `L121`), klien dapat mengirim `feature_slug: 'universal_ai'` dan hanya gagal di `L162` setelah memicu query DB ekstra.
  3. Tidak ada batas panjang/tipe untuk `messages` (jumlah item, `role` hanya boleh `'user'|'assistant'`, panjang karakter), `input_context.image_base64` (ukuran byte/base64 DoS + asumsi `mimeType: 'image/jpeg'` di `L937`), atau validasi UUID `session_id`.
  4. `L1078` & `L1121`: `messages.at(-1)?.content?.slice(0, 200)` akan melempar `TypeError: .slice is not a function` dan membuat request sukses **crash ke 500** sesudah kredit/kuota dipotong jika `content` berupa array multimodal!
- **Rekomendasi:** Definisikan skema validasi payload ketat (Zod atau validator eksplisit), kunci `feature_slug` ke enum 4 fitur, whitelist field aman dari `input_context` secara eksplisit (jangan pernah spread mentah menimpa field DB), dan ekstrak teks aman sebelum `.slice()`.

---

### `[SEC-E05]` RBAC Terlalu Longgar (`is_admin`), Target Vault Secret Tanpa Allowlist, & Tanpa Audit Log (`admin-set-api-key`)
- **Lokasi:** `supabase/functions/admin-set-api-key/index.ts:30-33, 40-61, 149-171` (terkait Migration 073: `is_admin()` vs `has_role()`)
- **Referensi:** OWASP A01:2021 · CWE-269 · Kontrol Internal Keuangan
- **Detail:**
  1. `L30` mengecek `is_admin()`, yang sejak Migration 073 mencakup role `business_lead` (padahal pengelolaan API key provider & Supabase Vault adalah wewenang teknis `super_admin` / `tech_lead` melalui `has_role('tech_lead')`).
  2. `L150-161` tidak membatasi `secret_name` ke allowlist kunci AI — seorang admin/akun terkompromi bisa menimpa secret non-AI atau melakukan probing `secret_name` lewat `action: 'test_connection'` (`L54-61`, meski hanya mengirimnya sebagai API key ke provider eksternal) dan `secret_value` opsional menimpa kunci yang dipakai ke endpoint provider eksternal.
  3. `L157-166` menulis ke Vault (`set_vault_secret`) **tanpa mencatat** aksi perubahan kredensial ke tabel `admin_audit_logs`.
- **Rekomendasi:** Ganti gate menjadi `has_role('tech_lead')`, terapkan allowlist ketat untuk `secret_name` (`gemini_api_key`, `claude_api_key`, `groq_api_key`, `openai_api_key`, `tavily_api_key`, `brave_api_key`) dan runtime allowlist untuk `provider`, serta catat setiap mutasi Vault ke `admin_audit_logs`.

---

### `[SEC-E06]` Verifikasi Signature Webhook Non-Constant-Time, Tanpa Validasi `X-Callback-Event`, & Status Terminal Tripay Terabaikan
- **Lokasi:** `supabase/functions/tripay-webhook/index.ts:14, 29-32, 35, 42-57` + `supabase/functions/tripay-check-status/index.ts:94-121`
- **Referensi:** OWASP A02/A08 · CWE-208 (Observable Timing Discrepancy) · Integritas Siklus Tagihan
- **Detail:**
  1. `tripay-webhook:29`: `expectedSig !== callbackSignature` menggunakan perbandingan string biasa (rentan timing attack) dan tidak menormalisasi huruf besar/kecil (`.toLowerCase()`). Web Crypto API menyediakan `crypto.subtle.verify('HMAC', ...)` yang aman secara waktu konstan.
  2. Tidak memeriksa header `X-Callback-Event === 'payment_status'` dari Tripay sebelum memproses payload, tidak memvalidasi bahwa `merchant_ref` adalah string valid non-kosong sebelum memanggil `process_tripay_payment`, tidak memeriksa `Number.isFinite(amountReceived)` (`NaN` bisa ter-serialisasi jadi `null` di JSON RPC), dan mengabaikan `{ error }` pada `tripay_callback_logs.insert` (`L45-52`).
  3. Baik `tripay-webhook:54-57` maupun `tripay-check-status:94-121` **tidak pernah** menyinkronkan status `EXPIRED`, `FAILED`, atau `REFUND` dari Tripay ke kolom `tripay_invoices.status`, sehingga tagihan yang sudah kedaluwarsa di payment gateway tetap terlihat `UNPAID` selamanya di database dan dashboard admin.
- **Rekomendasi:** Pakai `crypto.subtle.verify`, validasi `X-Callback-Event`, validasi `merchant_ref` & `Number.isFinite(amountReceived)`, log error callback insert, dan sinkronkan status terminal (`EXPIRED`/`FAILED`) dari `UNPAID` secara aman (tanpa pernah men-downgrade invoice `PAID` menjadi non-`PAID`, atau menandai status `REFUND` terpisah).

---

### `[BE-E05]` Auto-Enrichment Merusak Status `is_verified` & `occurrence_count`, Injection Prompt OCR, & Background Call Tanpa `waitUntil`
- **Lokasi:** `supabase/functions/invoke-ai/index.ts:504-505, 1768-1780, 1802, 1859-1873`
- **Referensi:** Integritas Basis Pengetahuan Klinis · Invarian #6
- **Detail (Bug Data Corruption Kritis):**
  1. Di `enrichMissingIngredientsWithGemini()` (`L1768-1779`), pengecekan bahan yang sudah ada memakai `.in('canonical_name', validCandidates.slice(0, 15))` yang bersifat **case-sensitive** di PostgreSQL! Jika DB sudah menyimpan `'Niacinamide'` (`is_verified = true`, `occurrence_count = 42`), dan OCR atau Gemini mengembalikan `'niacinamide'` atau nama yang berbeda huruf besar/kecil atau menghasilkan `canonical_name: 'Niacinamide'` di output Gemini (`L1849`), pengecekan awal lolos lalu `L1859-1873` menjalankan `upsert({ ..., is_verified: false, occurrence_count: 1 }, { onConflict: 'canonical_name' })`. Karena default Supabase `.upsert()` adalah `ignoreDuplicates: false`, baris yang sebelumnya terverifikasi admin **ditimpa menjadi `is_verified = false` dan `occurrence_count = 1`**!
  2. `L1802`: Variabel `name` (berasal dari input chat/OCR tidak terpercaya) disisipkan langsung ke prompt tanpa sanitasi/pembatas.
  3. `L504-505`: Pemanggilan `enrichMissingIngredientsWithGemini(...)` di mode `chatbot` adalah satu-satunya background promise di `invoke-ai` yang **tidak** dibungkus `scheduleBackground(...)`, sehingga rentan diputus mendadak oleh runtime Deno ketika HTTP response selesai dikirim.
- **Rekomendasi:** Gunakan `ignoreDuplicates: true` (atau `INSERT ... ON CONFLICT DO NOTHING`), lakukan pencocokan case-insensitive sebelum memanggil Gemini, sanitasi kandidat nama bahan, dan bungkus `L504` dengan `scheduleBackground(...)`.

---

### `[BE-E06]` Salah Rute API Key Lintas-Provider, Gemini Key di URL Query, & Ketimpangan Timeout/Error Typing di `aiProviders.ts`
- **Lokasi:**
  - `supabase/functions/invoke-ai/index.ts:1937-1962, 2094-2122`
  - `supabase/functions/_shared/aiProviders.ts:172, 245-253, 311-320, 371-386, 398-409`
- **Referensi:** Resilience & Fallback (#3) · Security Hygiene (OWASP API2/CWE-598)
- **Detail:**
  1. `invoke-ai:1937-1962` (`extractMemoryWithAi`): Saat `model.provider === 'anthropic'`, jika lookup Vault `gemini_api_key` gagal atau kosong, fungsi tetap membiarkan `callProvider = 'google'` (default awal `L1937`) namun dengan `callKey = apiKey` (kunci Anthropic!) -> mengirim Anthropic API key ke endpoint Google Gemini! Demikian pula di `generateSessionSummary` (`L2098-2112`): jika `gemini_api_key` null tanpa throw, tetap memanggil Google memakai kunci non-Google.
  2. `_shared/aiProviders.ts:172`: `callGemini` mengirim API key di URL `?key=${apiKey}` alih-alih header `x-goog-api-key`, berisiko tercatat dalam proxy/network logs.
  3. `_shared/aiProviders.ts:245-253`: Ketika seluruh attempt Gemini terkena `AbortError` atau network error tanpa HTTP status, `lastStatus` dan `lastErr` tidak pernah diisi, sehingga fungsi salah melempar `httpStatus: 503` (`AI_TEMPORARILY_UNAVAILABLE`) bukannya `504` (`AI_REQUEST_TIMEOUT`). Juga `L218` tidak menjaga kemungkinan response `200 OK` non-JSON.
  4. `_shared/aiProviders.ts:311-320` (`callClaude`) & `L374-386` (`callGroq`): Tidak memiliki `AbortController` timeout sama sekali dan melempar `Error` biasa bukan `AiProviderError`, sehingga saat Claude/Groq mengalami 429/503/400, pemetaan error terstruktur `INV-AI-ERR-01/02` di `invoke-ai:1038-1068` gagal dan jatuh ke `502 AI_SERVICE_ERROR` generik! Selain itu `callGroq` (`L371`) diam-diam memangkas `max_tokens` hingga maksimal `800`.
  5. `_shared/aiProviders.ts:11, 398-408`: Tipe `AiRequestOptions.provider` mencakup `'openai'`, tetapi `callAiProvider` tidak punya `case 'openai'` dan melempar `Unsupported AI provider: openai`. (Admin di `AdminModelsPage` masih punya opsi UI untuk `openai`).
- **Rekomendasi:** Perbaiki resolusi API key background helper agar fail-closed bila kunci provider target tidak ada; pindahkan Gemini key ke header `x-goog-api-key`; seragamkan timeout `AbortController`, retry/status capture (termasuk `504` pada `AbortError`), dan `AiProviderError` untuk Claude/Groq/OpenAI (atau blokir `'openai'` sampai implementasinya ada).

---

### `[BE-E07]` Tidak Ada Timeout HTTP Eksternal di Tripay & Web Search + `saveToCache` Tanpa `waitUntil`
- **Lokasi:**
  - `supabase/functions/tripay-invoice/index.ts:104-113`
  - `supabase/functions/tripay-check-status/index.ts:74-82`
  - `supabase/functions/_shared/searchProvider.ts:261-275, 302-308, 398`
- **Referensi:** Resilience & Fallback (#3) · Handoff `015` & `021`
- **Detail:**
  1. `callTavily` (`L261`) dan `callBrave` (`L302`) serta kedua endpoint `fetch` ke Tripay (`tripay-invoice:104`, `tripay-check-status:74`) tidak memasang `AbortSignal.timeout`. Jika API Tavily lambat sebelum memanggil Gemini, seluruh SLA chatbot ikut hang.
  2. `tripay-invoice:113` memanggil `await tripayRes.json()` tanpa mengecek `content-type` atau try/catch khusus — jika Tripay/Cloudflare mengembalikan halaman error HTML 502/504, JSON.parse langsung crash ke `500` mentah.
  3. `searchProvider.ts:398` memanggil `saveToCache(supabase, ...).catch(() => {})` tanpa `EdgeRuntime.waitUntil(...)`, berbeda dengan `fetchFromCache` (`L221-223`) yang sudah dilindungi. Deno dapat mematikan worker sebelum cache tertulis ke `skincluv_knowledge_cache`.
- **Rekomendasi:** Tambahkan `signal: AbortSignal.timeout(...)` (misal 6–8 detik untuk search, 12–15 detik untuk Tripay), parse response secara defensif (`res.text()` lalu `JSON.parse`), dan bungkus `saveToCache` di `EdgeRuntime.waitUntil`.

---

### `[BE-E08]` Fallback Harga Hardcoded & Missing Filter `is_active` pada `subscription_tiers` (`tripay-invoice`)
- **Lokasi:** `supabase/functions/tripay-invoice/index.ts:51-58`
- **Referensi:** Invarian Arsitektur #18 (Pricing Integrity & Non-Derived Invoice Billing)
- **Detail:** `tripay-invoice` mengambil `price_idr` dari `subscription_tiers` tanpa mengecek `.eq('is_active', true)` dan mengabaikan `{ error }`. Jika query DB gagal atau harga diubah menjadi non-integer/error, `L57` diam-diam jatuh ke harga hardcoded `25000` / `49000` — melanggar prinsip harga aktual dari database dan bisa membuat checkout salah tarif jika paket di-promo/ubah atau dinonaktifkan.
- **Rekomendasi:** Tambahkan `.eq('is_active', true)`, tangani `{ error }` dengan fail-closed (`503` jika DB gagal / `404` jika paket nonaktif), dan hapus fallback angka harga hardcoded.

---

### `[BE-E09]` 10 Error TypeScript di `invoke-ai/index.ts` Terlewat dari Build Pipeline
- **Lokasi:** `supabase/functions/invoke-ai/index.ts:209, 679, 1203, 1209, 1214, 1251, 1329, 1330, 1341`
- **Referensi:** Standar Produksi #5 & #6 (Type Safety & Clean Build)
- **Detail:** Perintah `npx tsc -p supabase/functions/tsconfig.json --noEmit` gagal dengan 10 error (`requestedDatePeriod` possibly null di `L679`, `operationRef` inferred literal template UUID di `L209`, akses properti `unknown`/`{}` di `L1203-1341`). Script `"build"` di `package.json` hanya memeriksa `src/` sehingga error ini lolos tak terdeteksi.
- **Rekomendasi:** Perbaiki seluruh 10 error tipe ini (sekalian definisikan interface terstruktur untuk hasil `face_analysis` & `ingredient_scan`) dan tambahkan pengecekan `tsc -p supabase/functions/tsconfig.json --noEmit` ke checklist verifikasi.

---

### `[SEC-E07]` Kebocoran Pesan Error Internal & DTO Berlebih ke Klien (`tripay_*`, `admin-set-api-key`, `invoke-ai`)
- **Lokasi:**
  - `supabase/functions/invoke-ai/index.ts:1585-1586` (melepas `${err.name}: ${err.message}` ke klien saat unhandled error)
  - `supabase/functions/tripay-invoice/index.ts:118, 159` (melepas JSON Tripay / `err.message`)
  - `supabase/functions/tripay-check-status/index.ts:132, 138` (`tripay_detail: transactionData` membuang seluruh objek gateway ke respons; `L138` bocor `err.message`)
  - `supabase/functions/admin-set-api-key/index.ts:145, 165, 174` (melepas error provider/Vault mentah; `callErr.message` pada Claude/Groq masih memuat raw body upstream)
- **Referensi:** OWASP A05:2021 (Security Misconfiguration / Improper Error Handling) · CWE-209 · RFC 021 `INV-AI-ERR-01`
- **Detail:** `CheckoutPage.tsx:70, 91` dan `AdminTransactionsPage.tsx` perlu dicek field `tripay_detail` apa saja yang benar-benar dipakai di UI sebelum menyempitkan DTO `tripay-check-status`, sementara seluruh pesan exception 500 wajib digeneralisasi ke user dan detail penuh hanya dicatat di `console.error` / log DB internal.

---

### `[COMP-E01]` Kesenjangan Kepatuhan Invarian 19 (Non-Terapeutik) & Invarian 4/5 (UU PDP Privacy)
- **Lokasi:**
  - `supabase/functions/invoke-ai/index.ts:442-450, 705, 811-814, 820, 828, 857, 1255`
  - `supabase/functions/_shared/searchProvider.ts:98-111`
- **Referensi:** `AGENTS.md` Invarian #4 (UU PDP), Invarian #5 (Sanitasi Tavily), & Invarian #19 (Non-Therapeutic Claim Boundary)
- **Detail:**
  1. **Invarian 19 (Teks UI & Prompt):** Baris `L1255` menghasilkan fallback `why_recommended` yang dikirim langsung ke UI frontend berisi kata terlarang `"secara dermatologis"`. Selain itu, prompt di `L705` (`'DIAGNOSIS HISTORIS > 14 HARI'`), `L811` (`'observasi medis murni'`), `L814` (`'KONTRAK KLINIS MUTLAK'`), `L820` (`'diagnosis baru'`), `L828` (`'asisten dermatologi'`) terus memancing LLM menyebut terminologi medis tereservasi (`Diagnosis, Medis, Klinis, Dermatologis`) dalam jawaban ke user!
  2. **Invarian 4 (Memory Consent di `face_analysis`):** `invoke-ai:442-450` & `L1177-1189` membaca dan menginjeksi `user_clinical_memories` untuk `face_analysis` tanpa memeriksa `hasMemoryConsent` (`profiles.chatbot_memory_consent`). Walau difilter ke alergi/sensitivitas untuk keselamatan, secara transparansi UU PDP pengguna yang menolak/mencabut consent memori berhak agar datanya tidak terus diproses diam-diam (atau semestinya tabel alergi dipisah jelas dari memori chatbot).
  3. **Invarian 5 (PII Leakage di `extractSkincareEntities`):** `searchProvider.ts:98-111` menangkap **setiap kata berawalan huruf kapital ≥ 3 huruf** dari riwayat percakapan (kecuali daftar pendek `stopWords` 34 kata). Ini berpotensi mengirim nama orang, nama dokter/klinik, kota, atau tempat tinggal ke API pihak ketiga Tavily/Brave.
- **Rekomendasi:** Ganti seluruh diksi terlarang Invarian 19 di `invoke-ai` (ganti `dermatologis` -> `kosmetika`, `diagnosis` -> `pemetaan kondisi kulit`, `medis/klinis` -> `observasi perawatan kulit`); putuskan apakah filter alergi wajah memakai kolom profil alergi terpisah atau mematuhi consent UU PDP; dan ganti ekstraksi kapital bebas di `searchProvider.ts` dengan pencocokan entitas skincare terkurasi / daftar brand terdaftar.

---

### `[BE-E10]` Race Rate-Limit, Filter Klinis Fail-Open, Bug String Kosong Product Matcher, & `.limit()` Tanpa `order`
- **Lokasi:** `supabase/functions/invoke-ai/index.ts:175-203, 873, 878, 1290, 1350-1360, 1690-1713`
- **Detail:**
  1. **Rate-Limit TOCTOU Race (`L175-203`):** `INSERT` ke `rate_limit_log` ditunda ke background `scheduleBackground(rateLimitLogPromise)` setelah `select(count)` selesai. Permintaan paralel/burst bersamaan tetap melihat `count = 0` hingga semuanya lolos menembus AI provider berbayar sebelum baris log pertama selesai tersimpan!
  2. **Fail-Open Clinical Filter (`L1350-1360`):** Jika query `ingredient_interactions` gagal sehingga `verifiedInteractions.length === 0`, filter `danger_combos` melakukan `return true` (meloloskan output mentah AI tanpa verifikasi deterministik DB — melemahkan Invarian #6).
  3. **Empty-String Substring Bug di `matchProductsFromIngredients` (`L1697-1713`):** Jika satu bahan di `recommended_ingredients` atau `p.key_ingredients` menghasilkan string kosong `""` setelah `normalizeIngredientName()`, ekspresi `pi.includes("") || "".includes(pi)` bernilai **`true` untuk semua produk** dan menaikkan `matchScore` secara palsu! Juga query `products` (`L1690-1693`) & `skincare_ingredients` (`L1286-1290` `limit(500)`) tidak memakai `.order(...)` / filter spesifik sehingga jika katalog melampaui batas limit, entitas (termasuk bahan terlarang BPOM di `L878` `limit(100)`) bisa terpotong acak!

---

### `[ARCH-E01]` God-File Monolith `invoke-ai/index.ts` (2.169 Baris)
- **Lokasi:** `supabase/functions/invoke-ai/index.ts` (2.169 baris; 3,6x batas 600 baris `role-simplifier`, >7x batas ideal ≤ 300 baris)
- **Detail:** Satu file mencampur 12 tanggung jawab sekaligus: CORS/Auth, validasi request, rate-limit, SHA-256 face scan cache, kuota/koin & rollback, Vault key lookup, memory & session summary context, temporal date parser, clinical rules & BPOM injection, web search orchestration, WPS safety scoring, product matching engine, flywheel auto-enrichment, AI memory extraction, dan attachment intent resolver. Kompleksitas inilah akar mengapa 10 error TypeScript, IDOR `session_id`, dan bug `is_verified` tersembunyi tanpa terdeteksi.
- **Rekomendasi:** Saat mengeksekusi perbaikan Fase 2 (**Batch 2B**), langsung pecah menjadi arsitektur modular `supabase/functions/invoke-ai/` dengan sub-modul fokus `≤ 300` baris (mis. `types.ts`, `authQuota.ts`, `contextBuilder.ts`, `temporalParser.ts`, `facePipeline.ts`, `ingredientPipeline.ts`, `productMatcher.ts`, `backgroundTasks.ts`, `attachments.ts`, `index.ts` router tipis).

---

## 5. Temuan P2 — Sedang / Hygiene (4 Temuan)

1. **`[SEC-E08]` Wildcard CORS `Access-Control-Allow-Origin: '*'` (`supabase/functions/_shared/cors.ts:5`):**
   - Dipakai di semua Edge Function termasuk `admin-set-api-key` dan endpoint pembayaran. Sebaiknya ganti helper `getCorsHeaders(req)` berbasis allowlist origin resmi (`https://skincluv.com`, domain produksi/staging, `capacitor://localhost`, `http://localhost:5173`) + `Vary: Origin`.
2. **`[BE-E11]` Celah Attachment Resolver & Cost Amplification `message_count` (`invoke-ai/index.ts:1464-1465, 1489, 1509-1520`):**
   - `L1489`: Fallback on-demand RPC `get_chatbot_user_context` tidak memeriksa tag `[INTENT:SHOW_HISTORICAL_*]`.
   - `L1509`: Jika `requestedDatePeriod` pernah terset namun AI mengeluarkan `[INTENT:SHOW_LATEST_FACE_SCAN]`, cabang `else if` tetap tertutupi oleh `|| requestedDatePeriod` di `L1509`.
   - `L1464-1465`: Pemicu background `generateSessionSummary` mempercayai integer `message_count` dari payload klien (`msgCount >= 4`) tanpa menghitung ulang di DB atau verifikasi kepemilikan.
3. **`[BE-E12]` Log Telemetri Tanpa Cek Error & Data Dummy Nomor Telepon Tripay (`invoke-ai/index.ts:239, 1072, 1115, 1978, 2128` & `tripay-invoice/index.ts:88`):**
   - Kelima `ai_request_logs.insert` di `invoke-ai` tidak memeriksa `{ error }`, dan log error tidak konsisten untuk kegagalan di background helpers (`extractMemoryWithAi` / `generateSessionSummary`).
   - `tripay-invoice:88` mengirim nomor telepon dummy statis `'081234567890'` ke Tripay untuk semua user (masalah kepatuhan data pelanggan/ewallet jika suatu saat mengaktifkan channel berbasis nomor HP).
4. **`[BE-E13]` Hash Cache 32-bit `djb2` & Urutan Override `alwaysSafeNeutral` (`_shared/searchProvider.ts:177-186` & `invoke-ai/index.ts:1299-1325`):**
   - `hashQuery` menggunakan 32-bit `djb2` (`h >>> 0`) yang secara teoretis berpeluang collision (sebaiknya migrasi perlahan ke SHA-256 saat refactor cache).
   - Di `invoke-ai:1299-1325`, blok `alwaysSafeNeutral` dijalankan *sesudah* DB `verifiedMatches` tanpa `else`, dan mengecek `itemName.startsWith(safe + ' ')` yang berisiko salah mengklasifikasikan bahan turunan (misal `'water soluble retinol'` atau `'mineral oil ...'`) jika tidak akurat.

---

## 6. Cek Keselarasan Kontrak FE ↔ BE & Invarian `AGENTS.md`

| Endpoint Edge Function | Caller Frontend Terverifikasi | Temuan Kesenjangan Kontrak |
| :--- | :--- | :--- |
| `invoke-ai` | `src/hooks/useInvokeAI.ts:110` | **Cocok sebagian**, namun `useInvokeAI.ts` (`L137-143`, `L200-204`) kadang memeriksa `INSUFFICIENT_CREDITS` / `QUOTA_EXCEEDED`, sedangkan `invoke-ai:352` mengembalikan JSON polos 402 tanpa `code: 'INSUFFICIENT_CREDITS'`. |
| `tripay-invoice` | `src/pages/app/CheckoutPage.tsx:144` | **Cocok**, tetapi `CheckoutPage` mengharapkan URL HTTPS terpercaya (`window.location.href = data.checkout_url`) — perlu mitigasi `return_url` untrusted origin di backend. |
| `tripay-check-status` | `CheckoutPage.tsx:82`, `PaymentSuccessPage.tsx:25`, `AdminTransactionsPage.tsx:150` | **Bahaya P0 (`[BE-E02]`):** Seluruh caller mempercayai `data.is_paid || data.status === 'PAID'` dan langsung redirect ke halaman sukses / tampilkan toast aktif, meski settlement RPC gagal! Selain itu, `PaymentSuccessPage.tsx:70-72` & `133` masih memuat fallback harga & kuota statis yang perlu dicek di Fase 4. |
| `admin-set-api-key` | `AdminModelsPage.tsx:153, 223` | **Cocok** (`test_connection` dan default set Vault secret), namun di Fase 6 perlu dipastikan error & feedback konsisten dengan pembatasan `has_role('tech_lead')`. |
| `tripay-webhook` | External Tripay Server | **Blocker P0 (`[BE-E04]`):** Tidak terdaftar di `supabase/config.toml` (`verify_jwt = false`). |

---

## 7. Checklist Kesiapan Eksekusi & Diff Allowlist Verification

- **Read-Only Session Lock:** Aktif (`.agents/.readonly-session` terverifikasi ada).
- **Perintah Diff Check (saat penyusunan):** Akan diverifikasi via `git status --short` & `git diff --name-only` untuk membuktikan `0` file di `src/` atau `supabase/` diubah selama Fase 2 Audit.
- **Usulan Pembagian Eksekusi Fase 2 (Menunggu Persetujuan User):**
  - **Batch 2A (Payment, Admin Vault, Config & Shared Modules):**
    - Sub-batch 2A.1: `supabase/config.toml`, `supabase/functions/_shared/cors.ts`, `tripay-invoice/index.ts`, `tripay-webhook/index.ts`, `tripay-check-status/index.ts`.
    - Sub-batch 2A.2: `admin-set-api-key/index.ts`, `_shared/aiProviders.ts`, `_shared/searchProvider.ts`, dan buat kontrak API tunggal `docs/contract/api-specs.md`.
  - **Batch 2B (Hardening `invoke-ai` + Pecah God-File ke Modul ≤ 300 Baris):**
    - Menutup seluruh P0/P1 di `invoke-ai` (`[SEC-E01]`, `[SEC-E02]`, `[BE-E03]`, `[SEC-E04]`, `[BE-E05]`, `[BE-E06]`, `[COMP-E01]`, `[BE-E10]`, `[BE-E09]`) **sekaligus** memecah 2.169 baris monolith menjadi modul fokus `≤ 300` baris di `supabase/functions/invoke-ai/` dengan `tsc -p supabase/functions/tsconfig.json --noEmit` lulus **0 error**.
