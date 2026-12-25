\# Handoff Teknis: Pivot Skincluv Sintesis (MVP 14 Hari)

\- **Tanggal:** 2026-12-24

\- **Acuan Otoritatif:** `docs/decisions.md` (ADR 005) & `AGENTS.md` (Invarian 1–28)

\- **Disetujui Founder:** YA

\- **Tujuan:** Menghentikan kebocoran biaya & risiko hukum sebelum 31 Des 2026, lalu merilis MVP "Skincluv Sintesis" (Alat Gratis Tanpa Login + Paket Kreator Rp 99k + Hosted Widget Brand Rp 399k) dalam 3 tahap ketat tanpa *feature creep*.

\---

\## 1. Peta Perubahan Rute Aplikasi

| Rute | Status Baru | Fungsi |

| :--- | :--- | :--- |

| `/` | **UBAH (Pintu Masuk Utama PLG)** | Landing ringkas + **Alat Gratis Tanpa Login** (2 tab: *Cek Skrip Anti-AHR/BPOM* & *Cek Bentrok Bahan INCI*). Rate limit 3x/hari per IP + Turnstile. |

| `/w/:brandSlug` | **BARU (Tahap 2)** | **Hosted Link-in-Bio Widget** multi-tenant untuk brand UMKM. Menampilkan katalog SKU brand + cek kecocokan tipe kulit/ibu hamil + matriks bentrok bahan (Rp 0 AI) + tautan beli produk. |

| `/dashboard` | **UBAH (Tahap 2)** | Workspace kreator/brand: riwayat cek skrip, kelola katalog & slug `/w/:brandSlug`, status paket, dan panduan penempatan link aman marketplace. |

| `/chatbot` | **TURUNKAN PANGKAT** | Bukan lagi default redirect setelah login. Hanya diakses sebagai modul *Safe Rewrite* atau asisten katalog terbatas bagi pengguna terdaftar/berbayar. |

| `/ingredient-scan` | **PERTAHANKAN (Refactor)** | Terhubung ke tab *Cek Bahan*, ubah menjadi *cache-first* + fallback `<input type="file">`. |

| `/face-scan` | **BEKUKAN (Tahap 0)** | Dijaga `VITE_ENABLE_FACE_SCAN=false`. Redirect otomatis ke `/` jika flag `false`. Hapus dari seluruh menu/navigasi mobile & desktop. |

| `/missions` | **BEKUKAN / NONAKTIFKAN** | Hapus dari navigasi. Nonaktifkan seluruh trigger pemberian kredit otomatis di DB. |

| `/pricing` | **UBAH (Tahap 0 & 2)** | Hapus Glow Rp 25k / Pro Rp 49k datar & harga coret permanen. Tampilkan Free Tool, Comply Rp 99k/bln (Early Bird Rp 49k bertanggal jelas), dan Brand Suite Rp 399k/bln. |

\---

\## 2. Perubahan Skema Database (Supabase Migrations)

Seluruh migrasi baru wajib mempertahankan RLS ketat, tidak menghapus tabel/constraint historis (`coin_balances`, `universal_ai`, `face_validation = 0`), dan menjaga paritas nama field 1:1 dengan TypeScript.

\### A. Migrasi Tahap 0 (`*_disable_legacy_bleed.sql`)

1\. Nonaktifkan (`is_active = false`) seluruh 7 misi boros di tabel misi (`daily_login`, `daily_chatbot`, `weekly_chatbot`, `daily_face_scan`, `weekly_3_scans`, `weekly_ingredient`, `streak_30_days`).

2\. Nonaktifkan (`is_active = false`) paket datar lama (`glow_30d`, `pro_30d` — sesuaikan dengan `slug`/`code` aktual di tabel paket) dan set `original_price_idr = NULL` agar harga coret tidak pernah terender.

3\. Perbarui tabel konfigurasi model AI admin: hapus/blokir `gemini-3.6-flash`, `gemini-3.8-flash`, `gpt-5.4-nano`, `gemini-3.1-flash-lite`; set default aktif ke `gemini-2.5-flash-lite` (fallback `gpt-6-luna`).

\### B. Migrasi Tahap 1 (`*_create_compliance_engine.sql`)

1\. Tabel `compliance_rules`:

   \- `id` (uuid PK), `category` (`bpom_overclaim` | `tiktok_ahr` | `bpom_ingredient_limit` | `halal_claim`)

   \- `pattern` (text — kata/frasa/regex terindeks), `match_type` (`exact` | `phrase` | `regex`)

   \- `severity` (`high` | `medium`), `regulation_ref` (text, mis. `PerBPOM 18/2024`), `reason_id` (text), `safe_alternative_id` (text), `is_active` (boolean)

   \- RLS: Read-only untuk `anon` & `authenticated` (atau diakses via Edge Function agar daftar mentah tidak mudah di-scrape penuh).

2\. Tabel `public_tool_usage`:

   \- `id` (uuid PK), `client_hash` (text — hash SHA-256 IP + UA + tanggal WIB), `tool_type` (`script_check` | `inci_check`), `usage_count` (int), `created_at` (timestamptz).

   \- RPC atomik `check_and_increment_public_quota(p_client_hash text, p_tool_type text, p_daily_limit int default 3)`.

3\. Pastikan file seed `supabase/seed/compliance_rules_seed.sql` dipisah sehingga bisa diisi/diperbarui ulang tanpa merusak struktur migrasi.

\### C. Migrasi Tahap 2 (`*_create_b2b_hosted_widgets.sql`)

1\. Tabel `brand_widgets`:

   \- `id` (uuid PK), `owner_user_id` (uuid FK auth.users), `brand_slug` (text unique lowercase), `brand_name` (text), `logo_url` (text nullable), `wa_cs_url` (text nullable), `accent_token` (text — preset Tailwind, BUKAN hex bebas), `is_published` (boolean default false), `created_at`, `updated_at`.

   \- RLS: Public `SELECT` hanya jika `is_published = true`; `INSERT/UPDATE/DELETE` hanya `auth.uid() = owner_user_id`.

2\. Tabel `brand_widget_products`:

   \- `id` (uuid PK), `widget_id` (uuid FK `brand_widgets` ON DELETE CASCADE), `product_name` (text), `bpom_nie` (text nullable), `category` (text), `inci_list` (text[]), `skin_types` (text[]), `buy_url` (text), `price_idr` (int), `is_active` (boolean).

   \- RLS mengikuti kepemilikan `brand_widgets`.

3\. Tabel `subscription_plans` (atau tambah baris baru di tabel paket eksisting):

   \- `comply_monthly` (Rp 99.000/30 hari, atau promo early bird bertanggal eksplisit Rp 49.000).

   \- `brand_suite_monthly` (Rp 399.000/30 hari, kuota 1 Hosted Widget + 30 SKU + kuota Rewrite AI berbobot).

\---

\## 3. Backlog Eksekusi Bertahap (WAJIB BERURUTAN)

\### TAHAP 0 — Tutup Kebocoran & Pagar Darurat (Hari 1–2 | Target Selesai: &lt;= 30 Des 2026)

\- \[ \] **T0.1:** Migrasi DB nonaktifkan 7 Misi Glow harian, nonaktifkan paket datar Glow/Pro, bersihkan `original_price_idr`, dan perbarui konfigurasi AI Router ke `gemini-2.5-flash-lite` / `gpt-6-luna`.

\- \[ \] **T0.2:** Audit seluruh Edge Functions: matikan Google Search Grounding secara default, hapus referensi `gemini-3.6/3.8-flash` & `gemini-3.1-flash-lite`, tambahkan *circuit breaker* kuota harian global.

\- \[ \] **T0.3:** Pasang feature flag `VITE_ENABLE_FACE_SCAN=false`; sembunyikan `/face-scan` dan `/missions` dari navigasi mobile (ganti navigasi mobile menjadi: `Cek Skrip`, `Cek Bahan`, `Widget/Workspace`, `Akun`) dan desktop.

\- \[ \] **T0.4:** Hapus `vercel.json` dan `netlify.toml`. Pastikan build Cloudflare Pages (`build:app` & `build:admin`) bersih dengan 0 chunk admin di bundle publik.

\- \[ \] **T0.5:** Perbarui `src/components/faq/publicFaqData.tsx`, halaman legal (`src/components/legal/*`), dan teks landing page: hapus janji "check-in harian" / "Gratis AI Credits Awal", hapus klausula baku non-refundable sepihak, pasang *age gate* 18+ di formulir registrasi, dan perbarui rujukan regulasi ke Kepmenkes 951/2026 & PerBPOM 18/2024.

\### TAHAP 1 — MVP Alat Gratis Tanpa Login / PLG Entry (Hari 3–7)

\- \[x\] **T1.1:** Migrasi DB `compliance_rules` + `public_tool_usage` + Edge Function `check-script-compliance` (100% deterministik Lapis 0 Rp 0: sorot kata Merah/Kuning, tampilkan pasal rujukan & saran kalimat aman).

\- \[x\] **T1.2:** Bangun tombol opsional **"Tulis Ulang Aman (AI)"** (Lapis 1 `gemini-2.5-flash-lite`, hanya terpanggil jika pengguna klik tombol dan lolos JWT, Age Gate 18+, `checkDailyCircuitBreaker`, serta kuota **3x/bulan** akun gratis via kunci `user:<user_id>:YYYY-MM`).

\- \[x\] **T1.3:** Bangun beranda `/` sebagai **Alat Gratis Tanpa Login** dengan 2 tab:

  \- Tab 1: *Cek Naskah Live & Deskripsi Produk (Anti-AHR & BPOM)*

  \- Tab 2: *Cek Bentrok Bahan & Batas PerBPOM 25/2025* (teks INCI + unggah foto `<input type="file">` *cache-first*).

\- \[x\] **T1.4:** Tambahkan banner detektor *in-app browser* (TikTok/Instagram WebView -&gt; panduan "Buka di Chrome/Safari") dan pastikan alur login utama mendukung **OTP Email 6 digit** via Supabase Auth.

  \- *Catatan Operasional Live Supabase Auth:* Pastikan template email Auth Supabase live (Magic Link / Confirm Signup) memuat placeholder `{{ .Token }}` agar pengguna WebView menerima kode OTP 6 digit yang dapat diketik langsung di `/login`.

\- \[x\] **T1.5:** Pastikan seluruh halaman alat gratis memakai disclaimer Invarian 19 dan batas 3x/hari terverifikasi Cloudflare Turnstile.

\### TAHAP 2 — Monetisasi Self-Serve & Hosted Widget Brand (Hari 8–14)

\- \[ \] **T2.1:** Migrasi DB `brand_widgets` & `brand_widget_products` beserta RLS.

\- \[ \] **T2.2:** Bangun halaman publik ringan `/w/:brandSlug`: pengunjung memilih tipe kulit / kondisi (mis. bumil/busui, sensitif) + bahan aktif yang sedang dipakai di rumah -&gt; sistem mencocokkan SKU brand secara deterministik (Rp 0 AI) menggunakan ulang kartu visual (`conflict_matrix`, `routine_plan`, `product_comparison`) + tombol beli ke marketplace/WA.

\- \[ \] **T2.3:** Bangun panel kelola sederhana di `/dashboard` untuk membuat slug, menambah/edit hingga 30 SKU, menyalin URL `/w/:brandSlug`, mengunduh QR Code PNG untuk kartu paket, dan menampilkan banner peringatan Invarian 28 (larangan pasang link di Chat Shopee / layar LIVE TikTok).

\- \[ \] **T2.4:** Perbarui halaman `/pricing` & integrasi pembayaran (verifikasi TriPay atau tambah adapter Duitku/Midtrans: QRIS + e-wallet 1-tap; matikan VA/minimarket < Rp 50.000; tanpa harga coret palsu) untuk paket **Comply Rp 99k/bln** dan **Brand Suite Rp 399k/bln**.

\- \[ \] **T2.5:** Tambahkan GitHub Actions workflow: (a) ping *keepalive* Supabase tiap 3 hari, (b) skrip panduan/cron backup `pg_dump` terenkripsi.

\### TAHAP 3 — STRICT HOLD (DILARANG DIKERJAKAN TANPA PERSETUJUAN PASCA-VALIDASI HARI KE-60)

\- \[ \] Pembungkus 1-line `<iframe>` embed (Scalev CSP / OrderOnline / Berdu / WP) — hanya dibangun jika ≥3 klien meminta.

\- \[ \] Migrasi infrastruktur ke VPS Lokal Indonesia + Coolify — hanya dilakukan jika ≥2 klien berbayar.

\- \[ \] Menghidupkan kembali `/face-scan` atau integrasi Shopify Global (Plan B2).

\---

\## 4. Definition of Done (Wajib di Setiap Akhir Tahap)

1\. Seluruh file `.ts`/`.tsx` yang disentuh &lt;= 300 baris, 0 `any`, 0 `#hex`/`rgba()` baru.

2\. `npm run lint` -&gt; 0 error.

3\. `npx tsc -b && npm run build` (termasuk `build:app` & `build:admin`) -&gt; hijau.

4\. Seluruh unit test Vitest lulus + tambah minimal 1 unit test untuk fungsi baru (khususnya parser aturan kepatuhan dan rate limiter).

5\. Ringkasan perubahan dicatat di `CHANGELOG.md` dengan tanggal aktual.

