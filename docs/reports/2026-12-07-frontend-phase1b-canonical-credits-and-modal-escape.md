# Laporan: `/role-frontend` — Fase 1B: Pembersihan Istilah Kanonikal AI Credits & Escape `CoinConfirmModal`

- **Tanggal:** 2026-12-07   **Brief/handoff terkait:** [017-asisten-to-frontend-phase1b-canonical-credits-and-modal-escape.md](../handoff/017-asisten-to-frontend-phase1b-canonical-credits-and-modal-escape.md) (menutup induk [014-inspektur-to-frontend-unbounded-queries-and-a11y.md](../handoff/014-inspektur-to-frontend-unbounded-queries-and-a11y.md))
- **Mode:** normal

## Ringkasan
Menuntaskan seluruh cakupan Brief `017` (Fase 1B) pada 3 berkas frontend: membersihkan kebocoran istilah legacy `"koin"` di teks tampilan antarmuka pengguna (Invarian 23) serta menambahkan penutupan tombol keyboard `Escape` dan semantik dialog pada `CoinConfirmModal`. Dengan selesainya Fase 1A (`Brief 016`) dan Fase 1B (`Brief 017`), Handoff induk `014` resmi ditutup (`done`).

## Yang dikerjakan
1. **[`src/pages/app/DashboardPage.tsx`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/app/DashboardPage.tsx#L1162-L1164)**:
   - Mengubah teks deskripsi menu sheet menjadi `"Mutasi saldo AI Credits masuk & terpakai"` ([baris 1163](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/app/DashboardPage.tsx#L1163)).
2. **[`src/pages/app/AppFaqPage.tsx`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/app/AppFaqPage.tsx#L265-L279)**:
   - Mengubah pertanyaan FAQ `cred-1` menjadi `'Apa perbedaan antara AI Credits dengan Kuota Universal AI?'` ([baris 268](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/app/AppFaqPage.tsx#L268)) dan jawaban menjadi `"saldo AI Credits permanen"` ([baris 276](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/app/AppFaqPage.tsx#L276)).
   - Tetap mempertahankan `'koin'` & `'koin gratis'` di array metadata pencarian `tags` ([baris 269, 287](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/app/AppFaqPage.tsx#L269)) agar hasil pencarian kata kunci lama pengguna tetap relevan.
3. **[`src/components/ui/CoinConfirmModal.tsx`](file:///home/antigravity/kangjessydev/skincluv-new/src/components/ui/CoinConfirmModal.tsx#L5-L53)**:
   - Menambahkan listener keyboard `Escape` via `useEffect` sebelum `if (!isOpen) return null` untuk memanggil `onCancel()` ([baris 29–38](file:///home/antigravity/kangjessydev/skincluv-new/src/components/ui/CoinConfirmModal.tsx#L29-L38)).
   - Menambahkan atribut aksesibilitas `role="dialog"` dan `aria-modal="true"` pada `.coin-modal-panel` ([baris 47–52](file:///home/antigravity/kangjessydev/skincluv-new/src/components/ui/CoinConfirmModal.tsx#L47-L52)).

## Hasil Verifikasi Grep, Build, & Lint
- **`grep -rni "koin" src/pages/app/`**:
  - Hanya tersisa komentar baris `262` (`// ── 4. AI Credits, Koin & Misi Harian ──`) dan metadata array pencarian `tags` (`AppFaqPage.tsx:269` dan `:287`). **0 kemunculan** kata `"koin"` di teks tampilan antarmuka pengguna `src/pages/app/`.
- **`npm run build` (`tsc -b && vite build`)**: Lolos bersih **0 error** (`2005 modules transformed`, `✓ built in 2.54s`, PWA `96 entries`).
- **`npm run lint` (`oxlint`)**:
  - Keseluruhan proyek (103 file): **0 error**, 20 warning bawaan pra-sesi di file lain.
  - Pada 3 file yang diubah: `DashboardPage.tsx` dan `CoinConfirmModal.tsx` **0 warning, 0 error**; `AppFaqPage.tsx` masih memiliki 2 warning bawaan pra-sesi di [baris 6](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/app/AppFaqPage.tsx#L6) (`useRef`, `useEffect` unused yang berada di luar cakupan Brief `017`).
- **Pemeriksaan Invarian Cluv**: `git diff src/pages/app/ src/components/ui/ | grep -E "^\+.*(#[0-9a-fA-F]{3,8}|style=\{\{)"` → **0 hasil** (0 hex hardcoded baru, 0 inline style baru).

## Checklist SOP (`role-frontend`)
- [x] **Context Guard & Phase-Gating**: Patuh (hanya mengubah tepat 3 file cakupan Brief `017`).
- [x] **Invarian 23 (Canonical Vocabulary)**: Patuh (teks user-facing di `src/pages/app/` bebas kata `"koin"`, sedangkan nama tabel DB `coin_balances` / `coin_transactions` dan `tags` FAQ dipertahankan).
- [x] **Aksesibilitas Modal (`Escape` & ARIA)**: Patuh (`CoinConfirmModal` memiliki listener `Escape`, `role="dialog"`, `aria-modal="true"`).
- [x] **Cluv Framework**: Patuh (0 warna hex baru, 0 inline style baru, 0 class CSS baru).
- [x] **Sinkronisasi `docs/project-map.md`**: Tidak diperlukan perubahan karena tidak ada rute atau halaman baru.

## Perubahan
- File kode diubah (3 file):
  - `src/components/ui/CoinConfirmModal.tsx`: +19 / -1 baris
  - `src/pages/app/AppFaqPage.tsx`: +2 / -2 baris
  - `src/pages/app/DashboardPage.tsx`: +1 / -1 baris
- File dokumentasi diperbarui: `docs/handoff/017-asisten-to-frontend-phase1b-canonical-credits-and-modal-escape.md` (`Status: done`), `docs/handoff/014-inspektur-to-frontend-unbounded-queries-and-a11y.md` (`Status: done`), dan `CHANGELOG.md`.
- Dipakai ulang: komponen `CoinConfirmModal` eksisting dan layout FAQ/Dashboard eksisting.

## Belum terverifikasi
- Uji klik/keyboard langsung di browser terhadap state live belum dijalankan di VM sandbox (`.env.local` tidak tersedia di repo).

## Log Penyimpangan
| Langkah/pertanyaan tambahan | Alasan | Disetujui user? |
|---|---|---|
| Menambahkan `role="dialog"` dan `aria-modal="true"` pada panel `CoinConfirmModal.tsx` | Melengkapi semantik aksesibilitas dialog mendampingi listener `Escape` per Vercel Web Interface Guidelines | Ya (selaras Brief `017` & SOP `role-frontend`) |

## Handoff yang dibuat
- Tidak ada handoff baru; Brief [017](../handoff/017-asisten-to-frontend-phase1b-canonical-credits-and-modal-escape.md) dan induk [Handoff 014](../handoff/014-inspektur-to-frontend-unbounded-queries-and-a11y.md) resmi ditutup ke `done`.

## Rangkuman sesi
Fase 1B (`Brief 017`) dan seluruh rangkaian Handoff `014` tuntas, lulus build dan lint 0 error, serta di-commit dan di-push ke `origin/main`. Langkah berikutnya: panggil **`/role-backend`** di chat ini untuk mengeksekusi **[Brief 018](file:///home/antigravity/kangjessydev/skincluv-new/docs/handoff/018-asisten-to-backend-phase2-sdk-invoke-and-waituntil.md)** (Fase 2).
