# Blueprint Arsitektur UI/UX Terpadu Skincluv

- **Peran Penyusun:** `role-uiux` (Read-Only / Arsitektur UX)
- **Tanggal:** 2026-12-20
- **Handoff Asal:** [`2026-12-20-asisten-to-uiux-unified-shell-component-motion-blueprint.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/2026-12-20-asisten-to-uiux-unified-shell-component-motion-blueprint.md)
- **Status:** Draft Blueprint — menunggu persetujuan user sebelum `role-frontend` mengeksekusi Fase A → B → C
- **Atribusi Sumber Standar:** Diselaraskan dengan **Vercel Web Interface Guidelines** (v1.0.0, Vercel Labs), **W3C WCAG 2.1**, **10 Heuristik Usabilitas Nielsen** (NN/g), **Material Design 3**, **Apple HIG**, `pbakaus/impeccable` (*Critique / Distill / Quieter*, Apache-2.0), `jakubkrehel/skills` (*Interface Craft*, MIT), serta referensi internal [`.agents/references/anti-ai-slop-ui.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/.agents/references/anti-ai-slop-ui.md), [`.agents/references/motion-guidelines.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/.agents/references/motion-guidelines.md), dan [`.agents/skills/skincluv-frontend/SKILL.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/.agents/skills/skincluv-frontend/SKILL.md).

---

## Ringkasan Eksekutif & Bukti Baseline Kode

Audit statis *read-only* terhadap repositori menemukan akar masalah rasa "nanggung" dan kaku:

| Masalah Terukur | Bukti Faktual (`file:baris` / grep) | Dampak UX & Maintenance |
| :--- | :--- | :--- |
| **Dual Consumer Shell** | `src/routes/ConsumerSubRouter.tsx:74-102`: `/chatbot` & `/chatbot/:sessionId` berada di `<Outlet />` terpisah (`ChatWorkspaceLayout`), sementara 15+ rute lain memakai `AppLayout`. | Layout, lebar sidebar, tinggi topbar, lokasi menu akun, dan navigasi mobile berubah total saat berpindah menu. |
| **Dashboard Berisik & Fitur Beku** | `DashboardBanners.tsx:82-98` (banner APK beku per laporan `2026-12-15-research-business-technical-pivot-analysis.md:224`), `DashboardMobileHero.tsx:150-262` (bubble cuaca palsu + 8-ikon grid super-app), `dashboardHelpers.ts:44-76` (`weather.temp`/`uvIndex` string statis). | Hierarki kabur; melanggar uji 2 detik dan *One Primary Rule*; memunculkan sinyal produk yang sudah dibekukan. |
| **Admin Over-Engineered (18 Halaman)** | `adminNavConfig.ts:39-61` (5 menu inti + 12 menu lanjutan + 1 rute dataset di `AdminSubRouter.tsx:74` = **18 halaman**); `AdminDashboardPage.tsx` memakai istilah teknis dan hanya mengimpor `Alert` (`16×`) & `LoadingScreen` (`1×`) dari `@/components/ui`. | Operator kebingungan mencari tugas harian; konsistensi visual terputus antara app user (`cluv-title-section`) dan admin lama (`admin-page-title`). |
| **Fragmentasi Komponen UI** | `394` tag `<button>` mentah di `src/components` + `src/pages`; `915` referensi `overlay`/`backdrop`/`modal`/`sheet` di `.tsx`; `src/components/ui/index.ts` belum mengekspor `Modal`, `ConfirmDialog`, `PageHeader`, `Tabs`, `Field`/`Input`/`Select`/`Textarea`, `DataTable`, `DropdownMenu`. `Card.tsx:28` masih memakai kelas legacy `skincluv-card`. | Duplikasi perilaku fokus/Escape/backdrop; rawan bug aksesibilitas (`<div role="button">` di `CoinConfirmModal.tsx:80-124` & `NotificationsPage.tsx:116-128`). |
| **BottomSheet & Navigasi Back HP Cacat** | `BottomSheet.tsx:4` menyatakan *no footer, no close X button*; `history.pushState`/`popstate` = **`0` hasil** di seluruh `src/`; `.cluv-sheet-body` (`modals.css:250-256`) belum memiliki `overscroll-behavior: contain`. | Tombol Back Android langsung keluar halaman/app alih-alih menutup sheet; tidak ada tombol `×` `≥ 44×44px` atau footer CTA sticky. |
| **Motion Lambat & Tanpa Exit** | `animations.css:73` (`.cluv-animate-fade` **650ms**), `animations.css:101` (`.cluv-reveal` **1.050ms** + stagger hingga **780ms**), **`53` deklarasi `transition: all`** di 13 file `src/styles/cluv/`, tidak ada exit animation (`BottomSheet`, `Toast`, `Modal` langsung `return null`), dan `prefers-reduced-motion` belum mencakup `*, ::before, ::after`. | Terasa lamban saat masuk, terputus kasar saat keluar, dan memicu risiko repaint/reflow. |
| **Styling Fallback `#hex` di Admin** | `src/pages/app/` = `0` hex, `src/pages/admin/` = `0` hex, `src/components/ui|layout|chat|dashboard/` = `0` hex/rgba, **namun `src/components/admin/` = `40` hex fallback** (mayoritas di `admin-responsive.css`). | Tidak selaras dengan standar token murni `var(--cluv-*)`. |

> **Pagar Keras:** Blueprint ini **tidak menyentuh** keputusan komersial Fase P2 yang sedang di-hold (cap 15 Credits Misi Glow, harga Rp 15k/29k/49k, auto-delete foto 24 jam, dan sponsor card). Seluruh kontrak RPC (`useDashboardData.ts`), tabel database, dan Invarian 1–23 di `AGENTS.md` tetap utuh.

---

## Pilar 1 — Satu Unified Consumer Shell

### 1.1 Struktur Arsitektur Tunggal (Menggantikan `AppLayout` + `ChatWorkspaceLayout`)

Seluruh **17 rute konsumen terautentikasi** (+ 2 rute berparameter & 4 alias redirect di `ConsumerSubRouter.tsx`) wajib dirender di dalam **satu layout induk**: `ConsumerShell` (`src/components/layout/ConsumerShell.tsx`).

- **Daftar lengkap rute yang masuk ke `<ConsumerShell />`:**
  - Inti: `/chatbot`, `/chatbot/:sessionId`, `/dashboard`, `/face-scan`, `/ingredient-scan`, `/scan-history`, `/missions`
  - Paket & Transaksi: `/paket`, `/checkout`, `/checkout/:reference`, `/payment-success`, `/transactions`, `/coin-history`
  - Akun & Bantuan: `/profile`, `/profile/skin`, `/profile/billing`, `/privacy-center`, `/notifications`, `/faq`
  - Redirect tetap: `/beranda-2` → `/dashboard`, `/app` → `/chatbot`, `/pricing` → `/paket`, `/wallet` → `/paket`
- **Tipe kanvas di dalam `<main className="cluv-shell-viewport">` (konsisten dengan `layout.css`):**
  - `.cluv-canvas-bleed`: `/chatbot`, `/chatbot/:sessionId`, serta Camera HUD aktif di `/face-scan` & `/ingredient-scan`.
  - `.cluv-canvas-grid` (`max-width: 1240px; padding: 32px 40px 80px; margin-left: 0; margin-right: auto`): `/dashboard`, `/face-scan` (upload/result), `/ingredient-scan` (upload/result), `/scan-history`, `/missions`, `/paket`, `/profile`, `/faq`.
  - `.cluv-canvas-focused` (`max-width: 760px; padding: 32px 40px 80px; margin-left: 0; margin-right: auto`): `/profile/skin`, `/profile/billing`, `/privacy-center`, `/notifications`, `/transactions`, `/coin-history`, `/checkout`, `/payment-success`.

### 1.2 Tata Letak Desktop (`≥ 1025px`) & Mobile (`≤ 1024px`)

```text
DESKTOP (>= 1025px)
+------------------------+------------------------------------------------+
| Sidebar (264px, fixed) | Topbar tunggal (56px, sticky, blur lembut)     |
| [brand]    [collapse]  | [expand/new jika collapse] Judul Rute  | [aksi |
| [ + Chat Baru ]        |   kontekstual] [ ⚡ 1.395 ]                     |
|                        +------------------------------------------------+
| Navigasi Utama         | Main Viewport (<Outlet />)                     |
|  - Skinsistant AI      |  - /chatbot -> .cluv-canvas-bleed              |
|  - Ringkasan Kulit     |  - /dashboard, scanner, dll -> .cluv-canvas-   |
|  - Skin Assessment     |    grid (left-anchor 40px sejajar topbar)      |
|  - Analisis Komposisi  |  - form/ledger -> .cluv-canvas-focused (760px) |
|  - Riwayat Scan        |                                                |
|  - Paket Akses         |                                                |
|                        |                                                |
| Riwayat Percakapan     |                                                |
|  (scroll terisolasi,   |                                                |
|   overscroll: contain) |                                                |
|                        |                                                |
| [Avatar] Nama | PRO    |                                                |
|  Popover -> Profil,    |                                                |
|  Notifikasi(dot),      |                                                |
|  Riwayat Tagihan,      |                                                |
|  Pusat Privasi, FAQ,   |                                                |
|  Misi Glow, Admin*,    |                                                |
|  Keluar                |                                                |
+------------------------+------------------------------------------------+

MOBILE (<= 1024px) — TANPA Bottom Navigation Bar Global
+--------------------------------------------+
| Topbar tunggal (56px)                      |
| [≡]  Judul Rute (1 baris)  [⚡] [aksi/+]   |
+--------------------------------------------+
| Main Viewport (100% tinggi tersisa)        |
|  (tidak tertutup nav bawah 72px)           |
|  + Banner offline non-destruktif jika putus|
+--------------------------------------------+
  * [≡] membuka Off-Canvas Drawer yang identik
    dengan Sidebar Desktop (focus trap, inert,
    Esc, backdrop tap, Back button HP).
```

> `*` Link **Admin Control Center** hanya tampil jika `hasStaffRole(isAdmin, userRoles)` bernilai `true`.

- **Reorganisasi Sidebar Tunggal:** Menyatukan `navMainItems`, `navOtherItems`, `chatWorkspaceTools`, dan daftar sesi chat (`useChatSessionsSummary` ringan — cukup memuat judul + id sesi, tidak memuat pesan). Saat sidebar di-collapse di desktop, lebar grid berubah ke `0px` dengan transisi GPU pada `transform`/`opacity` sidebar (hindari animasi `width` berat — gunakan rail tersembunyi atau `translateX(-100%)` seperti pola `chat-shell.css:43-50`).
- **Catatan Kompatibilitas Transisi `CLUV`:** Aturan 3-kanvas (`40px` left-anchor desktop) dari `.agents/skills/skincluv-frontend/SKILL.md` §4.1 tetap dipertahankan **100%**; hanya dimensi sidebar diseragamkan `264px` (menggantikan `250px` vs `272px`) dan tinggi topbar diseragamkan `56px` (menggantikan `68px` vs `56px`).

### 1.3 Keputusan Tegas: Mobile Bottom Bar Global → **HAPUS**

| Opsi | Keputusan | Rasionalitas & Trade-Off |
| :--- | :--- | :--- |
| **A. Pertahankan Bottom Bar 5 tab global** | ❌ Ditolak | Memecah shell menjadi 2 mental model (`/chatbot` tanpa bar vs `/dashboard` dengan bar), memakan `~72–84px` ruang vertikal di HP pendek (mengganggu keyboard chat & form checkout), dan menduplikasi isi Drawer. |
| **B. Hapus Bottom Bar global; pakai Drawer + aksi kontekstual dalam layar** | ✅ **Dipilih** | 100% konsisten di seluruh 17 rute seperti ChatGPT/Claude mobile; area baca & composer lega. *Trade-off:* perpindahan antar fitur butuh 2 tap (`≡` → item) alih-alih 1 tap. **Mitigasi:** tampilkan shortcut cepat di hero kosong `/chatbot` (unggah foto produk/wajah langsung dari composer slot) dan CTA terarah di `/dashboard`. |
| **C. Sticky Contextual Footer Bar (bukan nav bar)** | ✅ Diizinkan terbatas | Hanya untuk **1 CTA primer** dalam alur transaksional (mis. *"Lanjut Bayar"* di `/checkout`, *"Simpan Perubahan"* di `/profile/skin`, *"Analisis Sekarang"* di upload stage), dengan `padding-bottom: env(safe-area-inset-bottom)`. |

*(Catatan konsistensi repo: keputusan ini mengubah §4.4 lama di `.agents/skills/skincluv-frontend/SKILL.md` mengenai bottom bar 5-tab; perlu dicatat sebagai keputusan baru di `docs/decisions.md` dan `CHANGELOG.md` setelah user menyetujui blueprint ini.)*

### 1.4 Aturan Header Tunggal (Single Header Rule)

1. **Tinggi tetap `56px`** di desktop maupun mobile, 1 baris, `border-bottom: 1px solid var(--cluv-current-border)`, `padding: 0 40px` desktop (`0 16px` mobile) untuk rute non-bleed.
2. **Satu judul, satu tempat:** Topbar menampilkan konteks rute aktif (`<span className="cluv-topbar-title">`, bukan `<h1>` kecuali di `/chatbot` yang tidak memiliki `PageHeader`). Di halaman dengan `<PageHeader />` desktop (`/dashboard`, `/face-scan`, dll.), topbar cukup menampilkan *breadcrumb/context* tipis atau nama sesi; di mobile, judul utama ada di topbar sehingga `<PageHeader />` menyembunyikan duplikasi `<h1>` di `<= 1024px`.
3. **Slot kanan bersih (maksimal 3 kontrol di desktop, 2–3 di mobile):**
   - Slot kontekstual (opsional, disuntik via React Context / `useShellTopbarSlot` tanpa prop drilling): mis. di `/chatbot` = tombol `Memori (N)` & `Reset Sesi` (saat ada pesan); di `/face-scan` & `/ingredient-scan` = ikon `Riwayat`; di `/dashboard` = kosong (live-first, **tanpa tombol Refresh permanen**).
   - Kapsul saldo AI Credits tunggal (`.cluv-credit-capsule` / `<Link to="/paket">`), memakai `tabular-nums`.
   - Di mobile: tombol `+ Chat Baru` (khusus `/chatbot`) atau tombol kontekstual ringan; **lonceng Notifikasi & menu Avatar dipindah ke Footer Sidebar/Drawer** dengan *dot indicator* unread di tombol `≡` mobile dan tombol akun sidebar desktop — menghilangkan kepadatan 4–5 ikon di topbar HP.

### 1.5 Standar BottomSheet 3-Zona + Tombol Back HP + PWA & Offline

1. **BottomSheet 3-Zona Wajib** (upgrade `src/components/ui/BottomSheet.tsx`, menggantikan catatan v2 lama *"No footer, no close X button"*):
   - **Zona 1 — Header Tetap (`flex-shrink: 0`):** Handle drag (mobile saja), `title` + `subtitle` opsional, dan **1 tombol tutup `×` (`min-width: 44px; min-height: 44px`, `aria-label="Tutup panel"`)** di kanan atas. **Larangan tombol "Tutup" duplikat di footer** (*Single Close Control*).
   - **Zona 2 — Body Scrollable (`flex: 1; overflow-y: auto`):** **Wajib `overscroll-behavior: contain;`** dan `-webkit-overflow-scrolling: touch;` agar gulir isi sheet tidak menyeret halaman di belakangnya atau memicu *pull-to-refresh*.
   - **Zona 3 — Footer CTA Sticky (opsional prop `footer`, `flex-shrink: 0`):** Sticky di bawah dengan `padding: 12px 20px calc(12px + env(safe-area-inset-bottom, 0px))` dan `border-top: 1px solid var(--cluv-border)`.
2. **Integrasi Tombol Back HP (`src/hooks/useOverlayBackClose.ts`):**
   - Stack modul-level `overlayStack: string[]` mencatat urutan lapisan aktif (`drawer` → `modal` → `sheet`).
   - Saat overlay dibuka (`isOpen` berubah `false → true`): panggil `window.history.pushState({ cluvOverlayId: id }, '', window.location.href)` (menggunakan URL saat ini agar aman dengan React Router).
   - Listener `popstate`: hanya menutup overlay **paling atas** (`overlayStack.at(-1) === id`), mencegah modal di bawah ikut tertutup saat sheet atas ditutup.
   - Saat overlay ditutup via tombol `×`, backdrop, drag-down, atau `Esc`: tandai closing internal lalu jalankan `window.history.back()` **sekali** bila entry teratas `history.state` cocok dengan `id` tersebut — mencegah tumpukan history kotor tanpa double-pop!
   - Jika user berpindah rute via `<Link>` dari dalam drawer/sheet: bersihkan state overlay tanpa memanggil `history.back()` agar navigasi tujuan tidak dibatalkan! (Lihat Truth Table di Seksi 5.)
3. **Kesiapan PWA & Mode Offline Non-Destruktif:**
   - Pastikan `<title>`, `<meta name="theme-color">`, `apple-mobile-web-app-title`, dan `<link rel="manifest">` dirender di `index.html` / edge (`HTMLRewriter` bila multi-portal subdomain) sebelum hidrasi JS agar iOS Safari membacanya konsisten.
   - Pasang `OfflineStatusBanner` tipis di bawah topbar `<ConsumerShell />` saat `navigator.onLine === false`: menampilkan status non-blocking *"Koneksi terputus — menampilkan data terakhir yang tersimpan."* sambil **mempertahankan tampilan data terakhir** (tidak pernah mengganti seluruh layar dengan layar putih/error).

---

## Pilar 2 — Rasionalisasi Halaman Konsumen (Fokus `/dashboard`)

### 2.1 Rombakan `/dashboard` → *Ringkasan Kulit* yang Tenang & Fokus

*Kritik Hierarki Visual (Uji ≤ 2 Detik & One Primary Rule):*
Saat ini `/dashboard` menjejali desktop & mobile dengan 2 kartu hero berbeda struktur, banner APK beku, bubble cuaca fiktif, 8 ikon super-app, 4 kartu bento sejajar, dan 3 sumber CTA bersaing (`Pindai Ulang`, `Mulai Analisis`, `Buka Chat`).

**Struktur Baru *Ringkasan Kulit* (Seragam Desktop & Mobile — CSS Grid Responsif, Tanpa Duplikasi Markup Hero Terpisah):**

1. **Header Ringkas (`<PageHeader />`)**
   - Judul: `Ringkasan Kulit` · Subjudul: sapaan singkat + tanggal WIB (`Selamat sore, Budi · Minggu, 20 Des 2026`).
   - **Banner aktif HANYA untuk:** error RPC (`Coba Lagi`) dan masa aktif paket `<= 3 hari` (tombol `Perpanjang`).
   - **Dihapus total:**
     - ❌ Banner promo APK (`DashboardBanners.tsx:82-98`) — dibekukan di laporan `2026-12-15`.
     - ❌ Bubble cuaca fiktif (`DashboardMobileHero.tsx:150-165` & `weather.temp`/`uvIndex` palsu di `dashboardHelpers.ts:44-76`).
     - ❌ Strip badge UV/temp statis di desktop (`DashboardDesktopHero.tsx:58-74`).
     - ❌ 8-ikon grid super-app mobile (`DashboardMobileHero.tsx:167-262`) & `ServiceMenuSheet` sebagai duplikat menu drawer.
2. **Hero Utama — 1 Kartu Fokus (*One Primary Rule*):**
   - Kiri: `<ScoreRing size="md" />` + label status kualitatif defensible (`Optimal / Baik / Perhatian / Waspada`, **Invarian 13**) + tipe kulit + catatan singkat 2 baris + timestamp scan terakhir + mikro-disclaimer wajib: *"Observasi visual kosmetik AI — bukan pengganti konsultasi dokter."* (**Invarian 19**).
   - Kanan (atau bawah di mobile): **1 CTA Solid Primary** → `Tanya Skinsistant AI` (`/chatbot`, otomatis bisa menyertakan konteks scan terakhir) + 1 tautan sekunder `outline`/`ghost` → `Pindai Ulang Wajah` (`/face-scan`).
   - *Empty state (belum pernah scan):* ajakan hangat dengan 1 CTA primary ke `/face-scan` dan 1 tautan sekunder ke `/chatbot`.
3. **Baris Analitik Seimbang (`.cluv-bento-grid.is-equal` — 2 Kartu):**
   - **Kartu Kiri — Tren 28 Hari & Perbandingan MCID** (menggabungkan `SkinTrendCard` + `SkinComparisonCard` menjadi **1 kartu utuh** dengan 2 tab ringan: `Grafik Tren` | `Komparasi`):
     - Wajib menyaring `is_repeat = false` (**Invarian 9**; menggunakan `face_trend` dari `useDashboardData.ts` 1:1 tanpa mengubah nama field RPC!).
     - Ambang tren minimal `>= 3` titik unik; komparasi minimal `>= 2` titik dengan pagar MCID `< 5` poin = *"Stabil (noise pencahayaan/sudut)"* dan `< 7` hari = *"Terlalu dini"* (**Invarian 14**).
   - **Kartu Kanan — Ringkasan Keamanan Komposisi:**
     - Menampilkan 3 metrik `tabular-nums`: `Produk Diuji`, `Sesuai Profil`, `Skor Keamanan Rata-rata` (`avg_safety_score`). Label kualitatif defensible (bukan *"Formula Aman"* mutlak, **Invarian 13**).
     - CTA ghost: `Pindai Komposisi Produk` (`/ingredient-scan`) & tautan `Lihat Riwayat` (`/scan-history`).
4. **Strip Sekunder Ringkas (1 Baris Inset — Tanpa Kartu Raksasa):**
   - **Tautan Misi Glow:** baris kompak `Misi Glow · {completed}/{total} selesai` menuju `/missions` (tidak menjadi kartu hero bersaing karena aturan cap 15 Credits masih **Hold Fase P2**).
   - **2 Prompt Cepat Skinsistant** sesuai fase waktu WIB (pagi/siang/sore/malam, jujur sebagai pengingat rutinitas — **bukan prakiraan cuaca/UV palsu!**).
   - *Total di viewport utama:* 1 Hero + 2 Kartu Bento + 1 Strip Sekunder (turun dari 6+ blok visual berat di mobile menjadi **ringkas dan terbaca < 2 detik**).

> **Kontrak RPC Anti-Schema Drift (`AGENTS.md` §5.2):** Seluruh field `data.skin_assessment`, `data.scan_counts.face_total`, `data.recent_scans[].type`, `data.missions.completed`, `data.product_summary.total_products_scanned`, dan `data.face_trend[].score` di `useDashboardData.ts` tetap **100% tidak berubah**. `CircadianCoachCard` & `DailyMissionsCard` dapat diringkas; `DashboardBanners` menghapus blok `showNativePromo` & `readDismissedAppBanner`.

### 2.2 Tabel Keputusan Tegas Seluruh Rute Konsumen

| Rute (`ConsumerSubRouter.tsx`) | Baris Saat Ini | Kanvas Target | Keputusan | Arahan Konkret |
| :--- | :---: | :--- | :--- | :--- |
| `/chatbot`, `/chatbot/:sessionId` | 279L | `.cluv-canvas-bleed` | **Poles** | Migrasikan dari `ChatWorkspaceLayout` ke `<ConsumerShell />`; ganti `ChatMemoryModal` custom dengan `<Modal>` + exit animation; pertahankan streaming & 5 kartu artefak. |
| `/dashboard` | 149L | `.cluv-canvas-grid` | **Rombak** | Desain ulang sesuai §2.1: hapus APK banner, bubble cuaca palsu, 8-ikon grid; satukan hero desktop+mobile; lebur Tren + Komparasi jadi 1 kartu bertab. |
| `/face-scan` | 139L | `.cluv-canvas-grid` (bleed saat kamera) | **Poles** | Gunakan `<PageHeader />`, migrasikan `CoinConfirmModal` → `<Modal>`, `BottomSheet` 3-zona + Back button HP; pastikan *Invarian 2* (0-credit validation). |
| `/ingredient-scan` | 140L | `.cluv-canvas-grid` (bleed saat kamera) | **Poles** | Sama seperti `/face-scan`: `<PageHeader />`, `<Modal>`, `BottomSheet` 3-zona + Back HP, dan konsisten istilah *Analisis Komposisi*. |
| `/scan-history` | 70L | `.cluv-canvas-grid` | **Poles** | Pakai `<PageHeader />` & `<Tabs>` animasi (Wajah / Komposisi); pastikan modal detail (`FaceScanDetailModal`, `IngredientScanDetailModal`) memakai `<Modal>` dengan 1 tombol `×` + Back HP. |
| `/missions` | 119L | `.cluv-canvas-grid` | **Hold Fase P2** | Hanya pindah ke `<ConsumerShell />` & rapikan `<PageHeader />`. **Dilarang** mengubah reward/cap 15 Credits atau mekanik klaim misi sampai keputusan Fase P2 disahkan. |
| `/paket` (terautentikasi) | 227L | `.cluv-canvas-grid` | **Hold Fase P2** *(visual: Poles)* | Pindah ke `<ConsumerShell />`, rapikan `<PageHeader />`, hilangkan middot `•` di baris status mobile. **Dilarang** mengubah harga Rp 15k/29k/49k atau struktur tier DB. |
| `/checkout`, `/checkout/:reference` | 280L | `.cluv-canvas-focused` | **Pertahankan** | Pindah ke `<ConsumerShell />`; pertahankan integritas `price_idr` aktual (Invarian 18); tambah `<PageHeader backTo="/paket" />`. |
| `/payment-success` | 253L | `.cluv-canvas-focused` | **Pertahankan** | Pindah ke `<ConsumerShell />`; rapikan `<Button>`/`<Card>` murni `@/components/ui`. |
| `/transactions` | 265L | `.cluv-canvas-focused` | **Poles** | Pindah ke `<ConsumerShell />`, `<PageHeader backTo="/profile" />`, dan `InvoiceDetailSheet` pakai `BottomSheet` 3-zona + Back HP. |
| `/coin-history` | 292L | `.cluv-canvas-focused` | **Poles** | Pindah ke `<ConsumerShell />`, `<PageHeader backTo="/profile" />`, dan `CoinDetailSheet` pakai `BottomSheet` 3-zona + Back HP. |
| `/profile` | 166L | `.cluv-canvas-grid` | **Poles** | Pindah ke `<ConsumerShell />`; `<PageHeader />`; `ProfileAccountEditSheet` pakai `BottomSheet` 3-zona + Back HP; tetap tanpa duplikasi admin logic. |
| `/profile/skin` | 295L | `.cluv-canvas-focused` | **Poles** | Pindah ke `<ConsumerShell />`; `<PageHeader backTo="/profile" />`; migrasikan form ke `<Field>`/`<Select>` + sticky save CTA bar mobile + unsaved changes guard. |
| `/profile/billing` | 49L | `.cluv-canvas-focused` | **Pertahankan** | Pindah ke `<ConsumerShell />`; `<PageHeader backTo="/profile" />`. |
| `/privacy-center` | 247L | `.cluv-canvas-focused` | **Poles** | Pindah ke `<ConsumerShell />`; `<PageHeader backTo="/profile" />`; migrasikan `PrivacyConfirmSheets` ke `<ConfirmDialog confirmTextMatch="..." />` (Invarian 4 & 20!). **Dilarang** mengaktifkan auto-delete foto 24j (Hold P2). |
| `/notifications` | 161L | `.cluv-canvas-focused` | **Poles** | Pindah ke `<ConsumerShell />`; perbaiki `<div role="button">` (`NotificationsPage.tsx:116`) menjadi `<button>` / `<Link>` semantik. |
| `/faq` (terautentikasi) | 171L | `.cluv-canvas-grid` | **Pertahankan** | Pindah ke `<ConsumerShell />`; `<PageHeader />`; filter sheet pakai `BottomSheet` 3-zona. |
| `/download` *(rute publik)* | — | Publik | **Hold / Bekukan Promosi** | Jangan hapus rute agar tidak 404 bagi tautan lama, tetapi **hentikan semua banner/CTA promosi APK** dari `/dashboard` dan `ServiceMenuSheet` sesuai pembekuan APK di laporan `2026-12-15`. |

---

## Pilar 3 — Pemangkasan Total Admin (18 Halaman → 5 Menu Inti Manusiawi)

### 3.1 Prinsip Desain Admin Baru

1. **100% Bahasa Sehari-hari:** Tidak ada lagi istilah *Unit Economics AI*, *Tren & Riset Pasar*, *Dataset Training ML*, *Buku Panduan Fitur*, *Formula & Cache*, *Audit Log Tata Kelola*, atau *Training Flywheel* di navigasi admin.
2. **Satu Design System dengan App User:** Admin memakai `<PageHeader />`, `<Tabs />`, `<DataTable />`, `<Modal />`, `<ConfirmDialog />`, `<Field />`/`<Input />`/`<Select />`, `<Button />`, `<Badge />`, `<Alert />`, `<EmptyState />`, `<Skeleton />`, dan `<Toast />` dari **`@/components/ui`** — tetap di bawah pembungkus `.cluv-surface-admin` (font `Inter`, radius lebih ringkas, densitas tabel rapi).
3. **Zero Destructive DB Changes:** **Tidak ada satu pun tabel DB, RPC, atau migrasi yang dihapus.** Pemangkasan murni dilakukan di lapisan **UI & Router**. Data historis (`ai_training_datasets`, `admin_audit_logs`, `skincluv_handbook`, `skincare_product_formulas`, `missions`) tetap aman dan dapat diakses via Supabase Studio/SQL bila diperlukan.
4. **Matriks RBAC & Isolasi Biometrik Terjaga:** Seluruh 5 role group di `AdminRoute.tsx` tetap dihormati di level **route maupun per-tab** (cek §3.2 & §5). **Invarian 16** tetap mutlak: `support_agent` hanya melihat DTO CS-safe tanpa foto wajah atau catatan klinis.

### 3.2 Arsitektur Informasi 5 Menu Inti Admin

| # | Menu Sidebar (Bahasa Manusiawi) | Rute Tunggal | Tab Internal (URL `?tab=`) | Role / RBAC | Tujuan Harian & Invarian Terlindungi |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **1** | **Ringkasan** | `/admin` | *(tanpa tab)* | Semua staf | KPI utama (`Pengguna`, `Omzet`, `Biaya AI`, `Pesan CS Baru`, pill ringkas `Status Layanan`) + tombol pintas harian. Memakai `useAdminDashboardSummary`. |
| **2** | **Pengguna** | `/admin/users` | *(1 halaman fokus)* | `users` (`super_admin`, `admin`, `business_lead`, `support_agent`) | Cari pengguna, cek saldo AI Credits & langganan, tambah/kurangi Credits, kelola peran staf, modal ringkasan CS-safe (**Invarian 16**). |
| **3** | **Transaksi & Paket** | `/admin/transactions` | `tagihan` · `paket` · `biaya-ai` | `business` (`super_admin`, `admin`, `business_lead`) | • **Tagihan:** faktur Tripay, sinkronisasi status, setujui manual, buat pass manual (**Invarian 18**).<br>• **Paket & Harga:** `subscription_tiers`, biaya `ai_features`, `quota_configs` (**Invarian 1, 2, 23** dikunci read-only!).<br>• **Biaya AI:** deposit kas vs konsumsi akrual `cost_usd` & WAC (**Invarian 17**). |
| **4** | **Katalog Produk** | `/admin/products` | `produk` (`config`) · `bahan` (`ai_hub`) | `config` atau `ai_hub` (guard per tab!) | • **Produk:** katalog rekomendasi & affiliate BPOM (`products`).<br>• **Kamus Bahan:** aturan deterministik `skincare_ingredients`, `ingredient_interactions`, `clinical_condition_rules` (**Invarian 6**; memastikan `clinical_reviewer` tetap memiliki ruang kerja!). |
| **5** | **Pengaturan AI & Pesan CS** | `/admin/settings` | `model` (`config`) · `prompt` (`config`) · `pesan-cs` (`users`) | `config` atau `users` (guard per tab!) | • **Model & API Key:** `model_configs` & Vault secret, `thinking_budget: 0` (**Invarian 2 & 3**).<br>• **Prompt AI:** `prompt_versions` + `ai_features` (**Invarian 6, 13, 19**).<br>• **Pesan CS:** kotak masuk `/contact` (`contact_messages`) untuk staf CS/bisnis. |

> **Catatan Akurasi Skema DB:** Tiket handoff menyebut `ai_prompts`, tetapi hasil pembacaan `src/components/admin/prompts/promptsService.ts` memastikan nama tabel aktual di database adalah **`prompt_versions`** (berelasi dengan `ai_features`). Seluruh layanan hook (`useAdminPricing`, `useAdminModels`, `useAdminPrompts`, `useAdminFinancials`, `useAdminContactInbox`, `useAdminKnowledgeBase`) tetap **dipakai ulang 100%**.

### 3.3 Tabel Eksplisit Seluruh 18 File di `src/pages/admin/*.tsx`

**Ringkasan Matematika:** `18 file halaman lama` → **4 halaman dirapikan** + **1 halaman kontainer tab baru (`AdminSettingsPage.tsx`)** = **5 menu inti**. Sebanyak **6 halaman dilebur jadi tab**, dan **8 halaman dipangkas dari UI & Router** (**14 rute mandiri dihilangkan** dari sidebar & router).

| # | File `src/pages/admin/` | Status | Tujuan di IA 5-Menu / Redirect | Tabel / RPC DB (Tetap Utuh) | Invarian / Catatan |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 1 | `AdminDashboardPage.tsx` (224L) | **Dipertahankan / Dirapikan** | `/admin` (*Ringkasan*) | `products`, `cs_list_customers`, `get_admin_financial_summary`, probe layanan | Hapus panel *"12 modul lanjutan disembunyikan"*; pakai `PageHeader` & `Badge` `@/components/ui`. |
| 2 | `AdminUsersPage.tsx` (190L) | **Dipertahankan / Dirapikan** | `/admin/users` (*Pengguna*) | `cs_list_customers`, `cs_get_customer_summary`, `admin_adjust_user_coins`, `admin_set_user_role` | **Invarian 16** (CS-safe DTO). Modal pakai `<Modal>` / `<ConfirmDialog>`. |
| 3 | `AdminTransactionsPage.tsx` (244L) | **Dipertahankan / Dirapikan** | `/admin/transactions?tab=tagihan` (*Transaksi & Paket*) | `tripay_invoices`, `admin_manual_settle_invoice`, `admin_manual_create_and_settle_pass` | **Invarian 18** (`price_idr` aktual). Menjadi host `<Tabs>` untuk 3 tab bisnis. |
| 4 | `AdminProductsPage.tsx` (193L) | **Dipertahankan / Dirapikan** | `/admin/products?tab=produk` (*Katalog Produk*) | `products` | Menjadi host `<Tabs>` (`Produk` & `Kamus Bahan`). Siap untuk kurasi affiliate BPOM. |
| 5 | `AdminPricingPage.tsx` (131L) | **Dilebur jadi Tab** | `/admin/transactions?tab=paket` *(redirect dari `/admin/pricing`)* | `subscription_tiers`, `ai_features`, `quota_configs` | **Invarian 1, 2, 18, 23** (`universal_ai` & `face_validation` tetap locked!). |
| 6 | `AdminFinancialsPage.tsx` (263L) | **Dilebur jadi Tab** | `/admin/transactions?tab=biaya-ai` *(redirect dari `/admin/financials`)* | `ai_providers`, `provider_deposits`, `get_admin_financial_summary` | **Invarian 17** (dual-track deposit kas vs akrual `cost_usd` & WAC). |
| 7 | `AdminKnowledgeBasePage.tsx` (250L) | **Dilebur jadi Tab** | `/admin/products?tab=bahan` *(redirect dari `/admin/knowledge/ingredients`)* | `skincare_ingredients`, `ingredient_interactions`, `clinical_condition_rules` | **Invarian 6** (ground truth deterministik) + mencegah lockout `clinical_reviewer`. |
| 8 | `AdminModelsPage.tsx` (116L) | **Dilebur jadi Tab** | `/admin/settings?tab=model` *(redirect dari `/admin/models`)* | `model_configs`, `ai_features` | **Invarian 2 & 3** (`thinking_budget: 0` utk `face_validation` & `ingredient_scan`). |
| 9 | `AdminPromptsPage.tsx` (110L) | **Dilebur jadi Tab** | `/admin/settings?tab=prompt` *(redirect dari `/admin/prompts`)* | `prompt_versions`, `ai_features` | Edit versi prompt Skinsistant & fitur AI; tabel aktual `prompt_versions`. |
| 10 | `AdminContactInboxPage.tsx` (210L) | **Dilebur jadi Tab** | `/admin/settings?tab=pesan-cs` *(redirect dari `/admin/inbox`)* | `contact_messages` | Melayani `support_agent`, `business_lead`, `super_admin` tanpa membuka tab `model`/`prompt`! |
| 11 | `AdminMissionsPage.tsx` (196L) | **Dipangkas dari UI & Router** | Redirect → `/admin` *(DB utuh)* | `missions` | Misi sedang **Hold Fase P2** (cap 15 Credits). Tidak butuh UI CRUD harian sebelum skema baru final. |
| 12 | `AdminHandbookPage.tsx` (247L) | **Dipangkas dari UI & Router** | Redirect → `/admin` *(DB utuh)* | `skincluv_handbook` | **Invarian 15** tetap berjalan di DB & Edge Function; cukup diubah via migrasi terkontrol saat rilis fitur. |
| 13 | `AdminProductFormulasPage.tsx` (194L) | **Dipangkas dari UI & Router** | Redirect → `/admin` *(DB utuh)* | `skincare_product_formulas` | Terlalu teknis (*Semantic Cache*) untuk operasi harian; cache dikelola otomatis oleh backend. |
| 14 | `AdminLogsPage.tsx` (109L) | **Dipangkas dari UI & Router** | Redirect → `/admin` *(DB utuh)* | `ai_features`, `admin_get_ai_request_logs` | Ringkasan biaya & jumlah panggilan sudah tampil di KPI `Ringkasan` + tab `Biaya AI`. Investigasi mendalam lewat SQL/Supabase Logs. |
| 15 | `AdminMarketIntelligencePage.tsx` (138L) | **Dipangkas dari UI & Router** | Redirect → `/admin` *(DB utuh)* | `get_market_intelligence_stats` | Di laporan `2026-12-15-inspektur-security-cleanroom-audit-p0-p1-db-css.md:111`, RPC pendukung korelasi/feedback belum ter-wire; hindari dashboard kosong/palsu. |
| 16 | `AdminAuditLogsPage.tsx` (110L) | **Dipangkas dari UI & Router** | Redirect → `/admin` *(DB utuh)* | `admin_audit_logs` | Pencatatan audit log di DB tetap aktif! Hanya layar viewer admin yang dipangkas demi kesederhanaan (lihat opsi terbuka §6). |
| 17 | `AdminSystemHealthPage.tsx` (82L) | **Dipangkas dari UI & Router** | Redirect → `/admin` *(ringkasan pill tetap di `/admin`)* | Probe Edge/Storage/AI (`systemHealthService.ts`) | Status hidup/mati layanan sudah diringkas di kartu *Status Layanan* pada `Ringkasan`. |
| 18 | `AdminTrainingDatasetsPage.tsx` (238L) | **Dipangkas dari UI & Router** | Redirect → `/admin` *(DB utuh)* | `ai_training_datasets`, `record_admin_audit_log` | Eksperimen fine-tuning ML belum relevan pada tahap beta/awal (dan sensitif UU PDP); cukup via prosedur Super Admin di SQL. |

*(File halaman baru Fase C: `src/pages/admin/AdminSettingsPage.tsx` — thin tab orchestrator `< 120L`, me-render panel dari `AdminModelsPage`, `AdminPromptsPage`, `AdminContactInboxPage` yang sudah diekstrak menjadi sub-komponen tab tanpa menghapus logika bisnisnya. Seluruh redirect lama juga menyertakan `replace` agar riwayat browser bersih.)*

*(Catatan Pembersihan File Lama: File `src/pages/admin/*` untuk item #11–#18 dapat dihapus setelah `AdminSubRouter.tsx` dipangkas — dicatat di `CHANGELOG.md` pada sub-bagian `Dihapus & Alasan` — sedangkan file `src/components/admin/*Service.ts` untuk `health` & `financials` yang masih dipakai `Ringkasan` dan tab `Biaya AI` wajib dipertahankan.)*

---

## Pilar 4 — Katalog Primitif `@/components/ui`, Motion, & Peta Fase Eksekusi

### 4.1 Audit Komponen `@/components/ui` Eksisting (14 File)

| File | Status Saat Ini | Tindakan Fase A |
| :--- | :--- | :--- |
| `index.ts` | Hanya mengekspor 9 modul | Lengkapi barrel export untuk seluruh atom baru + `CoinConfirmModal`, `LoadingScreen`, `PageLoader`, `ErrorBoundary`. |
| `Button.tsx` (167L) | Polimorfik (`button`/`Link`/`a`), belum punya `'danger-outline'` | Tambah varian `'danger-outline'`, pastikan press feedback `scale(0.97)` & `:focus-visible`. |
| `Alert.tsx` (74L) | Bersih, slot lengkap | Pertahankan; ganti `transition: all` di `alerts.css`. |
| `Badge.tsx` (75L) | Bersih, varian & alias lengkap | Pertahankan; dipakai merata di Admin menggantikan `<span className="cluv-badge ...">`. |
| `Card.tsx` (37L) | Masih memakai legacy `skincluv-card` & `@/styles/ui-components.css` | Migrasikan ke `.cluv-card` murni (`.is-tinted`, `.is-flat`, `.is-compact`, `.is-interactive`). |
| `BottomSheet.tsx` (182L) | Tanpa tombol `×`, tanpa sticky footer, tanpa `overscroll-behavior`, tanpa Back HP, tanpa exit animation | **Upgrade ke 3-Zona** + prop `footer` + tombol `×` `44×44px` + `useOverlayBackClose` + `usePresenceTransition` exit animation. |
| `Toast.tsx` (107L) | Langsung `return null` (tanpa exit) | Tambah `usePresenceTransition` untuk slide/fade exit `150ms`. |
| `CoinConfirmModal.tsx` (189L) | CSS legacy `scan-modals.css`, 2 `<div role="button">` | Refactor di atas `<Modal>` baru + ubah kartu opsi ke `<button type="button">` semantik. |
| `EmptyState.tsx`, `ScoreRing.tsx`, `SkeletonLoader.tsx`, `LoadingScreen.tsx`, `PageLoader.tsx`, `ErrorBoundary.tsx`, `FormattedMarkdown.tsx` | Sudah rapi (`25L–269L`) | Pertahankan; ekspor lewat `index.ts` bila umum digunakan. |

### 4.2 Spesifikasi API Prop Primitif Baru (`<= 300L` per file, `0` `any`, `0` `#hex`/`rgba()`)

Seluruh komponen baru wajib memakai token CSS `var(--cluv-*)`, tanpa inline style tata letak/warna, dan mendukung navigasi keyboard penuh:

1. **Helper Hooks Internal (`src/hooks/`):**
   - `useOverlayBackClose(isOpen: boolean, onClose: () => void, overlayId?: string): void` — mengelola stack overlay + `history.pushState`/`popstate` tanpa merusak navigasi React Router.
   - `usePresenceTransition(isOpen: boolean, exitMs = 150): { shouldRender: boolean; phase: 'entering' | 'entered' | 'exiting' }` — memungkinkan animasi keluar GPU murni tanpa dependensi JS berat (nol library tambahan!).
   - `useFocusTrap(containerRef: RefObject<HTMLElement | null>, active: boolean, initialFocusRef?: RefObject<HTMLElement | null>): void` — mengekstrak logika focus trap yang sudah teruji di `ChatWorkspaceSidebar.tsx:51-79`.

2. **`Modal` (`src/components/ui/Modal.tsx`)**
   ```ts
   export type ModalSize = 'sm' | 'md' | 'lg'
   export interface ModalProps {
     isOpen: boolean
     onClose: () => void
     title?: ReactNode
     subtitle?: string
     size?: ModalSize               // sm: 400px, md: 520px, lg: 720px
     closeOnBackdrop?: boolean      // default: true
     closeOnEsc?: boolean           // default: true
     disableDismiss?: boolean       // true saat mutasi async berlangsung
     footer?: ReactNode             // opsional; TANPA tombol "Tutup" duplikat
     ariaLabel?: string
     className?: string
     children: ReactNode
   }
   ```
   *Perilaku wajib:* Portal `document.body`, `role="dialog"`, `aria-modal="true"`, 1 tombol tutup `×` `≥ 44×44px`, lock scroll body, `overscroll-behavior: contain` di `.cluv-modal-body`, `useFocusTrap`, `useOverlayBackClose`, `usePresenceTransition` (enter `200ms`, exit `150ms`).

3. **`ConfirmDialog` (`src/components/ui/ConfirmDialog.tsx`)**
   ```ts
   export interface ConfirmDialogProps {
     isOpen: boolean
     onClose: () => void
     onConfirm: () => void | Promise<void>
     title: string
     description: ReactNode
     confirmLabel?: string          // default: 'Lanjutkan'
     cancelLabel?: string           // default: 'Batal'
     variant?: 'default' | 'warning' | 'danger'
     loading?: boolean
     confirmTextMatch?: string      // wajib ketik ulang (mis. email utk hapus akun UU PDP)
     confirmInputLabel?: string
     error?: string | null
   }
   ```
   *Menggantikan:* `ChatConfirmSheet` (opsi mobile tetap bisa sheet bila diinginkan), `DeleteDepositModal`, `DatasetDeleteModal`, dan konfirmasi hapus di `PrivacyConfirmSheets`.

4. **`PageHeader` (`src/components/ui/PageHeader.tsx`)**
   ```ts
   export interface PageHeaderProps {
     title: string
     subtitle?: string
     eyebrow?: ReactNode
     badge?: ReactNode
     backTo?: string
     backLabel?: string
     actions?: ReactNode            // maksimal 1 primary Button + opsional outline/ghost
     hideTitleOnMobile?: boolean    // default: true (mencegah duplikasi dengan Topbar 56px)
     className?: string
   }
   ```
   *Menghapus inkonsistensi:* `admin-page-title` vs `cluv-title-section` vs `cluv-title-page`. Judul heading selalu memakai `text-wrap: balance`.

5. **`Tabs` (`src/components/ui/Tabs.tsx`)**
   ```ts
   export interface TabItem<T extends string = string> {
     value: T
     label: string
     icon?: ReactNode
     badge?: ReactNode
     disabled?: boolean
     hidden?: boolean               // untuk tab RBAC-filtered
   }
   export interface TabsProps<T extends string = string> {
     items: readonly TabItem<T>[]
     value: T
     onChange: (next: T) => void
     ariaLabel: string
     variant?: 'segmented' | 'underline'
     responsive?: boolean
     className?: string
   }
   ```
   *Perilaku wajib:* `role="tablist"` / `role="tab"` / `aria-selected`, navigasi panah kiri/kanan + `Home`/`End`, **indikator aktif geser GPU murni** (`transform: translateX() scaleX()` diukur via `offsetLeft`/`offsetWidth` tanpa menganimasikan `width`/`left`!).

6. **`Field` / `Input` / `Select` / `Textarea` (`src/components/ui/Field.tsx`, `Input.tsx`, `Select.tsx`, `Textarea.tsx`)**
   ```ts
   export interface FieldProps {
     id: string
     label: ReactNode
     hint?: string
     error?: string | null
     required?: boolean
     className?: string
     children: ReactNode
   }
   export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
     leadingIcon?: ReactNode
     trailingIcon?: ReactNode
     invalid?: boolean
     valid?: boolean
     tabularNums?: boolean
   }
   export interface SelectOption<T extends string = string> {
     value: T
     label: string
     disabled?: boolean
   }
   export interface SelectProps<T extends string = string>
     extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'onChange' | 'value'> {
     value: T
     options: readonly SelectOption<T>[]
     onChange: (value: T) => void
     invalid?: boolean
   }
   export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
     invalid?: boolean
     valid?: boolean
   }
   ```
   *Perilaku wajib:* `<label htmlFor={id}>` terhubung penuh, `aria-invalid` + `aria-describedby` ke elemen error/hint, `:focus-visible` ring halus, dukungan `tabular-nums` untuk angka harga/kredit.

7. **`DataTable` (`src/components/ui/DataTable.tsx`)**
   ```ts
   export interface DataTableColumn<T> {
     key: string
     header: ReactNode
     align?: 'left' | 'center' | 'right'
     tabularNums?: boolean
     sortable?: boolean
     width?: string
     render: (row: T) => ReactNode
   }
   export interface DataTableProps<T> {
     columns: readonly DataTableColumn<T>[]
     rows: readonly T[]
     getRowKey: (row: T) => string
     caption: string
     loading?: boolean
     skeletonRows?: number
     emptyState?: ReactNode
     sortKey?: string
     sortDir?: 'asc' | 'desc'
     onSortChange?: (key: string) => void
     onRowClick?: (row: T) => void
     mobileCardRender?: (row: T) => ReactNode  // opsional kartu responsif HP
     footer?: ReactNode                        // slot pagination
     className?: string
   }
   ```
   *Catatan:* Seluruh tabel Admin (Pengguna, Tagihan, Produk, Bahan, Paket) memakai komponen generik bertipe `<T>` ini (nol `any`), `overflow-x: auto` dengan header sticky, serta `tabular-nums` otomatis untuk kolom angka/IDR/Credits.

8. **`DropdownMenu` (`src/components/ui/DropdownMenu.tsx`)**
   ```ts
   export interface DropdownMenuItem {
     key: string
     label: string
     icon?: ReactNode
     danger?: boolean
     disabled?: boolean
     href?: string
     to?: string
     onSelect?: () => void
     separatorBefore?: boolean
   }
   export interface DropdownMenuProps {
     trigger: ReactNode
     items: readonly DropdownMenuItem[]
     align?: 'start' | 'end'
     side?: 'top' | 'bottom'
     ariaLabel: string
     className?: string
   }
   ```
   *Perilaku wajib:* `role="menu"` / `role="menuitem"`, navigasi panah atas/bawah + `Esc` + click-outside, kembali fokus ke trigger saat tutup, enter/exit GPU `transform` + `opacity` (menggantikan popover manual akun di `ChatWorkspaceSidebar` & `AppTopbar`).

### 4.3 Spesifikasi Motion & Transisi (GPU-Only, Zero Dependensi Baru)

> Sesuai `.agents/references/motion-guidelines.md`, **Vanilla CSS + `usePresenceTransition`** mencakup 95% kebutuhan interaksi dengan 0 kB overhead library eksternal. Tidak perlu memasang `framer-motion`/`gsap`.

**Token Baru di `src/styles/cluv/tokens.css`:**

| Token CSS | Nilai Baku | Kegunaan |
| :--- | :--- | :--- |
| `--cluv-duration-instant` | `100ms` | Press/tap feedback, toggle switch, checkbox |
| `--cluv-duration-exit` | `150ms` | Animasi keluar Modal, BottomSheet, Toast, Dropdown |
| `--cluv-duration-fast` | `160ms` | Hover state, popover Dropdown, indikator Tab |
| `--cluv-duration-normal` | `220ms` | Masuk Modal, BottomSheet, Slide Drawer, `.cluv-animate-fade` |
| `--cluv-duration-page` | `260ms` | Transisi konten rute ringan (opacity + translateY 6px) |
| `--cluv-ease-out` | `cubic-bezier(0.16, 1, 0.3, 1)` | Elemen masuk (cepat awal, mendarat lembut) |
| `--cluv-ease-in` | `cubic-bezier(0.7, 0, 0.84, 0)` | Elemen keluar (akselerasi keluar layar) |
| `--cluv-ease-spring-soft` | `cubic-bezier(0.22, 1, 0.36, 1)` | Indikator tab geser & rebound ringan sheet |

**Matriks Pola Gerak (Hanya `transform` & `opacity`, **0** `width`/`height`/`top`/`left`/`margin`/`padding`, **0** `transition: all`):**

| Elemen | Enter | Exit | Interaksi / Catatan |
| :--- | :--- | :--- | :--- |
| **Modal + Backdrop** | Overlay `opacity 0→1` (`180ms`); box `scale(0.96) translateY(8px) → scale(1) translateY(0)` + `opacity` (`200ms`, `--cluv-ease-out`) | Box `→ scale(0.97) translateY(6px)` + `opacity 0` (`150ms`, `--cluv-ease-in`); overlay `opacity → 0` | Memakai `usePresenceTransition`; hindari `return null` langsung. |
| **BottomSheet 3-Zona** | Mobile: `translateY(100%) → 0` (`220ms`, `--cluv-ease-out`); Desktop: pop-in seperti Modal | Mobile: `translateY(0) → 100%` (`150ms`, `--cluv-ease-in`) | Saat dragging, `transition: none`. Snap kembali pakai `transform`, **hapus animasi `height`** dari `modals.css:133`. |
| **Off-Canvas Drawer (Mobile)** | `translateX(-100%) → 0` (`220ms`, `--cluv-ease-out`) + backdrop fade | `translateX(0) → -100%` (`160ms`, `--cluv-ease-in`) | Desktop sidebar collapse juga GPU `transform`/`opacity`. |
| **DropdownMenu** | `scale(0.96) translateY(-4px) → 1, 0` (`160ms`, `--cluv-ease-out`) | `opacity 1→0` + `scale(0.97)` (`120ms`, `--cluv-ease-in`) | `transform-origin` menyesuaikan `side`/`align`. |
| **Toast** | `translateY(12px) scale(0.98) → 0, 1` (`200ms`, `--cluv-ease-out`) | `translateY(8px) → opacity 0` (`150ms`, `--cluv-ease-in`) | Progress countdown pakai `transform: scaleX(1→0)` (`transform-origin: left`), bukan `width`! |
| **Tabs Active Indicator** | Geser via `transform: translateX(x) scaleX(w)` (`180ms`, `--cluv-ease-spring-soft`) | — | Tidak menganimasikan `left`/`width`. |
| **Button / Tile Press Feedback** | Hover: `translateY(-1px)` (`150ms`) | Active/Tap: `scale(0.97)` (`100ms`) | Ganti 53 `transition: all` di 13 file CSS menjadi properti eksplisit (`transform, opacity, background-color, border-color, color, box-shadow`). |
| **Page / Route Enter** | `.cluv-animate-fade`: `opacity 0→1` + `translateY(8px→0)` (`220ms`, bukan `650ms`!) | — | Tidak menahan navigasi. |
| **List Stagger** | `30ms–40ms` per item, **maksimal 6 item pertama** (`30ms..180ms`) | — | Item ke-7+ tampil instan agar feed panjang tidak berkedip. |
| **Scroll Reveal (`.cluv-reveal`)** | **Hanya di Landing Publik!** Dilarang dipakai di halaman App atau Admin. | — | Dipangkas dari `1050ms` menjadi `360ms–450ms` (opsional di fase publik terpisah). |
| **Skeleton Shimmer** | `translateX(-100% → 100%)` pseudo-element (GPU), bukan `background-position` bila memungkinkan | — | Kontras halus, `aria-busy="true"`. |
| **`prefers-reduced-motion: reduce`** | Tambah guard global di `animations.css` untuk `*, *::before, *::after` (`animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important;`) | — | Mencakup modal, sheet, toast, tab, drawer, dan seluruh animasi masa depan. |

### 4.4 Peta Fase Eksekusi (Vertical Slice, *Preview-First*, & Clean-Room QA)

Setiap fase wajib berhenti untuk **verifikasi independen (`role-tester` + `role-inspektur` di Orca Browser)** dan **commit/checkpoint** sebelum lanjut. Patuhi hard cap: **≤ 300 baris per file `.ts`/`.tsx`**, **0 `any`**, **0 `#hex`/`rgba()` pada kode baru**, dan cek setiap **≤ 3 file (~200 baris diff)**.

#### **Fase A — Primitif `@/components/ui` + Motion Engine (Preview-First)**
- **Cakupan Layer:** Tokens/CSS + Komponen UI atomik + Dev Preview Fixture.
- **Urutan Batch:**
  - *Batch A1 (Tokens & Motion):* `tokens.css` (tambah token durasi/easing), `animations.css` (keyframe exit, stagger 30–40ms, `.cluv-animate-fade` 220ms, global `prefers-reduced-motion`), dan bersihkan `transition: all` (prioritas: `buttons.css`, `modals.css`, `tabs.css`, `alerts.css`, `forms.css`).
  - *Batch A2 (Hooks Overlay & Motion):* `useOverlayBackClose.ts`, `usePresenceTransition.ts`, `useFocusTrap.ts`.
  - *Batch A3 (Dialog & Sheet):* upgrade `BottomSheet.tsx` (3-zona + `overscroll-behavior: contain` + Back HP + exit), upgrade `Toast.tsx` (exit + `scaleX`), buat `Modal.tsx` & `ConfirmDialog.tsx`.
  - *Batch A4 (Layout & Form Primitives):* `PageHeader.tsx`, `Tabs.tsx`, `Field.tsx`/`Input.tsx`/`Select.tsx`/`Textarea.tsx`, `DropdownMenu.tsx`, `DataTable.tsx`, update `Button.tsx` (`danger-outline` + press feedback), migrasi `Card.tsx` ke `.cluv-card`, lengkapi `index.ts`.
  - *Batch A5 (Preview-First Fixture):* perbarui `/design-system` (dev-only) dengan showcase interaktif *Sebelum vs Sesudah* semua primitif, state loading/error/empty, uji keyboard Tab/Esc, dan uji BottomSheet 3-zona.
- **Gerbang Lulus Fase A:** `tsc -b`, `oxlint`, unit test Vitest untuk `useOverlayBackClose` (stack/popstate/nested) & `usePresenceTransition` & `ConfirmDialog` & `Tabs` keyboard, `vite build` 0 error, serta audit visual `role-inspektur` di `/design-system` (desktop & mobile).

#### **Fase B — Unified Consumer Shell & Rombakan `/dashboard`**
- **Cakupan Layer:** Shell Navigasi Konsumen + Rasionalisasi `/dashboard` + migrasi dialog/sheet konsumen.
- **Urutan Batch:**
  - *Batch B1 (Unified Shell):* bangun `ConsumerShell.tsx`, `ConsumerSidebar.tsx`, `ConsumerTopbar.tsx`, `useShellTopbarSlot.tsx`, dan `OfflineStatusBanner.tsx` menggunakan `DropdownMenu`, `useOverlayBackClose`, `useFocusTrap`. Sambungkan ke **17 rute konsumen** di `ConsumerSubRouter.tsx` (hapus percabangan `ChatWorkspaceLayout` vs `AppLayout`!).
  - *Batch B2 (`/dashboard` Ringkasan Kulit):* rombak `DashboardPage.tsx` + `components/dashboard/*` (hapus APK banner, hapus bubble cuaca palsu & `weather.temp`/`uvIndex`, hapus 8-ikon grid mobile & `ServiceMenuSheet`, gabung Tren+Komparasi bertab, pertahankan 1:1 kontrak `useDashboardData.ts` + Invarian 9, 13, 14, 19).
  - *Batch B3 (Adopsi Primitif Halaman Konsumen):* migrasikan `CoinConfirmModal`, `ChatMemoryModal`, `ChatConfirmSheet`, `PrivacyConfirmSheets`, `FaceScanDetailModal`, `IngredientScanDetailModal`, `NotificationsPage` (`<div role="button">` → `<button>`), dan pasang `<PageHeader />` + `<Tabs />` di `/face-scan`, `/ingredient-scan`, `/scan-history`, `/profile/*`, `/transactions`, `/coin-history`, `/paket`, `/missions`, `/privacy-center`, `/faq`.
  - *Batch B4 (Cleanup Shell Lama):* hapus kode mati `AppLayout.tsx`, `AppTopbar.tsx`, `ServiceMenuSheet.tsx` & catat di `CHANGELOG.md` (*Dihapus & Alasan*).
- **Gerbang Lulus Fase B:** 0 shell jump dari `/chatbot` → `/dashboard` → `/face-scan` → `/profile`, tombol Back HP menutup drawer/sheet/modal berurutan tanpa keluar halaman, 0 referensi APK banner/cuaca palsu/8-ikon grid, 0 perubahan pada `useDashboardData.ts` RPC contract & item Hold P2, lolos `tsc -b`, `oxlint`, Vitest, `vite build`, dan inspeksi visual `role-inspektur` desktop (`1440px`) + mobile (`390px`).

#### **Fase C — Admin 5-Menu Clean Rebuild**
- **Cakupan Layer:** Konsol Admin (`AdminLayout`, `adminNavConfig`, `AdminSubRouter`, 5 halaman inti) — **0 perubahan DB/migrasi**.
- **Urutan Batch:**
  - *Batch C1 (Shell Admin & Router 5-Menu):* perbarui `adminNavConfig.ts` (5 menu inti saja, hapus *Pengaturan Lanjutan* 12 item), `AdminLayout.tsx` (mobile drawer pakai `useOverlayBackClose` + `useFocusTrap`), `AdminSubRouter.tsx` (5 rute inti + redirect aman untuk 13+ URL lama), bersihkan `40` hex fallback di `admin-responsive.css`.
  - *Batch C2 (Ringkasan & Pengguna):* rapikan `AdminDashboardPage.tsx` (hapus accordion modul lanjutan, migrasikan `Button`/`Badge`/`PageHeader`/`Alert`/`Skeleton`) dan `AdminUsersPage.tsx` (`DataTable`, `Modal`, `ConfirmDialog`, pertahankan **Invarian 16** CS-safe DTO).
  - *Batch C3 (Transaksi & Paket + Katalog Produk):* tambah `<Tabs>` URL-synced (`?tab=`) pada `AdminTransactionsPage.tsx` (`Tagihan` | `Paket & Harga` | `Biaya AI` — **Invarian 1, 2, 17, 18, 23**) dan `AdminProductsPage.tsx` (`Produk` | `Kamus Bahan` — **Invarian 6** + guard RBAC per tab).
  - *Batch C4 (Pengaturan AI & Pesan CS + Cleanup):* bangun `AdminSettingsPage.tsx` (`< 120L`, `<Tabs>` per-role: `Model & API Key` | `Prompt AI` | `Pesan CS` — **Invarian 2, 3, 6, 13, 19**). Hapus 8 file halaman yang dipangkas dari `src/pages/admin/` setelah diverifikasi 0 import aktif; catat semuanya di `CHANGELOG.md` (*Dihapus & Alasan*).
- **Gerbang Lulus Fase C:** Setiap peran (`super_admin`, `business_lead`, `tech_lead`, `support_agent`, `clinical_reviewer`) diverifikasi hanya melihat menu & tab sesuai haknya (uji negatif akses tab terlarang + *Invarian 16* CS tidak bisa melihat foto/klinis), `universal_ai` & `face_validation` tetap terkunci, semua modal admin memakai `<Modal>`/`<ConfirmDialog>`, **0** `#hex` baru di `src/components/admin/`, `tsc -b`, `oxlint`, Vitest, `vite build`, dan inspeksi visual `role-inspektur`.

---

## 5. Skeptical Cross-Impact Gate & Truth Table

| Kondisi / Skenario Ganda | Risiko Jika Ceroboh | Penanganan Wajib di Implementasi |
| :--- | :--- | :--- |
| **Modal / BottomSheet dibuka dari dalam Mobile Drawer → User tekan Back HP** | Semua lapisan tertutup sekaligus atau keluar rute React Router | `useOverlayBackClose` memakai LIFO `overlayStack`; 1 tekan Back hanya menutup lapisan teratas (`Sheet` → `Modal` → `Drawer` → rute sebelumnya). |
| **User klik `<Link>` navigasi di dalam Drawer/Sheet** | Unmount effect memanggil `history.back()` dan membatalkan navigasi tujuan | Sebelum `navigate()`, tandai `suppressPopOnClose` agar cleanup tidak menembak `history.back()`. |
| **`support_agent` membuka `/admin/settings`** | Berpotensi melihat/mengubah tab `Model & API Key` atau `Prompt AI` | Guard RBAC **per tab** (hide tab + blok render panel + tetap dilindungi RLS/RPC server). Default tab otomatis memilih tab pertama yang diizinkan (`pesan-cs`). |
| **`support_agent` membuka `/admin/transactions`** | Melihat deposit kas/WAC (`Biaya AI`) atau mengubah harga paket | Rute `/admin/transactions` tetap terkunci `roleGroup="business"`; `support_agent` diarahkan ke `/admin/users` atau `/admin`. |
| **`clinical_reviewer` membuka Admin pasca pemangkasan 18 → 5** | Terkunci tanpa satu pun menu yang bisa dibuka jika `Kamus Bahan` ikut dihapus | Tab `Kamus Bahan` ditempatkan di `/admin/products?tab=bahan` dengan guard `ai_hub`; saat `clinical_reviewer` membuka `/admin/products`, default tab otomatis `bahan` (tab `produk` disembunyikan). |
| **User klik tab `Biaya AI` / `Paket & Harga` lalu reload browser** | Kembali ke tab pertama sehingga terasa rusak | Sinkronisasi state tab dengan query string `?tab=...` (`useSearchParams`, validasi allowlist). |
| **Rute `/chatbot` di mobile dengan keyboard virtual terbuka (`dvh`)** | Viewport loncat atau composer tertutup | `ConsumerShell` memakai `height: 100dvh` dan `TANPA` bottom nav bar global; tidak ada elemen fixed bottom ganda. |
| **Pengguna offline saat membuka `/dashboard` atau `/chatbot`** | Error screen putih menghapus data sebelumnya | `OfflineStatusBanner` non-blocking di atas viewport; cache React state/data terakhir tetap terlihat. |

---

## 6. Keputusan Terbuka untuk Konfirmasi User (Sebelum Eksekusi Fase A)

1. **Penghapusan Mobile Bottom Bar Global (§1.3):** Setuju menghapus bottom bar 5-tab lama sepenuhnya demi 1 shell seragam + mobile drawer (sekaligus memperbarui konsensus §4.4 di `skincluv-frontend/SKILL.md` dan `docs/decisions.md`)?
2. **Akses `Log AI`, `Audit Log`, & `Kesehatan Sistem` (§3.3):** Setuju ketiga halaman penuh tersebut dipangkas dari UI & Router (dengan ringkasan pill *Status Layanan* tetap di `/admin`, data DB tetap utuh di Supabase Studio), atau Anda ingin 1 tab baca-saja `Status` tetap ada untuk Super Admin?
3. **Posisi `Kamus Bahan` untuk `clinical_reviewer` (§3.2):** Setuju menaruhnya sebagai tab kedua di `Katalog Produk` (`/admin/products?tab=bahan`) agar `clinical_reviewer` tidak kehilangan ruang kerja?
4. **Hapus File Lama vs Arsip:** Saat Fase C lulus, apakah 8 file halaman Admin yang dipangkas boleh dihapus langsung dari `src/pages/admin/` (dengan jejak di `CHANGELOG.md` + DB utuh), atau dibiarkan sementara 1 rilis?
5. **Pembersihan Fallback `#hex` di CSS Admin Lama:** Setuju membersihkan `40` nilai fallback hex di `src/components/admin/admin-responsive.css` menjadi `var(--cluv-*)` murni (tanpa fallback literal hex) pada Batch C1?

---

## 7. Checklist Kepatuhan SOP & Invarian

- [x] Read-only mutlak: `0` perubahan di `src/`, `supabase/`, `tests/`, `package.json`, `.agents/`.
- [x] Tidak menjalankan Orca Browser (`role-inspektur` eksklusif).
- [x] Tidak membaca/mencetak `.env*` atau secret apa pun.
- [x] Invarian `1, 2, 3, 4, 6, 9, 13, 14, 15, 16, 17, 18, 19, 20, 23` dipetakan & dilindungi eksplisit.
- [x] Kontrak field `useDashboardData.ts` (§5.2 `AGENTS.md`) dipertahankan 1:1.
- [x] Seluruh klaim file/baris, jumlah `<button>`, `transition: all`, `#hex`, dan nama tabel aktual (`prompt_versions`, bukan `ai_prompts`) diverifikasi langsung dari repositori.
- [x] Item Hold Fase P2 (cap 15 Credits, Rp 15k/29k/49k, auto-delete foto 24j, sponsor card) tidak disentuh.
- [x] Batas `<= 300L` per file `.ts`/`.tsx`, `0` `any`, `0` `#hex`/`rgba()`, token `var(--cluv-*)`, 120–250ms GPU-only, exit animation, `prefers-reduced-motion`, dan Preview-First diwajibkan pada setiap fase.
