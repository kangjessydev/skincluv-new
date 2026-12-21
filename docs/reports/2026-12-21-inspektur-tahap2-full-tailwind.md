# Laporan Audit Independen `role-inspektur` — Batch 2E Final Clean-Room & Full Live Browser (Tahap 2: 100% Pure Tailwind CSS v4 + Single `@/components/ui`)

- **Tanggal:** 2026-12-21
- **Peran:** `role-inspektur` (Mode *Audit-Only*, *Clean-Room Trust Boundary*)
- **Branch:** `feat/tailwind-shadcn-rebuild` (`HEAD`: `ac0ba32` + working tree Batch 2E `tests/` dari `role-tester`)
- **Acuan:** ADR 004 (`docs/decisions.md`), [`2026-12-21-inspektur-tahap1-tailwind-preview.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-21-inspektur-tahap1-tailwind-preview.md), [`2026-12-21-tester-tahap2-full-tailwind.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-21-tester-tahap2-full-tailwind.md)
- **Batas Wewenang Mutlak:** **0** berkas diubah di `src/`, `tests/`, `supabase/`, `vite.config.ts`, `package.json`, `docs/decisions.md`, `CHANGELOG.md`, maupun `.agents/`; **0** `git commit` / `git push`; **0** panggilan API Gemini berbayar; **0** rahasia/env dibaca; seluruh tab browser Orca headless telah ditutup (`tabs: []`).

---

## 1. Putusan Akhir (*Verdict*)

**`CHANGES REQUIRED`**

Migrasi Tahap 2 **100% Pure Tailwind CSS v4 + Single `@/components/ui`** mencapai loncatan mutu luar biasa: **0 P0 blocker**, seluruh temuan P0/P1/P2 dari Tahap 1 telah **tuntas diperbaiki dan terverifikasi live**, ukuran bundle CSS turun **−68,7%** (`333.19 kB` → **`104.28 kB`** / `15.99 kB` gzip), **0** error/warning console, **0** HTTP `>= 400`, **0** overflow horizontal lintas semua rute & viewport, serta **21/21 file tes (`198/198`) hijau**.

Namun, inspeksi visual screenshot langsung + *Variant Analysis* mengungkap **1 bug tata letak sistemik P1** yang sangat mudah diperbaiki (akar masalah **2 baris kode**): [`Button.tsx:140`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/Button.tsx#L140) dan [`Badge.tsx:71`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/Badge.tsx#L71) membungkus `{children}` di dalam `<span>{children}</span>` (`display: inline`), sehingga **semua pemanggil yang mengirim `<Icon />` + teks/`<span>` sebagai `children`** (total **12 situs `<Button>` + 8 situs `<Badge>`**) merender ikon **bertumpuk vertikal di atas teks** dan menekan batas atas/bawah kapsul. Ini terlihat langsung di **sidebar global konsumen (`Chat Baru`)**, **above-the-fold `/chatbot` (`Mulai Skin Assessment`, `Cek Foto Kemasan`)**, **`/admin` (`Segarkan`)**, **`/dashboard` (`0 Wajah`, `0 Komposisi`)**, dan **`/face-scan` + `/ingredient-scan` (`Biaya 5/3 Credits AI`)**.

Perbaikan 2 baris pada kedua primitif tersebut (+ *polish* opsional P2-1..P2-4 di bawah) akan langsung meloloskan cabang ini ke **`APPROVED`**.

---

## 2. Verifikasi Statik, Bundle & Diff Allowlist

| Pemeriksaan | Status | Bukti Terukur |
| :--- | :---: | :--- |
| `find src -name '*.css'` | **LULUS** | Hanya `src/index.css` (**`126` baris**, `< 130L`) |
| Direktori & prefix terhapus (`src/styles/`, `src/components/ui/shadcn/`, `\bcluv-`) | **LULUS** | `src/styles` absent, `src/components/ui/shadcn` absent, `grep -rnE '\bcluv-' src/` = **`0`** |
| 8 halaman yang dipangkas (`DesignSystemPage`, `DownloadPage`, `AboutPage`, `NotificationsPage`, `AppPricingPage`, `AppFaqPage`, `TransactionHistoryPage`, `CoinHistoryPage`) | **LULUS** | Seluruh `find src -iname "*<Page>*"` kosong |
| `git status --short` & path terlindungi (`bc9fdc4..HEAD`) | **LULUS** | `0` diff di `supabase/` (hanya `?? supabase/.branches/` lokal pre-existing), `src/store/`, `src/types/`, `.env.local`, `supabase/.env.local`. Di `src/hooks/` hanya [`useScrollReveal.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useScrollReveal.ts) (rename selector `.cluv-reveal` → `[data-reveal]`, `0` perubahan kontrak RPC) |
| `npm run lint` (`oxlint`) | **LULUS (`0` errors)** | `0 errors`, **`25 warnings`** (lihat P2-4 untuk rincian) |
| `npm test` (`vitest run`) | **LULUS** | **`21 passed (21)`**, **`198 passed (198)`** (durasi `21.45s`) |
| `oxlint -D no-undef supabase/functions/` | **LULUS (via allowlist tes)** | Pemanggilan CLI mentah tanpa globals Deno mengeluarkan `233` error global (`Deno`, `console`, `performance`, dsb.); suite `tests/repoInvariants.test.ts:240-300` mengonfirmasi **`0`** undefined identifier di luar allowlist |
| `npm run build:app` (`VITE_APP_SURFACE=app`) | **LULUS (exit `0`)** | `43` chunk JS, **`0` admin chunks**, PWA `53` precache entries (`1613.79 KiB`) |
| `npm run build:admin` (`VITE_APP_SURFACE=admin`) | **LULUS (exit `0`)** | `23` chunk JS, **`0` consumer chunks** (hanya `AdminDashboardPage-Dg6jaEW0.js`) |
| Ukuran & kebersihan CSS produksi (`dist/assets/index-CFiySJlu.css`) | **LULUS** | **`104,281` bytes (`104.28 kB`, gzip `15.99 kB`)** vs `333.19 kB` pra-rebuild (**−68,7%**); `0` `cluv-`, `0` `--cluv-`, `0` `@layer legacy`, `@layer base`: `1`, `@layer utilities`: `1`, `prefers-reduced-motion`: `1` |
| Batas `<= 300L` (di luar `database.types.ts`, `database.ts`) | **LULUS** | **`0`** file `> 300L` di `src/` |
| `any`, `#hex`/`rgb()`/`rgba()` di `src/**/*.{ts,tsx}`, `transition-all`, raw `motion`/`domMax`/`layoutId`, `turnstile.css` | **LULUS** | **`0`** matches untuk seluruh pola terlarang (hanya `AnimatePresence`/`LazyMotion`/`MotionConfig`/`domAnimation` di file resmi) |
| Anti-slop: `<div/span/li/p onClick>` | **LULUS** | **`0`** matches |
| Anti-slop: `outline-none` tanpa `focus-visible` | **LULUS** | `Tabs.tsx:130`, `InlineCommitInput.tsx:90`, dan tombol `ChatComposer.tsx` memiliki `focus-visible:ring-2` pada baris berdekatan; `<textarea>` di `ChatComposer.tsx:207` memakai `focus:outline-none` di dalam kontainer input |

---

## 3. Verifikasi Penutupan Temuan Tahap 1

| Temuan Tahap 1 | Status Tahap 2 | Bukti Live Browser |
| :--- | :---: | :--- |
| **P0:** `@layer legacy` sebelum `@layer base` merusak seluruh halaman lama | **TERTUTUP (100%)** | `@layer legacy` dihapus total; `/` `h1` `48px` `fw:800` `Nunito`, `/face-scan`, `/ingredient-scan`, `/profile`, `/admin/*` seluruhnya tampil dengan padding, border, dan warna utuh |
| **P1:** `Escape` menutup sekaligus Dropdown Akun + Drawer Mobile | **TERTUTUP (100%)** | Teruji live `390×844` `/chatbot` dengan `PointerEvent`: `[before-esc]` `drawerExpanded:"true", menuOpen:true, sheetOpen:true` → **Esc #1:** `drawerExpanded:"true", menuOpen:false, sheetOpen:true` → **Esc #2:** `drawerExpanded:"false", menuOpen:false, sheetOpen:false` |
| **P2-1:** Rule unlayered `.inline { display: inline-block }` | **TERTUTUP (100%)** | Probe `<span class="inline">` terukur **`inlineDisplay: "inline"`** di seluruh rute publik & auth |
| **P2-2:** Duplikasi 2 `<h1>` & sapaan terpotong `"Halo, Pengg..."` di `/chatbot` mobile | **TERTUTUP (100%)** | `h1Count: 1` (`"Halo, Pengguna"`), `greetingOccurrences: 1`, `truncatedHeaderEl: []`, topbar ringkas `"Skinsistant"` |
| **P2-3:** Ruang bawah `/dashboard` mobile `176px` | **TERTUTUP (100%)** | `mainPb: "80px"` + `childPb: "24px"` = **`104px`** di atas `navH: 57px` (seimbang) |
| **P2-4:** `/admin` mobile `+56px` (`900px` pada viewport `844px`) | **TERTUTUP (100%)** | Seluruh rute mobile `/admin*`: `hdrH: 56`, **`mainMinH: "auto"`** |
| **Fold mobile `/chatbot`:** Starter chip #4 terpotong (`17.75px`) | **TERTUTUP (100%)** | Ke-4 starter chip tampil penuh di atas composer (`bottom` chip terbawah `543px` vs `composerTop: 653px` → **`110px` ruang napas bersih**) |
| **`1126 ms` membungkus 2 baris di `/admin`** | **TERTUTUP (100%)** | Terformat `id-ID` satu baris: **`1.126 ms`** |
| **Status `"unconfigured"` & header `"KUNCI API"`** | **TERTUTUP (100%)** | `hasUnconfigured: false` (kini `Belum Diatur`); `<th>` `"Kunci API"` memiliki `text-transform: uppercase` (`KUNCI API`) |

---

## 4. Ringkasan Temuan Baru Berdasarkan Prioritas (`P0`–`P3`)

### P0 — Blocker
**Tidak ada (`0` temuan P0).**

---

### P1 — Bug Sistemik Tata Letak (2-Baris Root Fix, 20 Situs Terdampak): `Button.tsx` & `Badge.tsx` Membungkus `{children}` dalam `<span>` Inline

- **Akar Masalah:**
  1. [`src/components/ui/Button.tsx:140`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/Button.tsx#L140):
     ```tsx
     <span>{children}</span>
     ```
  2. [`src/components/ui/Badge.tsx:71`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/Badge.tsx#L71):
     ```tsx
     <span>{children}</span>
     ```
- **Mekanisme Kegagalan:** Komponen induk sudah `inline-flex items-center justify-center gap-2` (atau `gap-1`), tetapi wrapper `<span>` tanpa `flex` memutus *flex formatting context* bagi anak-anak di dalamnya. Setiap kali caller meneruskan `<Icon />` + teks/`<span>` langsung sebagai `children` (bukan via prop `iconLeft`/`icon`), elemen SVG yang bertindak sebagai child `<span class="inline">` ter-render **di baris atas** tepat di atas teks dan menekan tepi kapsul.
- **Bukti Live Visual (Terkonfirmasi di Screenshot):**
  - Sidebar global konsumen (`con-chat-idle-desk1440.png`, `con-dash-desk1440.png`, `con-billing-credits-desk.png`): **`+` / `Chat Baru`** bertumpuk vertikal dan menempel tepi kiri/bawah.
  - `/chatbot` hero `390×844` (`con-chat-idle-mob.png`) & `1440×900` (`con-chat-idle-desk1440.png`): **`Mulai Skin Assessment`** & **`Cek Foto Kemasan`** bertumpuk vertikal dan memotong garis tepi kapsul.
  - `/admin` (`adm-home-desk.png` & `adm-home-mob.png`): tombol **`Segarkan`** kanan atas menumpuk ikon refresh di atas label.
  - `/dashboard` (`con-dash-desk1440.png`): badge **`0 Wajah`** & **`0 Komposisi`** menumpuk ikon di atas teks.
  - `/face-scan` (`con-face-mob.png`) & `/ingredient-scan` (`con-ing-mob.png`): badge **`Biaya 5 Credits AI`** & **`Biaya 3 Credits AI`** menumpuk ikon `Sparkles` di atas teks.
- **Daftar Lengkap *Variant Analysis* (Seluruh Situs Terdampak di `src/`):**
  - **`<Button>` (12 situs):**
    - `src/pages/admin/AdminDashboardPage.tsx:75-86` (`Segarkan`)
    - `src/components/layout/ConsumerSidebar.tsx:90` (`Chat Baru`)
    - `src/components/chat/ChatWelcomeHero.tsx:87, 95, 123, 131` (`Mulai Skin Assessment`, `Cek Foto Kemasan` — kedua varian empty & with-scan)
    - `src/components/chat/ChatComposer.tsx:101, 104` (CTA kuota/credits habis)
    - `src/components/chat/ChatMessageList.tsx:132, 136, 221, 228` (tombol misi/upgrade & action chips)
  - **`<Badge>` (8 situs):**
    - `src/components/dashboard/DashboardAnalyticsCard.tsx:242, 246` (`0 Wajah`, `0 Komposisi`)
    - `src/components/face-scan/FaceUploadStage.tsx:190` (`Biaya 5 Credits AI`)
    - `src/components/ingredient-scan/IngredientUploadStage.tsx:187` (`Biaya 3 Credits AI`)
    - `src/components/scans/ScanHistoryFilterBar.tsx:213` (pill filter aktif + tombol `X`)
    - `src/pages/admin/AdminDashboardPage.tsx:192, 199, 206` (quick-link badges role terbatas)
- **Rekomendasi Perbaikan (Minimal, Aman & Standar shadcn/ui):**
  - Hapus wrapper `<span>` di sekitar `{children}` pada [`Button.tsx:140`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/Button.tsx#L140) dan [`Badge.tsx:71`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/Badge.tsx#L71) sehingga menjadi `{children}` langsung di dalam flex container `inline-flex items-center gap-*` (atau seragamkan ke prop `iconLeft`/`icon` jika ingin kontrak ketat — menghapus `<span>` langsung memperbaiki semua 20 situs dalam 2 baris).

---

### P2 — Temuan Visual, Performa Motion & Hygiene Lint

| ID | Lokasi | Bukti & Dampak | Rekomendasi (`role-frontend`) |
| :--- | :--- | :--- | :--- |
| **P2-1** | `/admin/users`, `/admin/products?tab=produk`, `/admin/products?tab=bahan` (`1280×800`) | Kolom aksi kanan terpotong oleh *horizontal scroll* tabel pada viewport `1280×800` (konten `~1024px`): di `adm-users-desk.png` header terpotong `"AKS"` & tombol `"Role"` keluar area pandang (`btnsOverflow: ["Role","Role"]`); di `adm-prod-desk.png` tombol `"Edit"` & toggle terpotong kanan; di `adm-bahan-desk.png` `"STATUS AHLI"` mepet tepi, kolom `"AKSI"` di luar area, dan select filter terpotong `"Semua Rating Kear..."`. Tidak menyebabkan overflow halaman (`sw === iw`), namun menurunkan keterbacaan aksi cepat admin pada laptop 1280px. | Padatkan padding horizontal sel/kolom opsional atau gunakan *sticky right action column* / sembunyikan sub-info ke baris kedua pada `< 1440px`, serta lebarkan `min-w` select `"Semua Rating Keamanan"`. |
| **P2-2** | [`src/components/ui/BottomSheet.tsx:116`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/BottomSheet.tsx#L116) | Menggunakan `transition-[max-height] duration-200` (properti layout yang memicu *re-layout/paint* pada perangkat seluler kelas menengah; mengonfirmasi catatan `role-tester`). | Ganti transisi `isExpanded` ke animasi berbasis `transform` (`translateY`) atau GPU-composited. |
| **P2-3** | [`src/pages/admin/AdminDashboardPage.tsx:70`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminDashboardPage.tsx#L70) vs `PageHeader` | Inkonsistensi font `<h1>` di konsol Admin: `/admin` merender `<h1>` dengan **`Inter`** (`font-admin`), sedangkan `/admin/users`, `/admin/transactions`, `/admin/products`, dan `/admin/settings` merender `<h1>` dengan **`Nunito`** (`font-display`). | Terapkan satu font heading konsol admin secara konsisten (disarankan `font-admin` / `Inter` di seluruh `/admin*`). |
| **P2-4** | `npm run lint` (`25 warnings`, naik dari `3` di Tahap 1) | Rincian: `22` warning `react-hooks(exhaustive-deps)` pada tabel admin termigrasi (missing `renderActions` + unnecessary callback deps di `ProductsTable.tsx:213`, `InteractionsSection.tsx:137`, `ConditionRulesSection.tsx:151`, dkk.), `2` warning `react(only-export-components)` (CVA `Button`/`Badge`), dan `1` warning `no-unused-vars` (`extractCssRuleBody` di file tes). | Rapikan `useCallback`/`useMemo` pada 5 komponen tabel admin dan hapus helper tak terpakai di tes agar lint kembali bersih. |

---

### P3 — Polish Minor & Catatan Informasional

1. **Heading `<h1>` tersembunyi di mobile pada subhalaman konsumen:** Di `390×844`, `h1VisCount: 0` pada `/dashboard`, `/face-scan`, `/ingredient-scan`, `/scan-history`, `/missions`, `/profile`, `/profile/skin`, `/profile/billing`, `/privacy-center`, `/paket` (login), dan `/faq` (login) karena `PageHeader` menggunakan `hidden lg:block` sementara topbar menampilkan `<span>`. *(Rute publik anonim `/`, `/paket`, `/faq`, `/terms`, `/privacy`, `/refund-policy`, `/medical-disclaimer`, `/contact`, `/login`, `/register`, `/forgot-password` seluruhnya memiliki `h1VisCount: 1`.)*
2. **Truncate label tab mobile `/profile/billing` (`390×844`):** `con-billing-paket-mob.png` menampilkan **`"Paket & Ta..."`** dan **`"Riwayat Ta..."`**. Pertimbangkan label ringkas mobile (`Paket`, `Tagihan`, `Credits`).
3. **`AuthLayout.tsx:17-22,73-78` decorative `<img>` tanpa atribut HTML `width`/`height`:** `skincare-routine-warmth.webp` memakai `absolute inset-0 h-full w-full object-cover` (praktis nol CLS karena mengisi container parent).
4. **`LandingHeroSection` mobile (`pub-home-mob.png`):** Titik pemisah setelah `"Gratis AI Credits Awal •"` tertinggal di ujung baris 1 saat `flex-wrap` berpindah ke `"Kendali Privasi UU PDP"`.
5. **`ChatComposer` mobile (`con-chat-idle-mob.png`):** Placeholder membungkus menjadi 2 baris (`"Tanyakan skincare atau lampirkan\nfoto kemasan..."`).
6. **`AdminDashboardPage` (`adm-home-desk.png`):** Area kosong vertikal di bawah 5 pill `Status Layanan` saat sejajar 7 baris `Akses Cepat`.
7. **`AdminUsersModal` (`adm-users-modal.png`):** `+5000` belum memakai pemisah ribuan (`+5.000` konsisten dengan `4.996`), serta tipe mutasi masih menampilkan enum mentah (`ai_usage`, `admin_adjustment`). *(Pre-existing.)*
8. **Tab `Biaya AI` (`adm-tx-biaya-desk.png`):** Format `Rp - 253` memberi spasi sesudah tanda minus (bandingkan `$-0.02`). *(Pre-existing formatter.)*
9. **Terminologi DB legacy (RFC 017 / informational):** `pub-paket-desk.png` menampilkan `"Chatbot Konsultasi Standar"` & `"Chatbot Skincare Expert"`, dan `con-missions-mob.png` menampilkan `"Konsultasi Chatbot H..."` (berasal dari seed DB, bukan string hardcode TSX).
10. **Polish kecil `MissionsPage` (`con-missions-mob.png`):** Badge `"Check-in Harian WIB"` menduplikasi judul `"Check-in Harian (WIB)"`, dan pill `"• ⚡ 2 Siap Klaim"` memiliki titik ekstra sebelum ikon petir.
11. **Modal `Tambah Entri Bahan Baru` (`adm-bahan-modal.png`):** Label tombol submit bertuliskan `"Simpan Parameter"` alih-alih `"Simpan Bahan"`. *(Pre-existing copy.)*
12. **Transisi properti layout `width`/`height` non-kritis:** `DashboardAnalyticsCard.tsx:115`, `ProviderRunwaySection.tsx:229`, `MissionTaskCard.tsx:49`, `BillingPlanCard.tsx:97`, `ProfileQuotaMeter.tsx:61` (sesuai temuan `role-tester`).
13. **Konsistensi ledger seed uji lokal (informational):** Di akun konsumen uji, `Total Saldo AI Credits: 93`, `Total Diperoleh: +3`, `Total Digunakan: -10` (saldo awal seed `100` tidak tercatat sebagai baris mutasi).

---

## 5. Telemetri Live Browser, Rute & Redirect

### Ringkasan Telemetri Global (Seluruh Sesi Audit)
- **Console Logs:** `200` entri diperiksa → **`0` errors, `0` warnings**.
- **Network Requests:** `500` entri diperiksa → **`0` HTTP `>= 400`**.
- **Tab Browser:** Seluruh tab ditutup setelah audit → `tabs: []`.
- **Panggilan Gemini AI Berbayar:** **`0`** (tidak ada tombol analisis yang diklik di `/face-scan` maupun `/ingredient-scan`).

### Cakupan Rute & Interaksi yang Diverifikasi

| Kategori | Rute / Uji | Viewport | Overflow | Catatan |
| :--- | :--- | :--- | :---: | :--- |
| **Publik** | `/`, `/paket` (anon & login), `/faq` (anon & login), `/terms`, `/privacy`, `/refund-policy`, `/medical-disclaimer`, `/contact` | `390×844`, `1280×800` | `false` | `0` link `/download` atau `/about`; TOC legal desktop sticky & mobile FAB `Daftar Isi`; `badLinks: []`, `brokenImgs: []` |
| **Auth** | `/login`, `/register`, `/forgot-password` (setelah sign-out) | `390×844`, `1280×800` | `false` | Split layout `50/50` rapi (`cardCenterDiff: 320px`), Turnstile bersih tanpa `turnstile.css` |
| **Konsumen** | `/chatbot` idle, `ScanQuickPickerSheet`, composer focus auto-hide, collapse/expand sidebar (`264px` ↔ `0px`), 2-step `Escape` LIFO | `390×844`, `1440×900` | `false` | `110px` gap di bawah chip #4; `heroW === composerW === 768px` (`max-w-3xl`); nav bawah tersembunyi saat focus textarea; **P1 stacked buttons** |
| **Konsumen** | `/dashboard`, `/face-scan`, `/ingredient-scan`, `/scan-history`, `/missions`, `/profile`, `/profile/skin`, `/profile/billing?tab=paket\|tagihan\|credits`, `/privacy-center` | `390×844`, `1280×800`, `1440×900` | `false` | Copy UU PDP konsisten non-kontradiktif; tab billing terpadu hidup; **P1 stacked badges** |
| **Redirects** | `/download` → `/`, `/about` → `/`, `/notifications` → `/profile`, `/transactions` → `/profile/billing?tab=tagihan`, `/coin-history` → `/profile/billing?tab=credits` | `390×844` | — | **`5/5` LULUS** |
| **Admin** | `/admin`, `/admin/users` (+ modal `Ringkasan Bantuan CS` Esc), `/admin/transactions?tab=tagihan\|paket\|biaya-ai`, `/admin/products?tab=produk\|bahan` (+ modal `Tambah Entri Bahan Baru` Esc), `/admin/settings?tab=model\|prompt\|pesan-cs`, mobile `Sheet` drawer Esc | `390×844`, `1280×800` | `false` | Isolasi CS tanpa foto wajah (RFC 015), `0 "unconfigured"`, `0` raw backticks, `KUNCI API` uppercase, `0` `+56px` mobile; **P1 `Segarkan` `/admin`**, **P2-1 clipped tabel `1280px`** |

---

## 6. Rekomendasi Tindak Lanjut (Untuk `role-frontend`)

1. **[Wajib Sebelum Merge — P1]:** Hapus pembungkus `<span>` di sekitar `{children}` pada [`src/components/ui/Button.tsx:140`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/Button.tsx#L140) dan [`src/components/ui/Badge.tsx:71`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/Badge.tsx#L71), lalu verifikasi ulang visual `/chatbot` (`Chat Baru`, `Mulai Skin Assessment`, `Cek Foto Kemasan`), `/admin` (`Segarkan`), `/dashboard` (`0 Wajah`, `0 Komposisi`), dan `/face-scan` + `/ingredient-scan` (`Biaya 5/3 Credits AI`).
2. **[Disarankan — P2]:**
   - Rapikan lebar kolom / *sticky action column* tabel `/admin/users` & `/admin/products` (`produk` & `bahan`) pada `1280×800` + lebar select `"Semua Rating Keamanan"`.
   - Samakan font `<h1>` konsol admin (`AdminDashboardPage` vs `PageHeader`).
   - Ganti `transition-[max-height]` di `BottomSheet.tsx:116` ke animasi berbasis `transform`.
   - Bersihkan `22` warning `exhaustive-deps` + `1` `no-unused-vars` agar `npm run lint` kembali minim warning.

---

## 7. Referensi Standar (Open Attribution)

- Evaluasi tata letak, fokus keyboard, dan aksesibilitas mengacu pada **Vercel Web Interface Guidelines** dan **WAI-ARIA Authoring Practices Guide (Dialog/Menu/Tabs)**.
- Evaluasi properti animasi (*compositor-only*) mengacu pada prinsip performa rendering web modern (menghindari animasi layout `height`/`max-height`).

---

## 8. Re-Audit Batch 2.1 (Verifikasi Live Pasca Perbaikan)

- **Tanggal Re-Audit:** 2026-12-21
- **Putusan Akhir Re-Audit:** **`APPROVED WITH MINOR NOTES`** (`0 P0`, `0 P1`, `2 P2` kosmetik ringan non-blocking)
- **Batas Wewenang:** Strict Audit-Only (`0` perubahan kode/tes/config; `0` `git commit`/`push`; `0` panggilan Gemini berbayar; seluruh tab browser ditutup: `tabs: []`).

### 8.1 Status Gates & Telemetri Re-Audit
- `npm test`: **`21 passed (21)`**, **`199 passed (199)`** (`8.67s`).
- `npm run lint`: **`0 errors`**, **`24 warnings`** (**`0 warnings` di `tests/`**; `extractCssRuleBody` terhapus; tersisa `22` `exhaustive-deps` admin + `2` CVA `only-export-components`).
- Console browser: **`0` errors, `0` warnings** (`40` entri). Network: **`0` HTTP `>= 400`** (`500` entri).
- `git diff --stat -- src/` (Batch 2.1): `11 files changed, 54 insertions(+), 46 deletions(-)`.
- `BottomSheet.tsx:116`: diganti ke `transition-transform duration-200` (menghindari `transition-[max-height]`).
- Browser tabs: `tabs: []`.

### 8.2 Verifikasi Empiris P1 — Alignment Horizontal `Button.tsx` & `Badge.tsx` (`LULUS 100%`)

Pengukuran *bounding box* langsung (`svg` center Y vs `Range` teks center Y, `horizontal = icon.left < text.left && |ΔmidY| <= 4px`):

| Permukaan / Viewport | Elemen | `elH` | `iconMidY` | `textMidY` | `ΔmidY` | `horizontal` | Status |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `/chatbot` `390×844` | `Mulai Skin Assessment` | `34px` | `312` | `312` | **`0px`** | `true` | **LULUS** |
| `/chatbot` `390×844` | `Cek Foto Kemasan` | `34px` | `354` | `354` | **`0px`** | `true` | **LULUS** |
| `/chatbot` `1280×800` | `Chat Baru` (sidebar global) | `40px` | `76` | `76` | **`0px`** | `true` | **LULUS** |
| `/chatbot` `1280×800` | `Mulai Skin Assessment` | `34px` | `343` | `343` | **`0px`** | `true` | **LULUS** |
| `/chatbot` `1280×800` | `Cek Foto Kemasan` | `34px` | `343` | `343` | **`0px`** | `true` | **LULUS** |
| `/dashboard` `1280×800` | `0 Wajah` | `26px` | `778` | `777` | **`1px`** | `true` | **LULUS** |
| `/dashboard` `1280×800` | `0 Komposisi` | `26px` | `778` | `777` | **`1px`** | `true` | **LULUS** |
| `/face-scan` `390×844` | `Biaya 5 Credits AI` | `23px` | `533` | `532` | **`1px`** | `true` | **LULUS** |
| `/ingredient-scan` `390×844` | `Biaya 3 Credits AI` | `23px` | `533` | `532` | **`1px`** | `true` | **LULUS** |
| `/admin` `1280×800` | `Segarkan` | `34px` | `60` | `60` | **`0px`** | `true` | **LULUS** |
| `/admin/users`, `/transactions`, `/products`, `/settings` `1280×800` | `Segarkan` | `34px` | — | — | **`0–1px`** | `true` | **LULUS** |

### 8.3 Verifikasi P2 & P3 Quick Polish

| Item | Status | Bukti Terukur |
| :--- | :---: | :--- |
| **`/admin/users` tabel `1280×800`** | **LULUS** | `wrapSw: 958 === wrapCw: 958` (`noHScroll: true`); `lastTh: "Aksi"` `fitsWrap: true`; seluruh tombol (`Detail`, `Credits`, `Role`) `fitsWrap: true, fitsVp: true` |
| **`/admin/transactions?tab=tagihan` tabel `1280×800`** | **LULUS** | `wrapSw: 958 === wrapCw: 958` (`noHScroll: true`), `lastThFits: true` |
| **`/admin/products?tab=produk` tabel `1280×800`** | **LULUS** | `wrapSw: 914 === wrapCw: 914` (`noHScroll: true`), tombol (`Off`, `Edit`) `fitsWrap: true, fitsVp: true` |
| **`/admin/settings?tab=model` tabel `1280×800`** | **LULUS** | `wrapSw: 914 === wrapCw: 914` (`noHScroll: true`), `lastThFits: true` |
| **Filter select `"Semua Rating"`** | **LULUS** | `selectedText: "Semua Rating"`, `w: 176`, `sw: 174 === cw: 174` (tidak terpotong) |
| **`/profile/billing` tab mobile `390×844`** | **LULUS** | `Paket` (`sw:113/cw:113`), `Tagihan` (`sw:113/cw:113`), `Credits` (`sw:113/cw:113`) — `truncated: false` |
| **`/login` `<img>` dimensi eksplisit** | **LULUS** | `width="800" height="1000"` & `width="800" height="360"` di `1280×800` dan `390×844` |
| **`/` hero trust strip mobile `390×844`** | **LULUS** | Kedua separator `•` tersembunyi (`disp: "none", vis: false`); `re-home-mob.png` bersih tanpa titik gantung |
| **P2 sisa — Font `<h1>` `/admin/*` belum seragam `Inter`** | **OPEN (Minor)** | `/admin` = `Inter, system-ui, sans-serif`, namun `/admin/users`, `/admin/transactions`, `/admin/products`, `/admin/settings` masih **`Nunito, "Plus Jakarta Sans", system-ui, sans-serif`**. Akar masalah: [`src/components/ui/PageHeader.tsx:67`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/PageHeader.tsx#L67) memakai class `.font-display` yang oleh Tailwind v4 `@theme inline` dikompilasi statis ke `'Nunito'` (bukan `var(--font-display)`), sehingga override `[--font-display:var(--font-admin)]` di [`AdminLayout.tsx:115`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/AdminLayout.tsx#L115) tidak berefek. |
| **P2 sisa — `/admin/products?tab=bahan` tabel `1280×800`** | **OPEN (Minor)** | `wrapSw: 1016` vs `wrapCw: 948` (`noHScroll: false`, selisih **`68px`**); kolom `"Aksi"` `lastThRight: 1305` vs `wrapRight: 1238`; tombol `Edit` (`right: 1253`) & tombol icon hapus `Hapus bahan Glycerin` (`right: 1293`) masih membutuhkan scroll horizontal tipis di dalam wrapper (viewport halaman tetap `overflow: false`). |

> **Catatan Penutupan:** Kedua sisa P2 bersifat kosmetik ringan (non-blocking) dan tidak menghalangi kelulusan rilis **Tahap 2 Full Tailwind CSS v4 + Single `@/components/ui`**. Jika ingin menutup tuntas 100% dalam 1 commit kecil: (1) pakai `font-[inherit]` / prop heading font di `PageHeader.tsx:67` (atau ubah `@theme inline` khusus `--font-display` menjadi `@theme` dinamis), dan (2) ringkas padding/lebar kolom `IngredientsSection.tsx` sebesar `≥68px` pada `1280px`.
