# Laporan Audit Read-Only Fase 5: Akun, Paket/Checkout, Riwayat Transaksi/Credits, Privasi & FAQ

- **Tanggal:** 2026-12-12
- **Peran Pelaksana:** `role-asisten` dengan 3 auditor paralel (`Billing/Checkout`, `Profile/Skin/Notifications`, `History/Privacy/FAQ`, Mode **Audit-Only / Read-Only**)
- **Handoff Acuan:** [`docs/handoff/044-asisten-to-frontend-backend-security-phase5-account-billing-privacy-faq-audit.md`](../handoff/044-asisten-to-frontend-backend-security-phase5-account-billing-privacy-faq-audit.md)
- **Baseline Commit:** `f7ddf3b` (`feat(scan-history): phase 4b batch 4b-4 is_repeat filter, zero-score fix & modular split`)
- **Mode Verifikasi:** Audit Statis Read-Only (`0` perubahan kode aplikasi di `src/` dan `supabase/`)
- **Profil Risiko Modul:** **Ketat / Kritis** (transaksi uang & Tripay webhook/settlement, mutasi AI Credits, penghapusan akun & data biometrik **UU PDP No. 27/2022**, serta klaim batas harga/kuota/medis **Invarian 4, 13, 15, 18, 19, 20, 22, 23**).

---

## 1. Ringkasan Eksekutif & Inventaris Ukuran Berkas

Audit *line-by-line* serta pemeriksaan silang (*cross-check*) ke Edge Functions (`tripay-invoice`, `tripay-check-status`, `tripay-webhook`, `invoke-ai`), skema PostgreSQL & migrasi (`Migration 001`–`095`), store Zustand (`authStore.ts`), router (`App.tsx`), CSS Cluv (`src/styles/cluv/`), serta `oxlint` meninjau **seluruh 12 halaman aplikasi tersisa** (`5.393` baris) bersama **3 modul pendamping** (`523` baris) dengan total **`5.916` baris kode**, mencakup pula `PricingPage.tsx` dan `NotificationsPage.tsx` agar 100% seluruh `src/pages/app/` dan `src/pages/profile/` tercakup.

Ditemukan **20 kelompok temuan terverifikasi (`[ACC-01]`–`[ACC-20]`): `10 P0 Blocker`, `7 P1 High`, `3 P2 Medium/Hygiene`**, serta **`10` dari `12` halaman** melebihi batas ketat `≤ 300` baris (`304` hingga `758` baris). Selain itu, **seluruh `10/10` sisa warning `oxlint` di repository** berada pada berkas-berkas Fase 5 ini.

### Inventaris Berkas Target (Target Modular `≤ 300` Baris/Berkas)

| Berkas Target | Baris (`wc -l`) | Status Ukuran | Keparahan Tertinggi |
| :--- | :---: | :---: | :--- |
| [`src/pages/app/AppFaqPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/AppFaqPage.tsx) | **758** | **`2.5×` Melebihi batas** | P0 (Link `/profile/privacy` → 404, kuota Universal palsu, harga hardcoded, Invarian 19) |
| [`src/pages/app/PrivacyCenterPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/PrivacyCenterPage.tsx) | **711** | **`2.4×` Melebihi batas** | P0 (Bypass konfirmasi email kosong, trap `signOut()` pasca-hapus akun, Invarian 4/20 & ekspor parsial) |
| [`src/pages/app/TransactionHistoryPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/TransactionHistoryPage.tsx) | **552** | **`1.8×` Melebihi batas** | P1 (Search broken `'skincluv pro'`, `REFUND` salah klasifikasi, over-fetch kolom admin, UI error/retry kosong) |
| [`src/pages/app/CoinHistoryPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/CoinHistoryPage.tsx) | **552** | **`1.8×` Melebihi batas** | P0 (Potongan `admin_adjustment` negatif dibalik jadi pemasukan `+Credits`) |
| [`src/pages/app/CheckoutPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/CheckoutPage.tsx) | **533** | **`1.8×` Melebihi batas** | P0 (`GLOW` tampil `PRO`, `SETTLEMENT_PENDING` jadi `BELUM DIBAYAR`, VA palsu `INV-...`, leak QR & redirect) |
| [`src/pages/app/ProfilePage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/ProfilePage.tsx) | **487** | **`1.6×` Melebihi batas** | P0 (`quota_usage` tanpa `subscription_id`, Zombie Pass, logout tanpa `clearClientSessionArtifacts`) |
| [`src/pages/profile/ProfileSkinPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/profile/ProfileSkinPage.tsx) | **443** | **`1.5×` Melebihi batas** | P0 (Fetch tanpa `.eq('is_active', true)` → wipe form ke `'normal'`, race `23505`, Invarian 13/19) |
| [`src/pages/app/AppPricingPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/AppPricingPage.tsx) | **381** | **`1.3×` Melebihi batas** | P0 (Timpa data DB `subscription_tiers`, coret harga palsu, klaim `"85% Sahabat"`, `1 Jan 1970` jika `expires_at` null) |
| [`src/pages/app/PricingPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/PricingPage.tsx) | **339** | **`1.1×` Melebihi batas** | P0 (`"Bebas Biaya"` di paket berbayar, Invarian 19 `"diagnosis medis"`, `useScrollReveal` card hilang pasca-load) |
| [`src/pages/profile/ProfileBillingPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/profile/ProfileBillingPage.tsx) | **304** | **Melebihi batas (+4)** | P0 (`quota_usage` tanpa `subscription_id`, Invarian 19 `"klinis"`/`"dermatologi"`, `"tanpa biometrik"` kontradiksi UU PDP) |
| [`src/pages/app/PaymentSuccessPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/PaymentSuccessPage.tsx) | **193** | Lulus (`≤ 300`) | P0 (Selebrasi palsu `LUNAS`/`PRO` walau `UNPAID`/`SETTLEMENT_PENDING`, injeksi `.or(...)`, `INV-PRO` & harga hardcoded) |
| [`src/pages/app/NotificationsPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/NotificationsPage.tsx) | **140** | Lulus (`≤ 300`) | P1 (Doctrine #4 + `.cluv-empty`/`.cluv-py-12` mati, `animate-spin`, `.cluv-canvas-grid` 1 kolom) |
| [`src/utils/subscriptionHelpers.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/subscriptionHelpers.ts) | **88** | Lulus (`≤ 300`) | P1 (Expiry `NaN` fail-open aktif, `getDaysRemaining` tanpa cek `active`/`NaN`, default `face_validation: 1`, 7× `any`) |
| [`src/hooks/useNotifications.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useNotifications.ts) | **148** | Lulus (`≤ 300`) | P1 (Event badge topbar sebelum `localStorage` ditulis, 4 query tanpa `.error`/sequence guard) |
| [`src/hooks/notificationBuilders.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/notificationBuilders.ts) | **287** | Lulus (`≤ 300`) | P1 (Misi check-in hantu, fallback dummy score `80`, hari negatif, `merchant_ref` mentah di URL) |

---

## 2. Pemeriksaan Bersih (*Clean Passes* Terverifikasi)

- **0 blok `<style>` island** dan **0 panggilan `window.confirm` / `window.alert`** pada seluruh 15 berkas yang diaudit.
- **Standar Produksi #2 (Atomic Money/Credits):** Frontend tidak pernah mengubah `subscriptions`, `tripay_invoices`, `coin_balances`, atau `quota_usage` secara langsung; mutasi dikunci lewat Edge Function (`tripay-invoice`, `tripay-check-status`) & RPC RLS-aman (`process_tripay_payment`).
- **Invarian 22:** `AppFaqPage.tsx` memakai JSX/TSX statis tanpa parser Markdown runtime.
- **Integritas Hapus Akun DB (`Migration 079` + `087` + `093`):** RPC `delete_user_account` menjaga `tripay_invoices` via `user_id = NULL` (`ON DELETE SET NULL` termasuk `settled_by`) sambil membersihkan tabel percakapan, memori, misi, saldo, langganan, dan `auth.users`.
- **Cache Invalidasi Privat:** `PrivacyCenterPage.tsx:81, 120-121` sudah memanggil `invalidateFaceScanCache()`, `clearAllChatAttachmentCaches()`, dan `clearClientSessionArtifacts()`.
- **Modal `BottomSheet.tsx`:** Seluruh sheet di Fase 5 sudah mewarisi `role="dialog"`, `aria-modal="true"`, handler `Escape`, dan lock scroll body dari primitif UI.

---

## 3. Daftar Lengkap Temuan Terverifikasi (`[ACC-01]` – `[ACC-20]`)

### 🔴 P0 — Blocker (Pembayaran, Saldo, Privasi UU PDP, Data Integrity & Klaim Regulasi)

1. **`[ACC-01]` Bug Reproduksibel 100%: Pembeli Paket GLOW Ditampilkan sebagai `Skincluv PRO` + `500` Kuota**
   - **Lokasi:** [`src/pages/app/CheckoutPage.tsx:438`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/CheckoutPage.tsx#L438), [`src/pages/app/PaymentSuccessPage.tsx:65-69, 92, 97, 111, 128, 133`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/PaymentSuccessPage.tsx#L65-L69).
   - **Cross-check:** [`supabase/functions/tripay-invoice/index.ts:110, 183-195`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/tripay-invoice/index.ts#L110); [`src/types/database.types.ts:1417-1436`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/types/database.types.ts#L1417-L1436).
   - **Dampak:** `tripay-invoice` membuat `merchant_ref = INV-${Date.now()}-${uuid8}` (tidak pernah mengandung `'GLOW'`) dan menyimpan paket pada kolom `tripay_invoices.plan` (`'GLOW' | 'PREMIUM'`; kolom `plan_name` tidak ada di skema DB). Karena kedua halaman menguji `invoice?.merchant_ref?.includes('GLOW')`, **setiap pembeli GLOW (`Rp 25.000`) selalu melihat `"Skincluv PRO"` dan `"500 Universal AI Usage"`** alih-alih GLOW!

2. **`[ACC-02]` Selebrasi Palsu `"LUNAS"` & `"Resmi Memiliki Akses PRO"` Menimpa `SETTLEMENT_PENDING` (`[BE-E02]`)**
   - **Lokasi:** [`src/pages/app/PaymentSuccessPage.tsx:12, 22-34, 49-59, 70-72, 84-123`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/PaymentSuccessPage.tsx#L22-L59).
   - **Cross-check:** [`supabase/functions/tripay-check-status/index.ts:164-216`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/tripay-check-status/index.ts#L164-L216); [`docs/contract/api-specs.md:51-56`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/contract/api-specs.md#L51-L56).
   - **Dampak:** Memalsukan referensi `'INV-PRO'` bila query param kosong; mengabaikan `{ error }`, `is_paid`, `status`, dan `settlement_error` dari `tripay-check-status`; menimpa hasil `check-status` secara sepihak dengan query mentah `tripay_invoices` (menghapus status `SETTLEMENT_PENDING` ketika Tripay sudah bayar tetapi RPC aktivasi gagal); serta merender `"LUNAS"` dan `"Status PRO Aktif"` tanpa gate status maupun harga fiktif `'Rp 25.000'`/`'Rp 49.000'` walau invoice berstatus `UNPAID`, `EXPIRED`, `FAILED`, atau `REFUND`.

3. **`[ACC-03]` Risiko Bayar Ganda, Nomor VA Palsu (`INV-...`) & Redirect/QR Leak di `CheckoutPage`**
   - **Lokasi:** [`src/pages/app/CheckoutPage.tsx:94-96, 160-163, 387-393, 413-427, 449-524`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/CheckoutPage.tsx#L387-L427).
   - **Cross-check:** `src/types/database.types.ts:1417-1436`, [`tripay-check-status/index.ts:123-147, 201-215`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/tripay-check-status/index.ts#L123-L147).
   - **Dampak:** (a) Status `SETTLEMENT_PENDING`, `FAILED`, dan `REFUND` jatuh ke cabang `else` bertuliskan **`BELUM DIBAYAR`** beserta kotak instruksi VA/QR aktif — mendorong pembeli yang sudah sukses di Tripay (`SETTLEMENT_PENDING`) membayar dua kali; (b) Invoice `EXPIRED` tetap menampilkan kode bayar & link `"Buka Halaman Pembayaran Tripay"`; (c) Saat API detail Tripay timeout (`tripayDetail === null`), baris `387` memakai `merchant_ref` (`INV-...`) sebagai **kode bayar Bank/Virtual Account palsu** serta baris `391` memaksa `method = 'Virtual Account'` sehingga QRIS `invoice.qr_url` tersembunyi; (d) `checkout_url` tidak divalidasi protokol `https:` & hostname `tripay.co.id` (open redirect) dan `rel="noreferrer"` tanpa `noopener`; (e) Mengirim payload `qrString` mentah lewat query GET pihak ketiga `https://api.qrserver.com/v1/create-qr-code/` (`L390`).

4. **`[ACC-04]` Injeksi Filter PostgREST `.or(...)` & Tanpa Scope `user_id` di `PaymentSuccessPage`**
   - **Lokasi:** [`src/pages/app/PaymentSuccessPage.tsx:12, 49-59 (L53)`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/PaymentSuccessPage.tsx#L53).
   - **Dampak:** Param URL `reference` langsung disisipkan ke `.or(\`reference.eq.\${reference},merchant_ref.eq.\${reference}\`)` tanpa validasi `REF_REGEX` (`/^[A-Za-z0-9_-]{3,80}$/`) maupun `.eq('user_id', session.user.id)`, membuka manipulasi operator filter PostgREST (dan berisiko lintas akun pada admin yang memiliki policy `tripay_invoices_admin_select`).

5. **`[ACC-05]` Hardcoded Harga, Penimpaan Data DB `subscription_tiers` & Hitungan Kuota Palsu (Invarian 15 & 18)**
   - **Lokasi:** [`AppPricingPage.tsx:34-66, 96-119, 240`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/AppPricingPage.tsx#L96-L119), [`PricingPage.tsx:27-73, 204`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/PricingPage.tsx#L204), [`CheckoutPage.tsx:38-60`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/CheckoutPage.tsx#L38-L60), [`AppFaqPage.tsx:76-87, 135, 178-180, 290`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/AppFaqPage.tsx#L178-L180).
   - **Cross-check:** [`supabase/functions/invoke-ai/billing.ts:98-117`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/billing.ts#L98-L117), `Migration 024, 083, 093`.
   - **Dampak:** (a) `AppPricingPage` membuang `features_list`, `promo_badge`, & `is_popular` dari DB lalu menimpa dengan teks hardcoded termasuk klaim fiktif `'👑 Paling Diminati (85% Sahabat)'`, harga coret palsu (`89000`/`45000`) saat admin menonaktifkan diskon, dan tarif harian statis `~Rp 1.600`/`~Rp 830`; (b) `PricingPage:204` menampilkan badge **`Bebas Biaya`** di atas paket berbayar **`Rp 49.000 / 30 hari`** saat tidak ada diskon coret; (c) `CheckoutPage:44-48` tidak memfilter `.eq('is_active', true)` dan mengizinkan submit ketika harga DB belum selesai dimuat; (d) `AppFaqPage:178-180` mengklaim `1x Scan Wajah = 5 Kuota Universal`, `1x Scan Komposisi = 3 Kuota Universal`, dan `Chatbot PRO = Unlimited/Gratis` (padahal `deduct_quota` memotong **`1` Universal Use per request untuk seluruh fitur termasuk `chatbot`**, limit PRO `500`), menulis harga hardcoded, hadiah fiktif `+3 Credits` scan bahan, dan menjelaskan prorata upgrade tidak akurat.

6. **`[ACC-06]` Potongan `admin_adjustment` Negatif Dibalik Menjadi Pemasukan `+Credits` (Korupsi Ledger)**
   - **Lokasi:** [`src/pages/app/CoinHistoryPage.tsx:34, 90-96, 121-122, 183-184, 361-397, 448-465`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/CoinHistoryPage.tsx#L34).
   - **Cross-check:** `Migration 093:68-80` (`admin_adjust_user_coins` memakai `type = 'admin_adjustment'` dengan `p_amount` bertanda +/-).
   - **Dampak:** Fungsi `isCredit` hanya mengecek nama tipe (`type === 'mission_reward' || type === 'admin_adjustment'`) lalu membungkus `Math.abs(t.amount)`. Setiap pengurangan AI Credits oleh admin (`-20`) ditampilkan sebagai **`+20 Credits`** (`PEMASUKAN KREDIT`), dijumlahkan ke `Total Diperoleh`, dan muncul di filter *Pemasukan (+)*. Mutasi bernilai `0` juga diberi tanda minus.

7. **`[ACC-07]` `ProfileSkinPage`: Fetch Tanpa `.eq('is_active', true)` → Risiko Wipe Profil Kulit ke `'normal'` & Crash `23505`**
   - **Lokasi:** [`src/pages/profile/ProfileSkinPage.tsx:87-91, 140-168, 186`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/profile/ProfileSkinPage.tsx#L87-L91).
   - **Dampak:** Tabel `skin_profiles` mengizinkan baris historis `is_active = false` (`Migration 001:30-32`). Kueri tanpa `.eq('is_active', true)` memicu error PostgREST `PGRST116` pada pengguna dengan `≥ 2` baris → form di-reset ke default `'normal'`/`[]` → tombol *Simpan* menimpa seluruh keluhan/alergi aktif. Saat simpan, lookup `existing` tanpa memeriksa `.error` dapat memicu `INSERT` yang bertabrakan dengan unique index (`23505`) atau `err.message` mentah Postgres bocor ke UI (`L186`).

8. **`[ACC-08]` Query `subscriptions` (Zombie Pass) & `quota_usage` Tanpa `.eq('subscription_id')` + Kebocoran Cache Logout**
   - **Lokasi:** [`src/pages/app/ProfilePage.tsx:32-40, 60-91`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/ProfilePage.tsx#L60-L91), [`src/pages/profile/ProfileBillingPage.tsx:37-68`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/profile/ProfileBillingPage.tsx#L37-L68).
   - **Dampak:** (a) Kedua halaman mengkueri tabel mentah `subscriptions` (bukan view `active_subscriptions`, tanpa filter `expires_at` maupun `.limit(1)`), lalu mengkueri `quota_usage` **tanpa `.eq('subscription_id', subData.id)`** (`UNIQUE (user_id, feature_id, subscription_id)`). Pengguna yang pernah memperpanjang/upgrade mengalami `PGRST116` sehingga kuota selalu tampil **`0` terpakai (`100% Tersisa`)** dan 4 query berantai tidak memeriksa `.error`; (b) `handleSignOut` di `ProfilePage.tsx:32-40` tidak memanggil `clearClientSessionArtifacts()` (Invarian 12/UU PDP cache leak) dan menempatkan `reset()`/`navigate('/login')` di luar `finally`, sehingga saat offline/`signOut()` error pengguna tertahan di state terotentikasi.

9. **`[ACC-09]` Akses UU PDP Terputus (`/profile/privacy` → 404), Bypass Konfirmasi Email Kosong, Trap `signOut()` & Gap Ekspor/Hapus**
   - **Lokasi:** [`AppFaqPage.tsx:244`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/AppFaqPage.tsx#L244), [`PrivacyCenterPage.tsx:34-67, 70-97, 100-130, 527-529, 555, 624, 691`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/PrivacyCenterPage.tsx#L100-L130).
   - **Cross-check:** `Migration 079:40-131`, `Migration 093:162-174`, `src/lib/chatAttachmentCache.ts:67`.
   - **Dampak:** (a) FAQ mengarahkan tombol kelola privasi ke `/profile/privacy` (404 vs `/privacy-center`); (b) Di `PrivacyCenterPage`, bila `user?.email` kosong (`""`), kondisi `confirmEmailInput !== targetEmail` menjadi `"" !== ""` (`false`) sehingga tombol hapus permanen aktif pada input kosong; (c) Setelah `delete_user_account` menghapus `auth.users`, pemanggilan `await supabase.auth.signOut()` di dalam `try` dapat melempar error dan menggagalkan `reset()` + `navigate('/')`, serta `data?.success` tidak diperiksa pada kedua RPC; (d) Tidak ada kontrol Memory Consent (Invarian 4) maupun hapus `ingredient_scans`, `delete_user_face_scans_only` membiarkan `skin_profiles` usang (& `Migration 079` tidak menyertakan `pg_temp` di `search_path`), Storage `face-images` tidak disentuh walau dijanjikan bersih, serta *Unduh Data JSON* hanya mengekspor memori Zustand client (tanpa `face_scans`, `ingredient_scans`, `chat_sessions`, `user_clinical_memories`, `coin_transactions`, `tripay_invoices`, dan memakai `data:` URI tanpa guard `!user`).

10. **`[ACC-10]` Pelanggaran Invarian 13 (PerBPOM), Invarian 19 (Kosakata Medis) & Kontradiksi Biometrik UU PDP**
    - [`PricingPage.tsx:331`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/PricingPage.tsx#L331): `"Penyangkalan Medis"`, `"telemedisin klinis"`, `"diagnosis medis"`.
    - [`PaymentSuccessPage.tsx:154`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/PaymentSuccessPage.tsx#L154): `"diagnosis klinis"`, `"resep"`, `"dermatologi"`.
    - [`ProfileBillingPage.tsx:230, 238, 240, 253`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/profile/ProfileBillingPage.tsx#L230-L253): `"literatur klinis"`, `"referensi dermatologi"`, `"bahan berbahaya"` (PerBPOM), klaim `"6-Zona"` (kontradiksi `"Observasi 3 Zona"` di `FaceUploadStage.tsx:200`), dan `"tanpa biometrik"` (kontradiksi pengakuan eksplisit data biometrik UU PDP di [`PrivacyCenterPage.tsx:393-394`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/PrivacyCenterPage.tsx#L393-L394)).
    - [`ProfileSkinPage.tsx:294, 309`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/profile/ProfileSkinPage.tsx#L294): `"memfilter bahan berbahaya"`, `"bukan diagnosis klinis/resep medis"`.
    - [`ProfilePage.tsx:411`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/ProfilePage.tsx#L411): `"memori klinis"`.
    - [`AppFaqPage.tsx:160, 194, 228`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/AppFaqPage.tsx#L160): `"observasi visual dermatologi"`, `"tim non-klinis"`.

---

### 🟠 P1 — High Severity (Race, State Stale, UI Ledger, Kebocoran Rahasia & Aksesibilitas WCAG)

11. **`[ACC-11]` Double-Submit Race, Kebocoran Nama Secret Server, Timer/Clipboard Bug & Drift `?plan=` (`CheckoutPage` & `PaymentSuccessPage`):**
    - [`CheckoutPage.tsx:32-36, 64, 86-99, 115-134, 139-177, 336-340, 425, 492`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/CheckoutPage.tsx#L139-L177): tanpa `submittingRef` dan membuka kembali tombol pada `finally` saat browser masih redirect ke Tripay; memaparkan nama secret `TRIPAY_API_KEY, TRIPAY_PRIVATE_KEY, TRIPAY_MERCHANT_CODE` ke UI error user akhir (`L336-340`); menelan error `tripay-check-status`; timer awal kilas balik `'24:00:00'` + wrap modulo `% 24h` untuk selisih `>= 24 jam` + tanpa guard `NaN`; `navigator.clipboard.writeText` unguarded; memaksa `?plan=` tak valid ke `'PREMIUM'`; menampilkan panduan VA untuk gerai retail (`ALFAMART`/`INDOMARET`) & membuang `total_fee`/`instructions`; [`PricingPage.tsx:128`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/PricingPage.tsx#L128) membawa `/register?plan=` yang diabaikan `RegisterPage`.
    - [`PaymentSuccessPage.tsx:37-46`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/PaymentSuccessPage.tsx#L37-L46): query langganan tanpa filter expiry / `.limit(1)` dan tidak menyegarkan `coinBalance` di store.

12. **`[ACC-12]` Misi `complete_profile` Mustahil Selesai, Bug `ProfileSkinPage` & Tanggal Zombie `expiryDateStr`:**
    - [`Migration 093:122-134`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000093_phase1_security_and_integrity_hardening.sql#L122-L134) mensyaratkan `profiles.username` + `full_name` + `skin_profiles.skin_type`, sementara tidak ada UI edit `username`/`full_name` di [`ProfilePage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/ProfilePage.tsx) atau [`ProfileSkinPage.tsx:174-178`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/profile/ProfileSkinPage.tsx#L174-L178).
    - `ProfileSkinPage.tsx:66-118, 182, 246-256`: background refresh `activeSkinProfile` menimpa pilihan user yang belum disimpan (tanpa guard `isDirty`); keluhan hasil AI Scan yang tersimpan di luar 7 opsi baku tidak memiliki tombol hapus; `select('*')` menarik `raw_ai_response` ke RAM; `setTimeout` tidak dibersihkan di `useRef`; validasi `skinType` terhadap `CHECK` DB absen.
    - [`ProfilePage.tsx:105-137`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/ProfilePage.tsx#L115-L137) & [`ProfileBillingPage.tsx:82-106`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/profile/ProfileBillingPage.tsx#L92-L106): langganan kadaluwarsa menampilkan tanggal mati di baris *Masa aktif* (cek `expires_at` sebelum `isFree`), tidak mereset `usageInfo` saat Free, serta meng-hardcode limit `500`/`100` & nama tier yang mematahkan `monthly_limit === -1` (*unlimited*).

13. **`[ACC-13]` Bug Search, Status `REFUND`, Kolom Admin, Pembajakan Judul Misi & Query Tanpa Batas di Riwayat Ledger:**
    - [`TransactionHistoryPage.tsx:68-109, 162-171, 358-405, 440-455, 508-529`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/TransactionHistoryPage.tsx#L68-L109): `'skincluv pro'.includes(q)` membuat kata kunci `"pro"`/`"skin"` meloloskan seluruh faktur termasuk `GLOW`; `REFUND` terbuang dari hitungan & chip lalu salah tampil sebagai `Batal`; `getPlanTitle` gagal mengenali `'GLOW'` dan `'premium'` lowercase (`admin_manual_create_and_settle_pass`); membuang `total_amount_idr`; `.select('*')` membocorkan kolom internal `admin_notes`/`settled_by`/`settlement_type` ke respon jaringan browser; faktur `UNPAID` kedaluwarsa masih memunculkan `"Bayar Sekarang"` dan belum memiliki tombol `"Cek Status"` sebagaimana dijanjikan di FAQ.
    - [`CoinHistoryPage.tsx:67-116`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/CoinHistoryPage.tsx#L67-L116): pengecekan substring `'wajah'`/`'ingredient'`/`'chat'` mendahului `type === 'mission_reward'` / `'misi'` sehingga klaim hadiah misi muncul sebagai pemakaian fitur AI; `Refund: AI provider error` tampil mentah dalam bahasa Inggris.
    - Keduanya tanpa `.limit()`, sequence guard, reset saat logout, UI error/retry, pengelompokan zona WIB (`Asia/Jakarta`), dan kalkulasi total akurat terhadap batas baris DB.

14. **`[ACC-14]` Race Sinkronisasi Badge Notifikasi, Silent Error & Bug `notificationBuilders`:**
    - [`src/hooks/useNotifications.ts:39-133`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useNotifications.ts#L105-L128): `markAsRead` memanggil `localStorage.setItem` di dalam state updater React *setelah* `dispatchEvent('cluv:notifications-updated')` sehingga lencana lonceng di `AppTopbar` membaca state basi; 4 kueri `Promise.all` mengabaikan `.error` (jika query gagal → memicu pengingat palsu *"Scan Pertama"* / *"Check-in"*), tanpa `.limit()`/`seqRef`, dan `AppLayout` + `NotificationsPage` memuat ulang 4 query ganda.
    - [`src/hooks/notificationBuilders.ts:103, 143-198, 227, 250, 268-277`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/notificationBuilders.ts#L143-L277): memancarkan check-in harian hantu saat misi `daily_login` nonaktif; `overall_score ?? 80` memalsukan skor `80/100` (Standar #7); hari negatif saat clock skew; memunculkan enum bahasa Inggris `skin_type` & string sensitivitas mentah; interpolasi `/checkout/${inv.merchant_ref}` tanpa `encodeURIComponent`; serta [`NotificationsPage.tsx:25-28`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/NotificationsPage.tsx#L25-L28) tidak memvalidasi path internal.

15. **`[ACC-15]` `subscriptionHelpers.ts` Fail-Open `NaN` & `PricingPage` `useScrollReveal` Trap:**
    - [`src/utils/subscriptionHelpers.ts:4-18, 20-41, 53-75`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/subscriptionHelpers.ts#L4-L41): tanggal rusak (`NaN`) menghasilkan `NaN <= Date.now() === false` sehingga langganan rusak dianggap **masih aktif selamanya (fail-open)**; `getDaysRemaining` tidak memeriksa `status === 'active'` maupun `Number.isFinite`; `DEFAULT_FEATURE_CREDIT_COSTS` tidak mendaftarkan `face_validation: 0` (konflik Invarian 2 pra-hidrasi); 7 parameter memakai `any`.
    - [`PricingPage.tsx:81, 153`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/PricingPage.tsx#L81): menghapus `DEFAULT_TIERS` akan menjebak kartu paket di `opacity: 0` bila `useScrollReveal` tidak mengamati ulang saat tier selesai dimuat.
    - [`AppPricingPage.tsx:140-142, 176, 188`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/AppPricingPage.tsx#L176): `expires_at === null` merender **`1 Jan 1970`** dan **`( hari tersisa)`**; emoji `👑` ganda dengan `<Crown />`.

16. **`[ACC-16]` `AppFaqPage`: Chip Cepat `'glow vs pro'` Selalu 0 Hasil, Parameter `/chatbot?initial=` Terbuang & Asterisk `*` Mentah:**
    - [`src/pages/app/AppFaqPage.tsx:106, 122, 207, 321, 586-639, 666`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/AppFaqPage.tsx#L321): menekan `"Beda GLOW vs PRO"` mengatur query `'glow vs pro'` yang tidak cocok di string/tags item mana pun (hasil kosong); empty state mengarah ke `/chatbot?initial=...` sementara `ChatbotPage` membaca `?q=`/`?initialPrompt=`; instruksi menyarankan klik `"Cek Status"` di `/transactions` padahal tombol itu belum ada; `(*double charge*)` & `(*ingredients list*)` tampil sebagai asterisk literal; kartu FAQ `<div onClick>` tanpa `<button>` / `aria-expanded` / keyboard access dan merampas seleksi teks email/referensi.

17. **`[ACC-17]` Pelanggaran WCAG Keyboard & Puluhan Kelas CSS Mati + Cluv Doctrine #4:**
    - **Keyboard a11y:** [`CheckoutPage.tsx:251-305`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/CheckoutPage.tsx#L251-L305) (`input type="radio" readOnly` mematikan tombol panah & Spacebar); [`ProfilePage.tsx:171-271`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/ProfilePage.tsx#L171-L271) (`div` klik tanpa `onKeyDown`); [`ProfileSkinPage.tsx:338-409`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/profile/ProfileSkinPage.tsx#L338-L409) (tanpa `role="radiogroup"` / `aria-pressed` / `aria-live`); [`PrivacyCenterPage.tsx:627, 685`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/PrivacyCenterPage.tsx#L627) (sheet hapus destruktif tanpa tombol `"Batal"`).
    - **Kelas CSS mati & visual rusak** *(Tailwind tidak terpasang; `src/index.css:103` mereset `padding: 0`)*:
      - `AppFaqPage:105, 154, 177, 226` (`.cluv-pl-4` mati → bullet list terpotong keluar kotak! Pakai `.cluv-list-bullet`); `:619, 626` (`.cluv-pt-3` mati); `:646, 678` & `AppPricingPage:163` (`.cluv-card-icon-wrap.is-slate` & `.is-md` mati).
      - `ProfileBillingPage:226-290` (`.cluv-guide-num` tanpa `.is-teal/.is-gold/.is-rose` merender lingkaran transparan tak berbatas), `:139` (`.cluv-pt-1`), `:218` (`.cluv-guide-card`).
      - `NotificationsPage:78-83` & `CheckoutPage:183, 370, 463` (Doctrine #4 + `.cluv-empty`/`.cluv-py-12`/`animate-spin` mati), `CheckoutPage:199, 398` (`.cluv-back-link`), `PaymentSuccessPage:107` (`.cluv-font-mono`), `ProfilePage:157, 217, 230, 240, 383` (`.cluv-inline-flex`, `.cluv-truncate`, `.uppercase`, `.cluv-btn-sm-compact`, `.cluv-ml-1`), `ProfileSkinPage:292` (`.cluv-mt-0.5`), `TransactionHistoryPage:432, 478` & `CoinHistoryPage:220, 443, 502` & `PrivacyCenterPage:372-685` (`.cluv-pt-1`, `.cluv-mr-1`, `.cluv-py-1`).

---

### 🟡 P2 — Medium / Code Hygiene (`[ACC-18]` – `[ACC-20]`)

18. **`[ACC-18]` Hex Hardcoded (`#127a75`), 30+ Static Inline `style={{}}`, `.cluv-tabular-nums` & Canvas Drift (§5.7 & §5.9):**
    - 2 hex hardcoded pada JSX: `TransactionHistoryPage.tsx:489`, `CoinHistoryPage.tsx:513`.
    - 30+ static inline `style={{}}` di `CheckoutPage:460` (`200px` QR img), `ProfileSkinPage:213, 234`, `ProfileBillingPage:128, 131, 175`, `TransactionHistoryPage` (6 tempat), `CoinHistoryPage` (8 tempat), `PrivacyCenterPage` (5 tempat), `AppFaqPage` (5 tempat).
    - Missing `.cluv-tabular-nums` pada harga, timer live 1-detik, sisa hari, persentase kuota, dan jumlah item lintas halaman Fase 5.
    - Canvas & Nav drift: `NotificationsPage:31` (`.cluv-canvas-grid` → `.cluv-canvas-focused`), `ProfileSkinPage:193` (keputusan konsistensi §5.9 vs split 2 kolom), `CheckoutPage:181, 368` (`.cluv-focused-ledger` → `.cluv-canvas-focused`), serta `appLayoutNav.ts:61-78` belum mendaftarkan judul halaman `/checkout` & `/payment-success` (topbar mobile menampilkan *"Beranda"*).

19. **`[ACC-19]` Drift Kosakata Invarian 23, Tautan `/pricing` Usang, Toast Error Hijau & Duplikasi Kebijakan Basi:**
    - Kosakata belum kanonikal: `"Kredit"`/`"PEMASUKAN KREDIT"` (`CoinHistoryPage`, `PrivacyCenterPage`, `AppFaqPage`), `"Faktur & Tagihan Tripay"` (`ProfilePage`, `ProfileBillingPage`), `"Chatbot AI"` (`CheckoutPage`, `ProfilePage`, `ProfileSkinPage`), `"Billing & Langganan"` (`PaymentSuccessPage`), vendor internal `"Tavily"` (`PricingPage:68`).
    - 4 tautan usang `/pricing` (`ProfilePage:173, 239`, `CheckoutPage:199`, `TransactionHistoryPage:343`) → `/paket`.
    - `TransactionHistoryPage:136, 547` & `CoinHistoryPage:157, 547` merender error clipboard dengan `<Toast variant="success">` berwarna hijau.
    - [`PrivacyCenterPage.tsx:359-604`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/PrivacyCenterPage.tsx#L359-L604) menduplikasi 245 baris kebijakan yang menyebut model lama `Google Cloud Vertex / OpenRouter` (bukan Gemini per Migration 088) dan mengklaim toggle memori AI menghapus *riwayat obrolan*.

20. **`[ACC-20]` 10 File Gemuk (`304–758` Baris) & Penutupan 10/10 Sisa Warning `oxlint` di Repository:**
    - `ProfileSkinPage.tsx:10` (`Activity`), `ProfilePage.tsx:11` (`Coins`), `CoinHistoryPage.tsx:2, 41` (`navigate`), `TransactionHistoryPage.tsx:2, 13` (`Link`, `ChevronDown`), `PrivacyCenterPage.tsx:5-7` (`useEffect`, `Link`, `CheckCircle2`), `AppFaqPage.tsx:6` (`useRef`, `useEffect`). Pembersihan Fase 5 akan membawa seluruh repo menjadi **`0 errors, 0 warnings`**.

---

## 4. Peta Pemecahan Modular (`≤ 300` Baris/Berkas) & Rencana 4 Batch *Phase-Gating*

| Batch | Ruang Lingkup & Berkas Target | Estimasi Modul & Split `≤ 300` Baris |
| :--- | :--- | :--- |
| **Batch 5A** *(Pricing, Checkout, PaymentSuccess & `subscriptionHelpers`)* | `subscriptionHelpers.ts`, `AppPricingPage.tsx`, `PricingPage.tsx`, `CheckoutPage.tsx`, `PaymentSuccessPage.tsx`, `appLayoutNav.ts`, Cluv CSS (`.cluv-qr-img`, `.cluv-font-mono`, `.cluv-card-icon-wrap.is-slate`, `.cluv-back-link`/`.cluv-link`). | `useSubscriptionTiers.ts` (~85), `tripayHelpers.ts` (~110), `PricingTierCard.tsx` (~160), `AppPricingPage.tsx` (~140), `PricingPage.tsx` (~150), `CheckoutOrderReview.tsx` (~190), `CheckoutInvoiceDetail.tsx` (~210), `CheckoutPage.tsx` (~150), `PaymentSuccessPage.tsx` (~210), `subscriptionHelpers.ts` (~85). *(Opsional selaras `?plan=` di `RegisterPage` & idempotency di `tripay-invoice`)* |
| **Batch 5B** *(Profile Hub, Skin Profile, Billing Info & Notifikasi)* | `ProfilePage.tsx`, `ProfileSkinPage.tsx`, `ProfileBillingPage.tsx`, `NotificationsPage.tsx`, `useNotifications.ts`, `notificationBuilders.ts`. | `useUniversalQuotaUsage.ts` (~85), `skinProfileOptions.ts` (~60), `ProfileQuotaMeter.tsx` (~55), `ProfileIdentityCard.tsx` (~120), `ProfileNavigationHub.tsx` (~150), `ProfilePage.tsx` (~110), `SkinPassportPreview.tsx` (~105), `SkinPreferenceGroup.tsx` (~85), `ProfileSkinPage.tsx` (~160), `BillingPlanCard.tsx` (~105), `BillingInfoGuides.tsx` (~110), `ProfileBillingPage.tsx` (~95), `NotificationsPage.tsx` (~130). |
| **Batch 5C** *(Ledger Transaksi & AI Credits)* | `TransactionHistoryPage.tsx`, `CoinHistoryPage.tsx`, Cluv CSS ledger/receipt. | `ledgerFormatters.ts` (~110, WIB via `wibTime.ts`), `invoiceHelpers.ts` (~90), `coinLedgerHelpers.ts` (~80), `useTransactionHistory.ts` (~120), `useCoinHistory.ts` (~130), `InvoiceDetailSheet.tsx` (~145), `CoinDetailSheet.tsx` (~135), `TransactionHistoryPage.tsx` (~185), `CoinHistoryPage.tsx` (~190). |
| **Batch 5D** *(UU PDP Privacy Center, App FAQ & Migration Hardening)* | `PrivacyCenterPage.tsx`, `AppFaqPage.tsx`, plus kandidat **Migration 096** (`delete_user_face_scans_only` hapus `skin_profiles` + `SET search_path = public, auth, pg_temp` + audit bucket `face-images`). | `privacyExport.ts` (~115), `PrivacyActionCards.tsx` (~180), `PrivacyConfirmSheets.tsx` (~165), `PrivacyCenterPage.tsx` (~195), `appFaqData.tsx` (~230), `useFaqPricingContext.ts` (~80), `FaqCard.tsx` (~95), `FaqFilterBar.tsx` (~145), `AppFaqPage.tsx` (~190). |

---

## 5. Batas Verifikasi Jujur (*Epistemic Honesty*)

Seluruh temuan pada laporan ini bersumber dari **audit statis Read-Only 100%** atas commit `f7ddf3b`. Pengujian transaksi Tripay sandbox/produksi, eksekusi RPC ke proyek Supabase live (`delete_user_account`, `process_tripay_payment`, `track_profile_completion`), serta interaksi browser/Capacitor WebView belum dilakukan secara lokal karena tidak tersedianya `.env.local` dan CLI lokal `supabase`/`deno`.
