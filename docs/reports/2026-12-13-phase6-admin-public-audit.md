# Laporan Audit Read-Only Fase 6: Portal Admin & Halaman Publik

- **Tanggal:** 2026-12-13
- **Peran Pelaksana:** `role-asisten` dengan 5 auditor paralel (`Public/Landing`, `Admin Auth/Users/Transactions`, `Admin Financials/Pricing`, `Admin AI Ops/Logs/Health`, `Admin Knowledge/Products/Missions/Datasets` — Mode **Audit-Only / Read-Only**)
- **Handoff Acuan:** [`docs/handoff/049-asisten-to-inspektur-security-phase6-admin-public-audit.md`](../handoff/049-asisten-to-inspektur-security-phase6-admin-public-audit.md) *(Status: `done`)*
- **Baseline Commit:** `1273550` (`fix(privacy-faq): phase 5 batch 5d uu pdp privacy center, dynamic faq & migration 096`)
- **Mode Verifikasi:** Audit Statis Read-Only (`0` perubahan kode aplikasi di `src/` maupun `supabase/`)
- **Profil Risiko Modul:** **Ketat / Kritis** (RBAC multi-role & isolasi biometrik support Invarian 16, akuntansi Dual-Track WAC Invarian 17, integritas harga & kuota Invarian 1/2/3/15/18, kepatuhan UU PDP No. 27/2022 Invarian 4/20, serta batas klaim non-terapeutik & PerBPOM Invarian 13/19/22/23).

---

## 1. Ringkasan Eksekutif & Inventaris 30 Berkas (`16.995` Baris)

Audit *line-by-line* beserta pemeriksaan silang (*cross-check*) ke router (`src/App.tsx`), skema & RPC (`src/types/database.types.ts`, `supabase/migrations/`), Edge Functions (`supabase/functions/`), serta CSS (`src/styles/` & `src/components/admin/admin-responsive.css`) meninjau **seluruh `30` berkas TSX Portal Admin & Halaman Publik (`16.995` baris)**:
- **Halaman Publik & Layout (`11` berkas TSX, `3.562` baris):** `9` halaman di [`src/pages/public/`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/public/FaqPage.tsx), [`LandingPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/LandingPage.tsx), & [`PublicLayout.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/PublicLayout.tsx).
- **Portal Admin (`19` berkas TSX, `13.433` baris):** `17` halaman di [`src/pages/admin/`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminDashboardPage.tsx), [`AdminLayout.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/AdminLayout.tsx), & [`AdminRoute.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/AdminRoute.tsx).

Ditemukan **`41` kelompok temuan terverifikasi** (**`16` Halaman Publik `[PUB-01]`–`[PUB-16]`** + **`25` Portal Admin `[ADM-01]`–`[ADM-25]`**, terdiri atas **`13 P0 Blocker`**, **`19 P1 High`**, dan **`9 P2 Medium/Hygiene`**), **`22/30` berkas** melampaui batas **`<= 300` baris** (`364–2.583` baris; **`17/17`** halaman Admin dan **`5/11`** berkas Publik), **`757` atribut `style={{}}`** pada `22/30` berkas (`619` Admin + `138` Public), **`70` anotasi `: any` / `as any`** pada `18/30` berkas, serta **`6` panggilan `window.alert()`** pada [`AdminTransactionsPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminTransactionsPage.tsx).

### Inventaris Berkas yang Melampaui Batas `<= 300` Baris (`22/30` Berkas)

| Area | Berkas | Baris (`wc -l`) | Status Ukuran | Inline `style={{}}` |
| :--- | :--- | :---: | :---: | :---: |
| **Admin** | [`AdminFinancialsPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminFinancialsPage.tsx) | **2.583** | **`8.6×` batas** | `30` |
| **Admin** | [`AdminUsersPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminUsersPage.tsx) | **1.183** | **`3.9×` batas** | `115` |
| **Admin** | [`AdminTransactionsPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminTransactionsPage.tsx) | **1.082** | **`3.6×` batas** | `26` |
| **Admin** | [`AdminHandbookPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminHandbookPage.tsx) | **943** | **`3.1×` batas** | `72` |
| **Admin** | [`AdminLogsPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminLogsPage.tsx) | **788** | **`2.6×` batas** | `0` |
| **Admin** | [`AdminPricingPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminPricingPage.tsx) | **715** | **`2.4×` batas** | `50` |
| **Admin** | [`AdminModelsPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminModelsPage.tsx) | **704** | **`2.3×` batas** | `59` |
| **Admin** | [`AdminSystemHealthPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminSystemHealthPage.tsx) | **642** | **`2.1×` batas** | `19` |
| **Admin** | [`AdminKnowledgeBasePage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminKnowledgeBasePage.tsx) | **637** | **`2.1×` batas** | `21` |
| **Admin** | [`AdminAuditLogsPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminAuditLogsPage.tsx) | **570** | **`1.9×` batas** | `29` |
| **Admin** | [`AdminProductsPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminProductsPage.tsx) | **536** | **`1.8×` batas** | `50` |
| **Admin** | [`AdminTrainingDatasetsPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminTrainingDatasetsPage.tsx) | **529** | **`1.8×` batas** | `28` |
| **Admin** | [`AdminMarketIntelligencePage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminMarketIntelligencePage.tsx) | **524** | **`1.7×` batas** | `22` |
| **Admin** | [`AdminMissionsPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminMissionsPage.tsx) | **440** | **`1.5×` batas** | `41` |
| **Admin** | [`AdminDashboardPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminDashboardPage.tsx) | **423** | **`1.4×` batas** | `1` |
| **Admin** | [`AdminProductFormulasPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminProductFormulasPage.tsx) | **418** | **`1.4×` batas** | `33` |
| **Admin** | [`AdminPromptsPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminPromptsPage.tsx) | **375** | **`1.3×` batas** | `23` |
| **Public** | [`LandingPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/LandingPage.tsx) | **717** | **`2.4×` batas** | `35` |
| **Public** | [`PrivacyPolicyPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/public/PrivacyPolicyPage.tsx) | **413** | **`1.4×` batas** | `25` |
| **Public** | [`MedicalDisclaimerPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/public/MedicalDisclaimerPage.tsx) | **380** | **`1.3×` batas** | `17` |
| **Public** | [`RefundPolicyPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/public/RefundPolicyPage.tsx) | **365** | **`1.2×` batas** | `19` |
| **Public** | [`TermsPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/public/TermsPage.tsx) | **364** | **`1.2×` batas** | `18` |

*(Catatan: `8` berkas sudah `<= 300` baris: `AdminRoute` `69`, `AdminLayout` `272`, `PublicLayout` `266`, `AboutPage` `239`, `ContactPage` `269`, `DownloadPage` `257`, `FaqPage` `234`, `NotFoundPage` `58` — `DownloadPage` tetap memiliki `24` inline `style={{}}`.)*

---

## 2. Pemeriksaan Bersih (*Clean Passes* Terverifikasi)

1. **`0` Injeksi `.or(...)` PostgREST & `0` Blok `<style>` Island:** Pemeriksaan `grep -En` pada seluruh `30` berkas mengembalikan `NONE`.
2. **`0` Parser Markdown Runtime (Invarian 22):** Seluruh dokumen legal & FAQ publik ditulis sebagai komponen TSX statis tanpa pustaka Markdown runtime di `package.json`.
3. **Pemisahan Trek Kas vs Akrual di Ringkasan Keuangan (Invarian 17):** [`AdminFinancialsPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminFinancialsPage.tsx) memisahkan pergerakan kas deposit (`Trek 1`) dari beban konsumsi token (`Trek 2`) dalam hitungan `grossProfitIDR`, dan view `provider_balances` (`Migration 087:130-182`) memakai `security_invoker = true`.
4. **Kunci `universal_ai` & `face_validation` (Invarian 1 & 2):** [`AdminPricingPage.tsx:196-202, 476-518`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminPricingPage.tsx#L196-L202) mengunci biaya & status fitur jangkar selaras constraint SQL `chk_face_validation_zero_cost`, `chk_universal_ai_active`, & trigger proteksi hapus (`Migration 081`, `084`), serta `AdminModelsPage`/`AdminPromptsPage` tidak mengubah `ai_features`.
5. **Isolasi Rahasia Vault & Audit Log Append-Only:** `admin-set-api-key` (`index.ts:57-63, 201-205`) mensyaratkan `tech_lead` & menulis via `service_role`, kunci tidak pernah dikirim ke browser, dan `admin_audit_logs` mencabut `INSERT/UPDATE/DELETE` dari `anon/authenticated` (`Migration 080:36`).
6. **Tidak Ada Ekspor CSV Formula Injection & Dialog Browser Non-Alert di Mayoritas Halaman:** Tidak ada ekspor CSV di `AdminAuditLogsPage`/`AdminTrainingDatasetsPage` (hanya JSON/JSONL); `isAdmin`/`userRoles` tidak di-persist ke `localStorage` (`src/store/authStore.ts:113-120`); dan formulir publik `ContactPage` memakai policy `contact_messages` yang sah (`Migration 087`).

---

## 3. Temuan Halaman Publik & Layout (`[PUB-01]`–`[PUB-16]`)

### 🔴 P0 — Blocker

1. **`[PUB-01]` Vendor AI Usang & Klaim Non-Training Enterprise Tidak Akurat (`PrivacyPolicyPage.tsx:273` — Invarian 20 / Migration 088):**
   - Menyebut **`Google Cloud Vertex / Gemini & OpenRouter`** serta *"perjanjian penyedia enterprise"* agar data tidak melatih model publik, padahal `Migration 088` memindahkan seluruh fitur aktif ke **Google Gemini Developer API (`generativelanguage.googleapis.com`, tier gratis `gemini_api_key`)** dan OpenRouter tidak ada di `_shared/aiProviders.ts`.
   - **Perbaikan:** Mutakhirkan klausul pihak ketiga agar menyebut Google Gemini API (`Google LLC`) dan Tavily Search secara akurat selaras kebijakan tier API aktif dan `PrivacySummarySheet.tsx`.

2. **`[PUB-02]` Harga & Kuota GLOW/PRO Hardcoded + Klaim Deep Memory Eksklusif PRO (`FaqPage.tsx:83` — Invarian 15 & 18):**
   - FAQ tamu meng-hardcode **`GLOW (Rp 25.000 / 30 hari) 100x`** dan **`PRO (Rp 49.000 / 30 hari) 500x`** serta mengklaim *Deep Memory* eksklusif PRO (padahal `promptBuilder.ts:127-148` memakai memori untuk seluruh pengguna yang memberi consent; pembeda PRO ada pada Tavily search & batas riwayat `20` vs `14`).
   - **Perbaikan:** Hubungkan `FaqPage.tsx` ke `useFaqPricingContext()` (berbagi pembangun konten dinamis DB bersama `AppFaqPage`).

3. **`[PUB-03]` Tautan WhatsApp CS Dummy `6281234567890` (`ContactPage.tsx:102`, diacu `RefundPolicyPage` & `PrivacyPolicyPage`):**
   - Tautan WhatsApp bantuan & DPO mengarah ke nomor urut dummy `https://wa.me/6281234567890`.
   - **Perbaikan:** Gunakan nomor CS terverifikasi via `import.meta.env.VITE_SUPPORT_WHATSAPP_NUMBER` atau nonaktifkan tombol WA hingga nomor produksi dikonfigurasi.

4. **`[PUB-04]` URL APK Produksi Hardcoded, Atribut `download` Lintas-Origin & Klaim Kontradiktif (`DownloadPage.tsx:8, 76-77, 86, 244-245`):**
   - `APK_DOWNLOAD_URL` meng-hardcode project ref produksi `vxyyediuoyxbozbizswi` alih-alih `import.meta.env.VITE_SUPABASE_URL`, tidak menyertakan `?download=skincluv.apk` (browser mengabaikan atribut `download` lintas-origin), dan baris `86` mengklaim `"Bebas biaya langganan"` yang bertentangan dengan paket berbayar GLOW/PRO.

### 🟠 P1 — High

5. **`[PUB-05]` Klaim PerBPOM Terlarang `"Aman"` di Showcase Landing (`LandingPage.tsx:278` — Invarian 13):** Menampilkan `"Niacinamide: Aman & Cocok"` → ubah menjadi label kualitatif `"Cocok & Ramah"`.
6. **`[PUB-06]` Kosakata Medis Terlarang di Kebijakan Privasi (`PrivacyPolicyPage.tsx:260, 275, 306` — Invarian 19):** Memuat `"hasil klinis"`, `"dermatologi"`, dan `"memori klinis"` di antarmuka aktif.
7. **`[PUB-07]` Klaim Storage Biometrik & Signed URL 60 Menit Kontras dengan Runtime (`PrivacyPolicyPage.tsx:112, 259, 306` — Invarian 20):** Mengklaim penyimpanan foto tertutup di Storage + *signed URL* 60 menit, padahal `faceScanPersistence.ts:110` menyimpan `scan_image_url: null` (pemrosesan base64 ephemeral + SHA-256 hash) dan `storage.protect_delete` (`Migration 096:10`) membatasi `DELETE FROM storage.objects` di SQL.
8. **`[PUB-08]` Drift Kosakata Kanonikal Invarian 23:** Pemakaian `"Credit"`/`"Credits"` tanpa `"AI Credits"` (`LandingPage:55`, `DownloadPage:22`, `FaqPage:92`), `"riwayat transaksi"` (`FaqPage:50`), `"Pilihan Paket"`/`"Paket"` (`FaqPage:83`, `PublicLayout:73`), `"menu Profil Akun"` vs `/privacy-center` (`FaqPage:116`), `"pengaturan chatbot"` (`PrivacyPolicyPage:289`), `"Cek Ingredient"` (`RefundPolicyPage:217`, `TermsPage:211`), dan `"Paket Langganan"` (`TermsPage:220`).
9. **`[PUB-09]` Sintaks Markdown Mentah `(*...*)` / `*...*` di `6` Halaman Publik:** Sisa porting Markdown tercetak literal di [`LandingPage.tsx:587`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/LandingPage.tsx#L587), `FaqPage`, `MedicalDisclaimerPage`, `PrivacyPolicyPage`, `RefundPolicyPage`, & `TermsPage`.
10. **`[PUB-10]` Form `ContactPage.tsx:37-47, 184` Tanpa Validasi DB Check & Bocor `err.message`:** Tidak memeriksa batas `name` `1–120`, `email` `3–160`, `message` `5–4000` (`Migration 087:188-191`), membocorkan error Postgres mentah, dan `"Kirim Pesan Lain"` tidak mengosongkan `message`.
11. **`[PUB-11]` Bug Drawer Mobile `PublicLayout.tsx:14, 27-52` & Aksesibilitas WCAG:** Komentar `"Close mobile drawer on route change"` tidak memanggil `setMobileMenuOpen(false)`; tombol drawer, FAQ `LandingPage:625-635`, dan TOC drawer 4 halaman legal kekurangan `aria-expanded`, `aria-current`, `role="dialog"`, `aria-modal`, dan `Escape`.
12. **`[PUB-12]` Trap `opacity: 0` `useScrollReveal` (`src/hooks/useScrollReveal.ts`):** Dipasang pada heading Hero above-the-fold dan grid vertikal panjang tanpa timeout fallback maupun rule `@media print` (`opacity: 1`).

### 🟡 P2 — Medium / Hygiene

13. **`[PUB-13]` `138` Inline `style={{}}` & `7` `#hex` SVG di TSX (`LandingPage`, `AboutPage`) + `#hex` CSS (`landing.css`, `public-layout.css`).**
14. **`[PUB-14]` Kelas CSS Mati & Duplikasi CSS:** `cluv-py-7`, `cluv-pt-5` (`NotFoundPage:12, 37`), `cluv-accordion-categories`, `cluv-pb-3` (`FaqPage:172, 178`), `hero-left-column` (`LandingPage:92, 144`), campuran `.cluv-section.is-alt` vs `.landing-section`, kontras `.sweet-problem-card p` `opacity: 0.82` (`landing.css:561, 853`), serta file CSS tak terimpor (`public-pages.css` `1.537` baris & `legal-docs.css`).
15. **`[PUB-15]` Emoji Mentah (`☁️`, `✨`, `🌸`, `🌿`) & Gambar `AboutPage` Tanpa Dimensi (`width`/`height`/`loading="lazy"`).**
16. **`[PUB-16]` `: any` (`ContactPage:46`, `FaqPage:18`), `/register` saat login (`AboutPage:213`), timer `scrollTo` bocor & `5` Berkas `> 300` Baris (`364–717`).**

---

## 4. Temuan Portal Admin (`[ADM-01]`–`[ADM-25]`)

### 🔴 P0 — Blocker

1. **`[ADM-01]` Saldo `prepaid_tokens` & Postpaid Dijumlahkan ke Cadangan USD & Dikalikan Kurs IDR (`AdminFinancialsPage.tsx:737-749, 816, 1624` — Invarian 17):**
   - View `provider_balances` (`Migration 087:167-168`) mengisi `remaining_balance` bertipe **unit token** untuk `prepaid_tokens` dan `NULL` untuk postpaid. Baris `749` langsung menambahkan `totalRemainingUSD += remainingBalance` dan baris `816` mengalikannya dengan kurs IDR/USD (`remainingBalance * avgRate`) serta memberi simbol `$` — `10.000.000` token terhitung seolah `$10M` (~`Rp 160 Miliar`)!

2. **`[ADM-02]` Registrasi Vendor Gagal Constraint `CHECK` DB (`AdminFinancialsPage.tsx:65, 1032, 2324` & `database.types.ts`):**
   - `Migration 070:11-12` mewajibkan `billing_type IN ('prepaid_usd', 'prepaid_tokens', 'postpaid_usd', 'free_tier')`, sementara UI & types memakai **`'postpaid_credit'`** dan menghilangkan **`'free_tier'`** → simpan vendor postpaid selalu gagal `23514`.

3. **`[ADM-03]` Agregasi Klien Terpotong (`2.000` Log / `1.000` Invoice / `provider_deposits` Unbounded) & Drift Filter Tanggal (`AdminFinancialsPage.tsx:122, 207-321, 503-550`):**
   - Menarik raw rows ke browser lalu memotong periodenya di JS: pada skala produksi, data periode pembanding terpotong duluan (menghasilkan delta MoM `+100%` palsu dan runway `'Aman'` palsu), ditambah mismatch filter query `created_at` vs filter JS `paid_at`.

4. **`[ADM-04]` Bypass Biaya Fitur `credit_cost = 0`, Harga Negatif/Nol & Mutasi Harga/Deposit Tanpa Audit Log (`AdminPricingPage.tsx:109-221, 330-361, 480-491`, `AdminFinancialsPage.tsx:937-1047`):**
   - Mengubah `credit_cost` fitur berbayar ke `0` membuat `invoke-ai/billing.ts:94` melewati pemotongan kuota & kredit (akses gratis tak terbatas). `subscription_tiers` tidak memiliki `CHECK (price_idr >= 0)`, membolehkan harga negatif/nol atau menonaktifkan tier `free`. Mutasi tabel di kedua halaman juga tidak menulis ke `admin_audit_logs`.

5. **`[ADM-05]` `support_agent` Terkunci Total di `/admin/users` akibat Ketimpangan RLS vs Rute (`AdminUsersPage.tsx:123-163` vs `Migration 073:17-29` — Invarian 16):**
   - `App.tsx:173` & `AdminRoute.tsx:17` mengizinkan `support_agent` membuka `/admin/users` untuk memakai `cs_get_customer_summary`, namun `loadUsers()` mengkueri langsung `profiles` (termasuk `avatar_url`), `active_subscriptions`, dan `coin_balances` di bawah `is_admin()` (`Migration 073:17-29`) yang **mengecualikan `support_agent`**. CS hanya melihat `1` baris akunnya sendiri dan tidak pernah dapat mencari pelanggan.

6. **`[ADM-06]` `AdminLogsPage` Mengunduh Prompt Mentah & Output Biometrik/Chat Pelanggan ke Browser (`AdminLogsPage.tsx:148-150, 100, 761` vs `663-674` — Invarian 16 UU PDP):**
   - Walau modal menampilkan spanduk UU PDP bahwa obrolan & analisis biometrik disembunyikan, kueri `ai_request_logs` memilih penuh **`input_summary`**, **`output_summary`**, dan **`raw_output`** lewat policy `ai_logs_admin_select_all` (`is_admin()` termasuk `business_lead`).

7. **`[ADM-07]` Aktivasi Provider Unsupported `openai` & Penimpaan `thinking_budget` / Parameter (`AdminModelsPage.tsx:15, 77-81, 239-254, 544, 572` — Invarian 2 & 3):**
   - UI mengizinkan menyimpan/mengaktifkan provider `'openai'` padahal `_shared/aiProviders.ts` & `admin-set-api-key` tidak mendukung OpenAI (langsung mematahkan fitur live dengan `UNSUPPORTED_PROVIDER`).
   - Saat simpan, `parameters` ditimpa statis `{ temperature: 0.3, max_tokens: 8192 }` (menghapus `{ temperature: 0, top_p: 1, seed: 42 }` milik `face_analysis` serta memperbesar `max_tokens` `face_validation` dari `250`), dan `thinkingBudget` default `''` melenyapkan `thinking_budget: 0` wajib milik `ingredient_scan`/`face_validation`.

8. **`[ADM-08]` Probe Kesehatan Sistem Palsu, OpenRouter Hantu & Probe `face-images` di Browser (`AdminSystemHealthPage.tsx:78-87, 194-293` — Standar #7 & Invarian 16):**
   - Memeriksa `latestLog?.status === 'failed'` pada kolom ber-CHECK `'success' | 'error' | 'rejected_no_face' | 'rejected_no_quota'` sehingga status Gemini selalu hijau saat outage `error` 100%; masih menampilkan card **OpenRouter (Qwen / Groq Fallback)** yang selalu `'operational'`; menelan `'The resource was not found'` saat memanggil `supabase.storage.from('face-images').list('', { limit: 1 })` dari browser; serta menganggap Tavily & Tripay aktif hanya dari kueri DB cache/invoice.

9. **`[ADM-09]` Celah Kritis Rute Training Datasets, RLS Produk Nonaktif, Ground Truth Deterministik & `missions.metadata` (`AdminTrainingDatasetsPage`, `AdminProductsPage`, `AdminKnowledgeBasePage`, `AdminMissionsPage`):**
   - **Datasets (`App.tsx:183`, `AdminLayout:51-52`, `AdminTrainingDatasetsPage:128-164`):** Rute `/admin/training/datasets` masih terbuka meski navigasinya dikomentari keluar menunggu de-identifikasi, mengekspor JSONL mentah (`'candidate'`, `system_prompt`, `user_input`) tanpa scrubbing PII ataupun audit log.
   - **Produk (`Migration 026:33-35`, `Migration 030:52-63`, `AdminProductsPage:61, 134`):** Hanya ada policy `products_select_active` (`is_active = true`) tanpa `products_admin_select_all` → produk yang dinonaktifkan permanen menghilang dan tidak dapat dibuka ulang dari portal admin.
   - **Knowledge Base (`AdminKnowledgeBasePage`, `Migration 050`, `058`):** `0` UI pengelolaan untuk `ingredient_interactions` dan `clinical_condition_rules` (Invarian 6) serta menghilangkan 6 kolom regulasi `skincare_ingredients` (`aliases`, `is_banned_substance`, `is_drug_only`, `photosensitizing`, `pregnancy_safe`, `usage_time`).
   - **Missions (`AdminMissionsPage:105-114`, `272-301`):** Menghilangkan field `metadata.action` kunci `record_mission_progress` & routing UI (`Migration 093/095`), serta membolehkan `coin_reward = 0` & `cooldown_hours = 0` yang menabrak DB `CHECK (> 0)`.

### 🟠 P1 — High

10. **`[ADM-10]` Kurs Hardcoded `USD_TO_IDR = 16000` vs WAC Tercemar Deposit Token & Margin `'100%'` Saat Omzet `0` (`AdminFinancialsPage.tsx:487-494, 577, 847, 1551, 1909, 2027`).**
11. **`[ADM-11]` Simulator Promo Hardcoded (`49000` vs `Rp 69.000`, `~Rp 350`, Salah Pembagi Invoice) & Geser Waktu `-7 Jam` WIB pada Deposit `datetime-local` (`AdminFinancialsPage.tsx:145-163, 892, 947, 1079-1084, 2003, 2015`).**
12. **`[ADM-12]` Kuota Unlimited (`-1`) Terblokir `min={0}`, Matriks Kuota Non-Universal Menyesatkan & Desinkronisasi `defaultValue` Saat Error (`AdminPricingPage.tsx:109-221, 526-595`).**
13. **`[ADM-13]` Ketidakcocokan RBAC Antar Halaman Admin & Policy `is_admin()`:** `/admin/pricing` salah grup di [`AdminDashboardPage:225`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminDashboardPage.tsx#L225) (`canSeeConfig` vs `business`), `is_admin()` membuka RPC transaksi/keuangan bagi `tech_lead`, dan `clinical_reviewer` terblokir di `ai_request_logs` & Knowledge Hub (`App.tsx:165-194`, `Migration 031/032/073/093`).
14. **`[ADM-14]` Modal Detail Invoice Bocorkan `showSettleConfirm`/`settleNotes` Saat Tutup via Backdrop/`Escape`, Aksi Manual pada Status Non-`UNPAID`, Badge `REFUND`/`EXPIRED` Salah `'GAGAL'`, Hardcoded `'PRO'`/`Rp 25.000`, Nullable `user_id` & `6` `window.alert()` (`AdminTransactionsPage.tsx`).**
15. **`[ADM-15]` Bug Zombie Pass CS Summary, Tombol Role Diri Sendiri & `super_admin` bagi `tech_lead`, Input Angka Koin Tak Bisa Ketik `'-'`, & Pencarian Terbatas `150–200` Baris (`AdminUsersPage.tsx`, `AdminTransactionsPage.tsx`).**
16. **`[ADM-16]` `AdminLogsPage` Baca Kolom Usang `user_feedback` (bukan `ai_feedback`), Filter Mati `'timeout'`, & KPI Tercampur `[BG:...]`/`0ms` Cache Hit (`AdminLogsPage.tsx:35, 147, 264, 522`).**
17. **`[ADM-17]` `AdminModelsPage` & `AdminPromptsPage`: `universal_ai` Masuk Dropdown, Vault+DB Non-Atomik, Re-fetch Tiap Pilih Fitur, Abaikan `.error`, Filter Mati `AdminAuditLogsPage`, & Hilang Tampilan `FLASH_FALLBACKS` Gemini.**
18. **`[ADM-18]` Crash `null.toLocaleString()` (`AdminProductFormulasPage:373`), XSS `javascript:` `marketplace_url` (`AdminProductsPage:501`), & Kesenjangan Schema Mirroring di `Products`, `Formulas`, dan `TrainingDatasets`.**
19. **`[ADM-19]` Gap Invarian 15 di `AdminHandbookPage` (Tanpa Blokir Hardcoded Harga/Kredit, Tanpa Cek `!description.trim()`, `slug` Bisa Diubah Saat Edit) & Pipeline Telemetri Kosong (`AdminMarketIntelligencePage`: baca `user_feedback`, `|| 85`, `100%` saat nol, double-fetch concern, `record_market_correlation` & `record_formula_cache_hit` tidak dipanggil backend).**
20. **`[ADM-20]` Kueri Tanpa `.limit()` (`AdminSystemHealthPage:134-169`, `AdminFinancialsPage:297`, `AdminHandbookPage:84`, `AdminProductsPage:61`, `AdminMissionsPage:54`), Pembocoran `err.message` Postgres, & Hilangnya Audit Log Mutasi Admin Non-Vault.**

### 🟡 P2 — Medium / Hygiene

21. **`[ADM-21]` Pelanggaran Kosakata Invarian 19 & 23:** Pemakaian `"Koin"`, `"klinis"`, `"Medis"`, `"Reviewer Medis/BPOM"`, `"scan ingredient"`, `"Paket Langganan"` di `AdminDashboardPage`, `AdminUsersPage`, `AdminPricingPage`, `AdminHandbookPage`, `AdminKnowledgeBasePage`, `AdminMissionsPage`, `AdminProductFormulasPage`, & `AdminTrainingDatasetsPage`.
22. **`[ADM-22]` Hilangnya `.cluv-surface-admin` pada `AdminLayout.tsx:138` & Kelas CSS Mati:** `.bg-red-500`/`.bg-amber-500`/`.bg-emerald-500` + `.progress-bar-fill` transparan (`AdminFinancialsPage`), `.cluv-stat-subtext`, `.is-neutral`, `.admin-pricing-input` tak terimpor, `.admin-table-row` di luar halamannya, `.animate-spin`, `.text-slate-400`, & `.font-mono`.
23. **`[ADM-23]` `619` Inline `style={{}}` di `16` Berkas Admin TSX & `#hex` Hardcoded (`AdminFinancialsPage:2379-2572`, `admin-responsive.css`, `admin-financials.css`, `admin-prompts.css`, `admin-audit-logs.css`, `admin-handbook.css`).**
24. **`[ADM-24]` `68` Ekspresi `: any` / `as any` di Admin & Aksesibilitas WCAG:** Modals tanpa `role="dialog"`/`aria-modal`, `<label>` tanpa `htmlFor`, `<button>` tanpa `type="button"`/`aria-label`, hilang `.cluv-tabular-nums`, `<a>` Blob unattached di Safari (`AdminAuditLogsPage`, `AdminSystemHealthPage`), & kunci `key={idx}`.
25. **`[ADM-25]` `17/17` Halaman Portal Admin Melampaui Batas `<= 300` Baris (`375–2.583` Baris).**

---

## 5. Peta Rencana Perbaikan Bertahap (*Phase-Gating*, Semua Berkas Target `<= 300` Baris)

| Batch | Fokus Layer / Domain | Cakupan Temuan & Target Modular (`<= 300` Baris) |
| :--- | :--- | :--- |
| **Batch 6A** *(Disarankan Pertama)* | **Halaman Publik & Landing** | `[PUB-01]`–`[PUB-16]`: sinkronisasi `PrivacyPolicyPage` ke Gemini (`Migration 088/096`), `FaqPage` dinamis via `useFaqPricingContext`, fix WA dummy & URL APK env + `?download=`, bersihkan Invarian 13/19/23, literal `*...*`, validasi `ContactPage`, fix drawer `PublicLayout` & `useScrollReveal`, hapus `#hex`/inline/dead CSS (`public-pages.css`), serta pecah `LandingPage` (5 modul) & 4 halaman legal lewat `useDocumentScrollSpy` + `LegalDocumentShell` + clause TSX statis. |
| **Batch 6B** | **Admin DB Hardening & Health Edge Function** | Layer DB & Edge Function (`[ADM-03]`–`[ADM-09]`, `[ADM-13]`): **Migration 097** (RPC `cs_list_customers`, `get_admin_financial_summary`, `admin_get_ai_request_logs`, `products_admin_select_all`, akses RLS `clinical_reviewer`, guard `has_business_role()`/`has_tech_lead_role()`, `CHECK` `subscription_tiers`/`missions`, audit trigger/RPC) + Edge Function `admin-system-health`. |
| **Batch 6C** | **Admin Layout, Dashboard, CRM & Transaksi** | `[ADM-05]`, `[ADM-13]`, `[ADM-14]`, `[ADM-15]`, `[ADM-20]`–`[ADM-25]`: `.cluv-surface-admin`, `AdminDashboardPage` -> 3 berkas, `AdminUsersPage` -> 9 berkas (`cs_list_customers` + fix Zombie Pass & role guards), `AdminTransactionsPage` -> 8 berkas (reset modal close, 0 `window.alert()`, tier dinamis, `user_id: string | null`). |
| **Batch 6D-1** | **Admin Financials & Treasury (`2.583` baris)** | `[ADM-01]`–`[ADM-04]`, `[ADM-10]`, `[ADM-11]`, `[ADM-20]`–`[ADM-25]`: pecah `AdminFinancialsPage` menjadi ~`14` modul (`types`, `financialCalculations`, `useAdminFinancials`, kartu KPI/Dual-Track/Runway/Simulator/Modal), fix token-vs-USD, `'postpaid_usd'`/`'free_tier'`, kurs WAC, & timezone WIB deposit. |
| **Batch 6D-2** | **Admin Pricing & Quota Engine (`715` baris)** | `[ADM-04]`, `[ADM-12]`, `[ADM-21]`–`[ADM-25]`: pecah `AdminPricingPage` menjadi ~`7` modul (`types`, `useAdminPricing`, tabel Paket/Fitur/Kuota, modal Bullets), blok `credit_cost = 0` & harga negatif, dukung `-1` Unlimited & controlled draft state. |
| **Batch 6E** | **Admin AI Ops, Prompts, Logs, Audit & Health** | `[ADM-06]`–`[ADM-08]`, `[ADM-16]`, `[ADM-17]`, `[ADM-20]`–`[ADM-25]`: pecah `AdminModelsPage` (5), `AdminPromptsPage` (4), `AdminLogsPage` (5), `AdminAuditLogsPage` (5), `AdminSystemHealthPage` (5); blok `openai`/hapus OpenRouter, kunci preset Invarian 2/3, sambungkan `admin_get_ai_request_logs` + `ai_feedback` + `admin-system-health`. |
| **Batch 6F** | **Admin Knowledge Hub, Products, Formulas, Missions, Market & Datasets** | `[ADM-09]`, `[ADM-18]`–`[ADM-25]`: pecah 7 halaman menjadi komponen `<= 300` baris; tambah tab `ingredient_interactions` & `clinical_condition_rules`, 6 kolom `skincare_ingredients`, `missions.metadata.action` & `>= 1` checks, guard `AdminHandbookPage` (Invarian 15), fix null crash `FormulaDetailModal` & `javascript:` URL, gate `/admin/training/datasets`, & sinkronkan `AdminMarketIntelligencePage`. |

---

## 6. Batas Verifikasi Jujur (*Epistemic Honesty*)

1. Seluruh temuan pada laporan ini bersumber dari **audit statis Read-Only 100%** atas commit **`1273550`** dengan `0` suntingan di `src/` atau `supabase/`.
2. Karena tidak tersedianya `.env.local`, CLI `supabase`, dan CLI `deno` secara lokal, pengujian live atas RLS multi-role (`support_agent`, `clinical_reviewer`, `tech_lead`, `business_lead`), eksekusi query/RPC PostgreSQL produksi, unduhan APK aktual, serta interaksi UI/modal/drawer di browser belum dijalankan secara live.
