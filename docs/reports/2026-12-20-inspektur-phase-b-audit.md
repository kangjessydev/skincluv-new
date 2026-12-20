# Laporan Audit Clean-Room Fase B — Unified Mobile-First Consumer Shell, Dashboard & Primitive Migrations

- **Peran:** `role-inspektur` (Mode Audit-Only — *Clean-Room Trust Boundary*)
- **Tanggal:** 2026-12-20
- **Handoff:** [`2026-12-20-asisten-to-inspektur-phase-b-unified-shell-dashboard.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/2026-12-20-asisten-to-inspektur-phase-b-unified-shell-dashboard.md)
- **Acuan Masukan:**
  - ADR 003 ([`docs/decisions.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/decisions.md))
  - Laporan Pembangun ([`2026-12-20-frontend-phase-b-unified-shell-dashboard.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-20-frontend-phase-b-unified-shell-dashboard.md))
  - Laporan Penguji ([`2026-12-20-tester-phase-b-unified-shell-dashboard.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-20-tester-phase-b-unified-shell-dashboard.md))
- **Standar Referensi (Open Attribution):** Vercel Web Interface Guidelines (a11y, fokus, semantik tombol, `prefers-reduced-motion`), OWASP/UU PDP No. 27/2022 (eliminasi klaim privasi menyesatkan & konfirmasi pemusnahan akun non-bypass).
- **Verdict Akhir:** **`APPROVED WITH MINOR NOTES`** *(0 temuan P0, 0 temuan P1, 5 catatan kosmetik/kebersihan P2 tidak memblokir)*

---

## 1. Ringkasan Kesehatan Kode & Allowlist Diff

### A. Diff Allowlist & File Terlarang
- `git diff --stat`: `50 files changed, 1195 insertions(+), 4678 deletions(-)` (bersih, didominasi pembersihan 14 file legacy).
- **0 perubahan** pada: `supabase/` (hanya `supabase/.branches/_current_branch` untracked pra-ada bertimestamp `08:42` dari CLI lokal; `git diff supabase/` kosong), `src/pages/admin/`, `src/routes/AdminSubRouter.tsx`, `src/components/admin/adminNavConfig.ts`, `src/hooks/useDashboardData.ts`, `package.json`, `package-lock.json`, `.agents/`.
- **0 item Hold Fase P2** disentuh (grep `15000|29000|49000|Rp 15/29/49|auto-delete 24|sponsor|15 Credits` pada baris `+` diff: **0 hit**).
- **Tidak ada modifikasi** dilakukan oleh auditor selama sesi ini (mode Audit-Only ditaati penuh).

### B. Audit Statis, Anti-Slop, Motion & Invarian 1–23
| Pemeriksaan | Hasil Aktual | Status |
|---|---|---|
| Ukuran seluruh file TS/TSX baru/ubah (44 file) | `0` file `> 300L` (maks `ChatbotPage.tsx` `297L`, `ProfileSkinPage.tsx` `294L`, `CoinHistoryPage.tsx` `291L`, `ScanHistoryFilterBar.tsx` `280L`, `ConsumerSidebar.tsx` `271L`) | PASS |
| Anotasi `any` di file TS/TSX baru/ubah | `0` hit | PASS |
| Warna `#hex` / `rgba()` baru di TS/TSX baru/ubah | `0` hit | PASS |
| Warna `#hex` / `rgba()` di `consumer-shell.css` & `dashboard.css` (komentar di-strip) | `0` hit (hanya teks komentar header baris 7 / baris 5) | PASS |
| `@media (prefers-reduced-motion: reduce)` | Ada di `consumer-shell.css` & `dashboard.css` | PASS |
| `transition: all` di `src/styles/cluv/`, `scan-modals.css`, `index.css` | `0` rule CSS aktif (hanya teks komentar header) | PASS |
| Raw `import { motion }` / `layoutId=` di seluruh `src/` | `0` kode aktif (`src/components/ui/Tabs.tsx:3` hanya komentar *"zero layoutId"*) | PASS |
| Invarian 19 (istilah medis tereservasi) pada TS/TSX baru/ubah | `0` hit (pengecualian pra-ada disclaimer negasi `ChatComposer.tsx:220-221`, dicatat P2) | PASS |
| 14 berkas legacy terhapus | `14/14` tidak ada di disk; `0` referensi aktif di kode `src/` (3 komentar usang dicatat P2) | PASS |
| CSS kelas lama / `.cluv-notif-*` / `.cluv-mobile-bottom-bar` / `.cluv-credit-capsule` | `0` kelas yatim hilang; `.cluv-notif-*` & `.cluv-mobile-bottom-bar` ada di `shell.css`, `.cluv-credit-capsule` ada di `cards.css:3100` | PASS |
| Anti-gaming tes (`tests/skinsistantFirstAndCleanRoom.test.ts` & `tests/phaseBUnifiedShellAndDashboard.test.ts`) | Asersi rute, a11y, Escape guard, focus return, anti-bypass `cleanInput.length > 0 && cleanInput === target.expected`, dan `shouldShowMobileBottomNav` diperketat sesuai ADR 003 tanpa pelemahan | PASS |

---

## 2. Audit Live Headless Browser Orca (`user@skincluv.local`, 0 Panggilan AI Berbayar)

- **Lingkungan:** `http://localhost:5173` (Vite dev server) + Supabase lokal `:54321`.
- **Login:** sesi admin awal di-logout terlebih dahulu; login akun uji reguler `user@skincluv.local` menggunakan `--value-stdin` untuk password.
- **Direktori Screenshot:** `/home/kangjessy/.config/orca/agy-sessions/b35792bcfad3fcdf58a4893da7913048/brain/caab1c7f-c72f-45a3-aec8-3520cff7e368/scratch/phase-b-shots/`
- **Kesehatan Runtime:**
  - **Console entries (`orca console`):** `[]` (**`0` error, `0` warning**).
  - **Total Network requests (`orca network`):** `157` request.
  - **HTTP `>= 400`:** `[]` (**`0`**).
  - **Panggilan AI Gemini / `invoke-ai` / `chat-stream`:** `[]` (**`0`**).
  - **Tab headless pasca-audit (`orca tab list`):** `tabs: []` (**seluruh tab ditutup**).

### A. Zero Shell Jump Test — Desktop (`1280×800`)
| Rute | Tinggi Topbar | Lebar Sidebar | Jumlah Sesi Chat | `h1` Count & Teks | Overflow Dok/Main |
|---|---:|---:|---:|---|---|
| `/chatbot` | `56px` | `264px` | `2` | `1` — `Skinsistant AI` | `0` / `0` |
| `/dashboard` | `56px` | `264px` | `2` | `1` — `Ringkasan Kulit` | `0` / `0` |
| `/face-scan` | `56px` | `264px` | `2` | `1` — `Skin Assessment` | `0` / `0` |
| `/ingredient-scan` | `56px` | `264px` | `2` | `1` — `Analisis Komposisi` | `0` / `0` |
| `/scan-history` | `56px` | `264px` | `2` | `1` — `Skin Journey & Riwayat Analisis` | `0` / `0` |
| `/profile` | `56px` | `264px` | `2` | `1` — `Profil & Pengaturan` | `0` / `0` |
| `/chatbot` (kembali) | `56px` | `264px` | `2` | `1` — `Skinsistant AI` | `0` / `0` |

- **Collapse & Expand Focus Return:**
  - Klik `Sembunyikan panel samping` → `is-sidebar-collapsed: true`, `document.activeElement` = **`BUTTON[aria-label="Buka panel samping"]`**.
  - Klik `Buka panel samping` → `is-sidebar-collapsed: false`, `document.activeElement` = **`BUTTON[aria-label="Sembunyikan panel samping"]`**.
- **Footer Account `<DropdownMenu>`:**
  - Akun reguler (`user@skincluv.local`): `["Profil Saya", "Notifikasi4", "Riwayat Tagihan", "Pusat Privasi UU PDP", "Bantuan & FAQ", "Keluar Akun"]` (**`Admin Control Center` tersembunyi**).
  - Akun admin (teramati saat logout sesi awal): `Admin Control Center` **tampil**.

### B. Mobile-First Bottom Nav Test — Mobile (`390×844`, `--mobile`, DPR 2)
| Rute | Ekspektasi | Aktual (`.cluv-mobile-bottom-bar`) | Tinggi Bar | Clearance Bawah Saat Scroll Maks | Overflow Dok |
|---|---|---|---:|---:|---:|
| `/dashboard` | TAMPIL | `true` (`has-bottom-nav`) | `65px` | `+31px` (`lastCardBottom: 748`, `bnTop: 779`, `pad: 96px`) | `0` |
| `/face-scan` | TAMPIL | `true` (`has-bottom-nav`) | `65px` | `+31px` (`lastCardBottom: 748`, `bnTop: 779`, `pad: 96px`) | `0` |
| `/ingredient-scan` | TAMPIL | `true` (`has-bottom-nav`) | `65px` | `+31px` (`lastCardBottom: 748`, `bnTop: 779`, `pad: 96px`) | `0` |
| `/scan-history` | TAMPIL | `true` (`has-bottom-nav`) | `65px` | `+126px` | `0` |
| `/profile` | TAMPIL | `true` (`has-bottom-nav`) | `65px` | `+153px` | `0` |
| `/chatbot` | TERSEMBUNYI | `false` | `0px` | — | `0` |
| `/profile/skin` | TERSEMBUNYI | `false` | `0px` | — | `0` |
| `/privacy-center` | TERSEMBUNYI | `false` | `0px` | — | `0` |
| `/notifications` | TERSEMBUNYI | `false` | `0px` | — | `0` |

### C. Verifikasi Fix P1/P2 Live + Pemeriksaan Screenshot (`read_file`)
1. **`/chatbot` Mobile Empty Hero (`mobile-chatbot.png`):** `"Halo, Pengguna!"` tampil **utuh** di bawah topbar `56px` (`h2Top: 147px`, `topbarBottom: 56px`, `h2ClippedTop: false`, `chatScrollTop: 0`). Seluruh 3 kartu aksi & 4 chip saran tampil bersih.
2. **Nested Mobile Drawer + `BottomSheet` Escape LIFO (`mobile-nested-drawer-sheet.png`):**
   - Kondisi awal: `drawerOpen: true`, `sheetOpen: true`.
   - Escape #1: `drawerOpen: true`, `sheetOpen: false` (**hanya sheet tertutup**).
   - Escape #2: `drawerOpen: false`, `sheetOpen: false`, `activeAria: "Buka riwayat & menu Skincluv"` (fokus kembali akurat).
3. **`/dashboard` Desktop & Mobile (`desktop-dashboard.png`, `desktop-dashboard-mcid-tab.png`, `mobile-dashboard.png`):** `hasApk: false`, `hasWeather: false`, `hasServiceGrid: false`; klik pointer pada tab `Komparasi MCID` menggeser indikator GPU `transform` dari `matrix(2.45, 0, 0, 1, 4, 0)` ke `matrix(2.45, 0, 0, 1, 253, 0)` (`transition: transform 0.22s ...`).
4. **`/face-scan` & `/ingredient-scan` (`desktop-face-scan.png`, `desktop-ingredient-scan.png`, `mobile-face-scan.png`, `mobile-ingredient-scan.png`):** `Analisis Sekarang` (`hasNewSpelling: true`, `hasOldTypo: false`); klaim UU PDP di `/face-scan` diperbarui (`hasOldClaim: false`, `hasNewClaim: true`).
5. **`/scan-history` (`desktop-scan-history.png`, `mobile-scan-history.png`):** indikator GPU tab `Wajah` → `Komposisi` bergeser dari `matrix(4.61, 0, 0, 1, 4, 0)` ke `matrix(4.61, 0, 0, 1, 469, 0)`; ikon filter **`18×18px`** tajam.
6. **`/privacy-center` (`desktop-privacy-confirm.png`, `mobile-privacy-center.png`):** `<ConfirmDialog role="alertdialog">` — tombol `Hapus Akun Permanen` `disabled: true` saat kosong, `disabled: true` saat email salah (`salah@contoh.local`), `disabled: false` saat cocok case-insensitive (`User@Skincluv.Local`), ditutup Escape bersih (`open: false`, **tidak pernah di-submit**).
7. **`/notifications` (`desktop-notifications.png`, `mobile-notifications.png`):** `4` item semuanya `<button type="button">` semantik (`0` `div[role=button]`).
8. **`ChatMemoryModal` (`desktop-chatbot-memory-modal.png`):** terbuka sebagai Radix `<Modal role="dialog" class="cluv-modal-box is-lg">`, tombol tutup `.cluv-modal-close` **`44×44px`**, ditutup Escape bersih (`false`).
9. **`/profile` & `/profile/skin` (`mobile-profile.png`, `mobile-profile-skin.png`):** `.cluv-credit-capsule` `[⚡ 93 | +]` utuh; tombol back subpage mobile `ArrowLeft` tampil rapi tanpa bottom nav.

---

## 3. Matriks Sinkronisasi Alur Data (Ringkas — Fase B)
| Elemen UI / Modul | Sumber Data / Endpoint | Status Alur Data |
|---|---|---|
| `ConsumerSidebar` riwayat percakapan | `useConsumerShellState` → `loadChatSessions` / `insertChatSession` / `deleteSessionCascadeDb` | Sinkron Penuh (single-source 1× fetch) |
| `DashboardPage` / `DashboardAnalyticsCard` | `useDashboardData` → `rpc('get_user_dashboard_summary')` (`AGENTS.md §5.2` tidak berubah) | Sinkron Penuh (0 mock/drift) |
| `ConsumerTopbar` saldo Credits & notifikasi | `useAuthStore().coinBalance` & `useNotifications()` | Sinkron Penuh |
| `PrivacyConfirmSheets` validasi email | `getDeleteConfirmationTarget(userEmail)` (non-empty case-insensitive) | Sinkron Penuh |

---

## 4. Daftar Temuan (`P0` / `P1` / `P2`)

### P0 (Bloker Rilis)
- **Tidak ada (`0`).**

### P1 (Kritis / Bug Fungsional / A11y)
- **Tidak ada (`0`).**

### P2 (Minor / Polish & Hygiene — Tidak Memblokir Fase B)
1. **Truncation subtitle hero `/dashboard` mobile (`src/styles/cluv/app/dashboard.css:66-75`):** `.cluv-dash-hero-note` memakai `-webkit-line-clamp: 2`, sehingga pada `mobile-dashboard.png` (`390×844`) kalimat empty state terpotong di tengah kata (*"...melihat skor kondi..."*). *Saran:* batasi `line-clamp` hanya untuk `analysis_notes` dinamis panjang atau hapus pada empty state.
2. **Badge wrap 2 baris pada `/ingredient-scan` desktop (`src/components/ingredient-scan/IngredientUploadStage.tsx:186`):** `<span className="cluv-badge is-teal is-sm cluv-hide-mobile">Pencocokan Cerdas</span>` membungkus menjadi 2 baris di `desktop-ingredient-scan.png`. *Saran:* tambahkan `flex-shrink: 0; white-space: nowrap;` pada badge header kartu.
3. **Placeholder composer 3 baris pada `/chatbot` mobile (`src/components/chat/ChatComposer.tsx:189`):** teks *"Tanyakan skincare, cek bentrok bahan, atau lampirkan foto kemasan..."* membungkus 3 baris saat idle di `mobile-chatbot.png` (pra-ada, tetap fungsional). *Saran:* pertimbangkan teks lebih ringkas untuk layar `<= 640px`.
4. **Ambiguitas label tombol toggle `Riwayat Scan AI` (`src/components/chat/ChatMemoryModal.tsx:96-102`):** tombol saat nonaktif bertuliskan `"Nonaktif"` (`variant="danger"`), terkesan sebagai badge status dibandingkan tombol aksi `"Aktifkan"` tepat di atasnya (`baris 83`) pada `desktop-chatbot-memory-modal.png` (pra-ada).
5. **Komentar usang non-eksekusi & disclaimer negasi pra-ada:**
   - 3 komentar lama masih menyebut nama shell yang sudah dihapus: `src/components/layout/appLayoutNav.ts:2` (`AppLayout`), `src/components/ui/BottomSheet.tsx:4` (`ChatWorkspaceSidebar`, `ChatWorkspaceLayout`), `src/index.css:124` (`AppLayout`).
   - `src/components/chat/ChatComposer.tsx:220-221` (pra-ada) memuat kata `diagnosis`/`medis` hanya dalam konteks kalimat negasi disclaimer (*"bukan diagnosis atau tindakan medis profesional"*).

---

## 5. Kesimpulan & Rekomendasi
Fase B lulus seluruh gerbang mutu arsitektur, keamanan client-side/UU PDP, a11y, *Zero Shell Jump*, *Mobile-First Bottom Nav*, dan kebersihan runtime live browser (`0` console error/warning, `0` HTTP `>= 400`, `0` panggilan AI berbayar). Catatan **P2** di atas bersifat kosmetik minor dan dapat dirapikan saat polish lintas-halaman berikutnya atau bersamaan setelah **Fase C** (Admin 5-Menu Clean Rebuild) disetujui user.

---

## 6. Log Penyimpangan
- Tidak ada penyimpangan.
