# Handoff: role-asisten → role-uiux (unified-shell-component-motion-blueprint)

- **Dari:** role-asisten   **Untuk:** role-uiux
- **Tanggal:** 2026-12-20
- **Status:** done
- **Diselesaikan di:** [`docs/reports/2026-12-20-uiux-unified-architecture-blueprint.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-20-uiux-unified-architecture-blueprint.md)
- **Prioritas:** tinggi

## Masalah / kebutuhan
Setelah pivot Skinsistant-First di `/chatbot`, user menilai aplikasi terasa "nanggung": hanya `/chatbot` yang berubah sementara `/dashboard` dan halaman konsumen lain masih memakai shell lama (`AppLayout.tsx`) yang berbeda layout, Admin Dashboard penuh istilah membingungkan (18 halaman), UI masih terasa kaku tanpa transisi/animasi masuk-keluar, dan komponen antarmuka belum terpusat (`394` `<button>` mentah, `212` duplikasi modal/backdrop). Diperlukan satu **Blueprint Arsitektur UI/UX Terpadu** sebelum `role-frontend` menulis kode.

## Bukti
- `src/routes/ConsumerSubRouter.tsx`: `/chatbot` di luar `<AppLayout />`, sedangkan `/dashboard`, `/face-scan`, `/ingredient-scan`, dll. masih di dalam `<AppLayout />` lama.
- `src/pages/app/DashboardPage.tsx`, `src/components/dashboard/{DashboardBanners,DashboardDesktopHero,DashboardMobileHero}.tsx`: masih menampilkan banner APK (yang dibekukan di laporan 2026-12-15), 8-ikon grid super-app mobile, dan bubble cuaca.
- `src/components/admin/adminNavConfig.ts` & `src/pages/admin/*.tsx`: 18 halaman Admin dengan istilah seperti *Unit Economics AI*, *Tren & Riset Pasar*, *Dataset Training ML*, *Buku Panduan Fitur*, *Formula & Cache*, *Audit Log Tata Kelola*.
- `src/components/ui/index.ts` & `src/styles/cluv/`: primitif belum mencakup `Modal`, `ConfirmDialog`, `PageHeader`, `Tabs`, `Field/Input/Select`, `DataTable`, `DropdownMenu`.

## Tindakan yang disarankan
Baca kode nyata terkait (`src/components/ui/`, `src/components/chat/ChatWorkspace*.tsx`, `src/components/layout/AppLayout.tsx`, `src/pages/app/{Dashboard,FaceScan,IngredientScan,ScanHistory,Missions,AppPricing,Profile}Page.tsx`, `src/components/dashboard/*`, `src/components/admin/adminNavConfig.ts`, `src/pages/admin/AdminDashboardPage.tsx`, `src/styles/cluv/`, serta `AGENTS.md` Invarian 1–23) dan susun blueprint 4 pilar di `docs/reports/2026-12-20-uiux-unified-architecture-blueprint.md`:
1. **Pilar 1 — 1 Unified Consumer Shell:** Spesifikasi layout tunggal Desktop & Mobile untuk seluruh rute konsumen (`/chatbot`, `/dashboard`, `/face-scan`, `/ingredient-scan`, `/scan-history`, `/missions`, `/paket`, `/profile/*`, `/privacy-center`, `/notifications`, `/transactions`, `/coin-history`, `/faq`) agar tidak pernah lompat antar 2 shell. Termasuk standar BottomSheet 3-zona + Back button mobile (`history.pushState`/`popstate`).
2. **Pilar 2 — Rasionalisasi Halaman Konsumen (terutama `/dashboard`):** Rampingkan `/dashboard` menjadi *Ringkasan Kulit* pendamping Skinsistant (hapus banner APK, hapus 8-ikon grid mobile & bubble cuaca palsu, fokus skor kulit + tren 28 hari MCID + ringkasan keamanan produk + CTA Skinsistant). Buat tabel keputusan tegas (**Pertahankan / Poles / Rombak / Hold Fase P2**) untuk setiap halaman konsumen.
3. **Pilar 3 — Pemangkasan Total Admin (18 → 5 Menu Inti Manusiawi):** Desain IA 5 halaman (`Ringkasan`, `Pengguna`, `Transaksi & Paket`, `Katalog Produk`, `Pengaturan AI & Pesan CS`) berbahasa sehari-hari dan memakai komponen `@/components/ui` yang sama dengan app user. Sertakan tabel eksplisit daftar **12+ halaman Admin yang dipangkas dari UI/Router**, sambil menjamin fitur esensial (harga paket `subscription_tiers`/`ai_features`, model/API key, edit prompt) tetap punya tab rumah di dalam 5 menu inti — tanpa menghapus tabel DB agar migrasi & Invarian 1–23 tetap utuh.
4. **Pilar 4 — Katalog Primitif `@/components/ui` + Spesifikasi Motion & Transisi + Peta Fase Eksekusi (Fase A: Primitif & Motion, Fase B: Unified Consumer Shell & `/dashboard`, Fase C: Admin 5-Menu Clean Rebuild):** Mematuhi `<= 300L` per file `.ts`/`.tsx`, `0` `any`, `0` `#hex`/`rgba()`, token `var(--cluv-*)`, 120–250ms GPU-only (`transform`/`opacity`), exit animation, dan `prefers-reduced-motion`, plus protokol Preview-First bila relevan.

## Di luar cakupan
- DILARANG menulis/mengubah kode produksi (`src/`, `supabase/`, `tests/`, `package.json`).
- DILARANG mengoperasikan Orca Browser (hanya `role-inspektur` yang memegang sesi browser agar tidak tabrakan).
- DILARANG menyentuh keputusan komersial Fase P2 yang sedang di-hold (cap 15 Credits Misi Glow, harga Rp 15k/29k/49k, auto-delete foto 24j, sponsor card).

## Kriteria selesai
- Laporan `docs/reports/2026-12-20-uiux-unified-architecture-blueprint.md` berisi lengkap 4 pilar, tabel keputusan seluruh halaman konsumen & 18 halaman Admin, katalog API prop primitif `@/components/ui`, matriks token motion/transisi, serta peta Fase A → B → C siap dieksekusi setelah disetujui user.
- Status tiket handoff ini diubah menjadi `Status: done` dengan `Diselesaikan di:` mengarah ke laporan tersebut.

## Disetujui user
ya (perintah `/role-asisten selesaikan` untuk Langkah 1 read-only)
