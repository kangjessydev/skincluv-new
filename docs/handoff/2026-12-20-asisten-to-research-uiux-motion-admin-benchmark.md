# Handoff: role-asisten → role-research (uiux-motion-admin-benchmark)

- **Dari:** role-asisten   **Untuk:** role-research
- **Tanggal:** 2026-12-20
- **Status:** done
- **Diselesaikan di:** [`docs/reports/2026-12-20-research-uiux-motion-admin-benchmark.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-20-research-uiux-motion-admin-benchmark.md)
- **Prioritas:** tinggi

## Masalah / kebutuhan
User menilai UI/UX Skincluv saat ini terasa kaku/seperti pemula karena belum memiliki sistem animasi & transisi (exit animation, stagger halus, tab aktif meluncur, feedback tekan), shell aplikasi konsumen terbelah dua (`/chatbot` vs `/dashboard` & halaman lain), Admin Dashboard terlalu penuh jargon korporat (18 halaman), dan banyak elemen UI masih dibuat sendiri-sendiri per halaman (`394` `<button>` mentah, `212` potongan markup modal/backdrop duplikat). Sebelum merombak kode di Fase A–C, dibutuhkan riset teknis berbasis bukti nyata (sumber resmi, Context7 MCP, web search, dan live `npm view`) untuk memilih fondasi motion, pola Unified Chat-First Shell, pola Minimalist 2-Founder Admin Panel, serta arsitektur primitif komponen `@/components/ui`.

## Bukti
- `package.json`: React `^19.2.8`, Vite `^8.2.0`, React Router `^7.18.2`, Zustand `^5.0.15`, `lucide-react` `^1.31.0`, tanpa library motion.
- `src/styles/cluv/animations.css`: hanya `cluv-animate-fade` / `cluvFadeInUp` / `cluvSlideUpSheet` CSS dasar; banyak `transition: all` di `src/styles/cluv/`.
- `src/components/ui/index.ts`: baru mengekspor `Card`, `Badge`, `Button`, `Alert`, `Skeleton`, `EmptyState`, `ScoreRing`, `BottomSheet`, `Toast`.
- `src/components/admin/adminNavConfig.ts`: 5 menu inti + 12 menu lanjutan = 17 menu (+ dataset training = 18 halaman Admin).

## Tindakan yang disarankan
1. **Sistem Motion & Transisi Ringan untuk React 19 + Vite 8 + Mobile Web 4G:** Bandingkan minimal 3 opsi nyata (`motion` dengan `<LazyMotion features={domAnimation}>` + `AnimatePresence` + `layoutId` vs CSS native `@starting-style` + View Transitions API + custom exit hook vs `@formkit/auto-animate` / hybrid). Verifikasi versi terbaru via `npm view`, `peerDependencies` React 19, estimasi ukuran bundle gzip, kompatibilitas iOS Safari & Android WebView (Capacitor), serta dukungan `prefers-reduced-motion`.
2. **Pola Unified Chat-First Consumer Shell (Claude / ChatGPT / Gemini / Perplexity):** Rangkum pola navigasi & arsitektur shell tunggal Desktop + Mobile untuk menyatukan chat utama dan tool pendamping (Dashboard/Trends, Scanners, History, Profile, Billing) tanpa lompatan layout (*split-brain*).
3. **Pola Minimalist 2-Founder Admin Panel (Linear / Stripe-lite / Vercel-lite):** Arsitektur Admin 5 halaman berbahasa manusia biasa + cara menaruh konfigurasi esensial (harga paket, prompt AI) sebagai tab ringan tanpa 18 halaman.
4. **Arsitektur Primitives UI Reusable (`@/components/ui`):** Pola primitif komposabel (`Modal`, `ConfirmDialog`, `PageHeader`, `Tabs`, `Field/Input/Select`, `DataTable`, `DropdownMenu`) agar 100% elemen dibuat sekali dan dipanggil ulang lintas User & Admin (pertimbangkan headless/accessible pattern atau zero-bloat native React 19).
5. Simpan laporan lengkap ke `docs/reports/2026-12-20-research-uiux-motion-admin-benchmark.md` dengan kutipan sumber dan tanggal verifikasi `2026-12-20`, memisahkan tegas **Fakta Terverifikasi** vs **Belum Terverifikasi**.

## Di luar cakupan
- DILARANG mengubah satu baris pun di `src/`, `supabase/`, `tests/`, `package.json`, atau `.agents/`.
- DILARANG menjalankan `npm install` atau `git commit` / `git push`.
- DILARANG membaca atau mencetak `supabase/.env.local`.

## Kriteria selesai
- Laporan `docs/reports/2026-12-20-research-uiux-motion-admin-benchmark.md` tersedia lengkap dengan 4 topik riset, tabel perbandingan minimal 3 opsi motion + hasil `npm view` aktual (`2026-12-20`), sumber/domain terverifikasi, dan rekomendasi tegas tunggal per topik.
- Status tiket handoff ini diubah menjadi `Status: done` dengan field `Diselesaikan di:` mengarah ke laporan tersebut.

## Disetujui user
ya (perintah `/role-asisten selesaikan` untuk Langkah 1 read-only)
