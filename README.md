# Skincluv Sintesis

Platform kepatuhan konten kosmetik (Anti-AHR TikTok Shop, PerBPOM, & Halal BPJPH), cek bentrok bahan INCI deterministik (Rp 0 AI), dan **Hosted Brand Widget** untuk kreator, seller, serta UMKM beauty Indonesia.

---

## 4 Pilar Utama

| Pilar | Rute | Deskripsi |
| :--- | :--- | :--- |
| **PLG Pre-Check Kepatuhan & Bahan** | `/` | Cek skrip promosi (116 aturan regulasi deterministik, Rp 0 AI), cek bentrok bahan INCI & batas PerBPOM 25/2025, serta opsi **Tulis Ulang Aman (AI)** (`gemini-2.5-flash-lite`). |
| **Hosted Brand Widget & Workspace** | `/w/:brandSlug`, `/dashboard` | Widget rekomendasi & cek bentrok bahan deterministik Rp 0 AI (maks 30 SKU + QR Code lokal via `uqr`) untuk Bio IG/TikTok, WhatsApp CS, dan sisipan kemasan. |
| **Monetisasi Self-Serve** | `/paket`, `/checkout`, `/profile/billing` | Paket prabayar 30 hari tanpa auto-debit (`comply_monthly` & `brand_suite_monthly`) via Tripay (`< Rp 50.000` khusus QRIS & e-wallet). |
| **Admin Console Ramping** | `/admin` | 5 menu datar operasional: **Beranda**, **Pelanggan & Tagihan**, **Widget Brand**, **Kepatuhan & Bahan**, dan **Pesan CS & Sistem**. |

---

## Tech Stack

| Layer | Teknologi |
| :--- | :--- |
| Frontend | React 19, TypeScript 6, Vite 8 |
| Styling & UI | Tailwind CSS v4 (1 berkas `src/index.css`), Radix UI (`@/components/ui`) |
| State & Routing | Zustand 5, React Router 7 |
| Backend / DB | Supabase (PostgreSQL 17, Auth OTP Email, Vault, Edge Functions Deno) |
| AI Runtime | Google Gemini (`gemini-2.5-flash-lite`) khusus fitur opsional `safe_rewrite` |
| Pembayaran | Tripay (QRIS, E-Wallet, Virtual Account, Retail) |
| Hosting | Cloudflare Pages Free (dual-surface `build:app` & `build:admin` + `public/_headers`) |

---

## Perintah Pengembangan & Verifikasi

```bash
npm install

# Development lokal
npm run dev

# Verifikasi kualitas penuh
npm run lint
npx tsc -b
npm run build:app     # Consumer surface (0 chunk admin)
npm run build:admin   # Admin surface (0 chunk consumer)
npm test              # Vitest suite & static invariants
```

---

## Struktur Proyek Ringkas

```text
skincluv/
├── public/                    # favicon, icons, _headers (CSP Cloudflare Pages), 1 webp auth
├── src/
│   ├── components/
│   │   ├── admin/             # 5 menu Admin Sintesis (dashboard, billing, widgets, compliance, operations)
│   │   ├── compliance/        # Workbench PLG 2 tab (Skrip AHR/BPOM & INCI)
│   │   ├── dashboard/         # BrandWidgetManagerPanel, SKU CRUD & QR modal
│   │   ├── widget/            # Kartu deterministik /w/:brandSlug
│   │   ├── profile/           # Kartu paket Comply/Brand Suite & kuota Tulis Ulang AI
│   │   ├── privacy/           # Ekspor JSON & hapus akun permanen UU PDP
│   │   └── ui/                # Registry tunggal primitif Tailwind v4 + Radix
│   ├── constants/skinTypes.ts # Konstanta tipe kulit shared (Widget & Admin KB)
│   ├── pages/
│   │   ├── admin/             # 5 halaman Admin (Dashboard, Billing, Widgets, Compliance, Operations)
│   │   ├── app/               # Dashboard, Pricing, Checkout, PaymentSuccess, Profile, PrivacyCenter
│   │   ├── auth/              # Login (OTP Email), Register, Forgot/Reset Password, AuthCallback
│   │   └── public/            # BrandWidget, Contact, FAQ, Legal statis TSX
│   └── routes/                # ConsumerSubRouter & AdminSubRouter
├── supabase/
│   ├── functions/             # 7 Edge Functions aktif + _shared/
│   │   ├── check-script-compliance/
│   │   ├── admin-system-health/
│   │   ├── admin-set-api-key/
│   │   ├── submit-contact/
│   │   ├── tripay-invoice/
│   │   ├── tripay-check-status/
│   │   └── tripay-webhook/
│   ├── migrations/            # Migrasi historis 001–112 (dilindungi)
│   └── config.toml
└── tests/                     # Suite pengujian unit, kontrak & invarian statis
```

---

## Environment Variables (Frontend)

Buat `.env.local` dengan:

```bash
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon-key>
VITE_TURNSTILE_SITE_KEY=<turnstile-site-key>
VITE_APP_SURFACE=all   # all | app | admin
```

Seluruh secret server (`SUPABASE_SERVICE_ROLE_KEY`, `TRIPAY_API_KEY`, `TRIPAY_PRIVATE_KEY`, `TRIPAY_MERCHANT_CODE`, `TURNSTILE_SECRET_KEY`, dan Vault `gemini_api_key`) dikelola di Supabase Secrets/Vault dan **tidak pernah** dikirim ke frontend.

---

## Deploy Edge Functions Aktif (Supabase)

```bash
npx supabase db push --remote
npx supabase functions deploy check-script-compliance
npx supabase functions deploy admin-system-health
npx supabase functions deploy admin-set-api-key
npx supabase functions deploy submit-contact
npx supabase functions deploy tripay-invoice
npx supabase functions deploy tripay-check-status
npx supabase functions deploy tripay-webhook
```

Untuk panduan arsitektur & invarian lengkap, lihat [AGENTS.md](./AGENTS.md).
